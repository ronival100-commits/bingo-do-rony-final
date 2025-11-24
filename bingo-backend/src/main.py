import os
import sys
import random
import time
from datetime import datetime
from threading import Timer
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory, request
from flask_socketio import SocketIO, emit, join_room, leave_room
from flask_cors import CORS
from src.models.user import db as user_db
from src.models.game import db, GameState, ConnectedUser
from src.models.session import UserSession, GameStateBackup
from src.routes.user import user_bp
from src.services.game_service import GameService
from src.services.session_service import SessionService, BackupService

# ============================================================================
# CORREÇÃO 1: SECRET_KEY via variável de ambiente
# ============================================================================
app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-CHANGE-IN-PRODUCTION')

# ============================================================================
# CORREÇÃO 2: CORS configurado para domínios específicos
# ============================================================================
# Definir origens permitidas
allowed_origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    os.environ.get('FRONTEND_URL', 'http://localhost:5173')
]

# Configurar CORS para permitir conexões apenas de domínios específicos
CORS(app, origins=allowed_origins)

# Configurar SocketIO com as mesmas origens permitidas
socketio = SocketIO(app, cors_allowed_origins=allowed_origins)

# ============================================================================
# CORREÇÃO 3: Senha de admin configurável via variável de ambiente
# ============================================================================
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')

app.register_blueprint(user_bp, url_prefix='/api')

# Configurar banco de dados
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Inicializar bancos de dados
db.init_app(app)

with app.app_context():
    try:
        db.create_all()
    except Exception as e:
        print(f"Erro ao criar tabelas: {e}")
        # Continuar mesmo com erro, as tabelas podem já existir

# Carregar estado do jogo do banco de dados
with app.app_context():
    game_state = GameService.load_game_state()
    # Atualizar senha de admin com a variável de ambiente
    game_state['admin_password'] = ADMIN_PASSWORD

def generate_bingo_card():
    """Gera uma cartela de bingo com números únicos por coluna"""
    return GameService._generate_bingo_card()

def check_bingo(card):
    """Verifica se há bingo na cartela"""
    # Verificar linhas
    for row in card:
        if all(cell['marked'] for cell in row):
            return True
    
    # Verificar colunas
    for col in range(5):
        if all(card[row][col]['marked'] for row in range(5)):
            return True
    
    # Verificar diagonais
    if all(card[i][i]['marked'] for i in range(5)):
        return True
    if all(card[i][4-i]['marked'] for i in range(5)):
        return True
    
    return False

def calculate_total_prize():
    """Calcula o prêmio total baseado no número de jogadores"""
    num_players = len(game_state['players'])
    if num_players <= 1:
        return game_state['base_prize']
    return game_state['base_prize'] + (num_players - 1) * game_state['prize_multiplier'] * game_state['base_prize']

def save_game_state():
    """Salva o estado atual do jogo no banco de dados com backup"""
    with app.app_context():
        GameService.save_game_state_immediate(game_state)

def draw_number():
    """Sorteia um número e atualiza o estado do jogo"""
    if not game_state['is_drawing']:
        return
    
    all_numbers = list(range(1, 76))
    available_numbers = [num for num in all_numbers if num not in game_state['drawn_numbers']]
    
    if not available_numbers:
        game_state['is_drawing'] = False
        save_game_state()
        socketio.emit('game_state_update', game_state, room='game')
        return
    
    number = random.choice(available_numbers)
    game_state['drawn_numbers'].append(number)
    game_state['current_number'] = number
    
    # Marcar automaticamente o número nas cartelas dos jogadores
    new_winners = []
    for player in game_state['players']:
        for row in player['card']:
            for cell in row:
                if cell['number'] == number and not cell['is_free']:
                    cell['marked'] = True
        
        # Verificar se o jogador ganhou
        if check_bingo(player['card']) and player['id'] not in game_state['winners']:
            game_state['winners'].append(player['id'])
            new_winners.append(player['name'])
    
    # Se há novos vencedores, parar o sorteio
    if new_winners:
        game_state['is_drawing'] = False
        if game_state.get('draw_timer'):
            game_state['draw_timer'].cancel()
    
    # Salvar estado atualizado
    save_game_state()
    
    # Enviar atualização para todos os clientes
    socketio.emit('game_state_update', game_state, room='game')
    
    # Agendar próximo sorteio se ainda estiver sorteando
    if game_state["is_drawing"]:
        socketio.start_background_task(lambda: time.sleep(3) or draw_number())

@socketio.on('connect')
def handle_connect():
    """Quando um cliente se conecta"""
    join_room('game')
    
    # Enviar estado atual do jogo
    emit('game_state_update', game_state)
    
    # Solicitar token de sessão do cliente para verificar se é reconexão
    emit('request_session_token')
    
    print(f"Cliente conectado: {request.sid}")

@socketio.on('session_token')
def handle_session_token(data):
    """Processa token de sessão enviado pelo cliente"""
    session_token = data.get('session_token')
    
    with app.app_context():
        if session_token:
            # Verificar se é uma sessão válida
            session = SessionService.get_session_by_token(session_token)
            if session:
                # Reconexão - atualizar socket ID
                session.update_socket_id(request.sid)
                db.session.commit()
                
                # Verificar se é admin
                if session.is_admin:
                    game_state['admin_id'] = request.sid
                
                emit('user_info', {
                    'user_id': request.sid,
                    'is_admin': session.is_admin,
                    'name': session.user_name,
                    'session_token': session_token
                })
                
                emit('reconnection_success', {
                    'message': f'Bem-vindo de volta, {session.user_name}!',
                    'is_admin': session.is_admin
                })
                
                save_game_state()
                emit('game_state_update', game_state, room='game')
                return
        
        # Nova conexão - criar sessão temporária
        temp_name = f'Usuário {len(SessionService.get_active_sessions()) + 1}'
        session = SessionService.create_session(temp_name, False, request.sid)
        
        emit('user_info', {
            'user_id': request.sid,
            'is_admin': False,
            'name': temp_name,
            'session_token': session.session_token
        })
        
        emit('new_connection', {
            'message': f'Conectado como {temp_name}',
            'session_token': session.session_token
        })

@socketio.on('disconnect')
def handle_disconnect():
    """Quando um cliente se desconecta"""
    leave_room('game')
    
    with app.app_context():
        # Encontrar sessão do usuário que se desconectou
        session = SessionService.get_session_by_socket(request.sid)
        
        if session:
            # Não remover a sessão, apenas limpar o socket_id para permitir reconexão
            session.socket_id = None
            session.last_seen = datetime.utcnow()
            db.session.commit()
            
            # Se era admin, manter privilégios para reconexão posterior
            if session.is_admin:
                # Admin se desconectou, mas mantém privilégios
                game_state['admin_id'] = None  # Temporariamente sem admin ativo
                
                emit('admin_disconnected', {
                    'message': f'Administrador {session.user_name} se desconectou. Privilégios mantidos para reconexão.'
                }, room='game')
        
        save_game_state()
    
    emit('game_state_update', game_state, room='game')
    print(f"Cliente desconectado: {request.sid}")

@socketio.on('authenticate_admin')
def handle_authenticate_admin(data):
    """Autenticar como organizador com senha"""
    password = data.get('password', '')
    name = data.get('name', 'Organizador')
    
    # CORREÇÃO 3: Usar ADMIN_PASSWORD da variável de ambiente
    if password == ADMIN_PASSWORD:
        with app.app_context():
            # Remover privilégios de admin anterior se existir
            current_admin = SessionService.get_admin_session()
            if current_admin:
                current_admin.is_admin = False
                if current_admin.socket_id:
                    emit('user_info', {
                        'user_id': current_admin.socket_id,
                        'is_admin': False,
                        'name': current_admin.user_name,
                        'session_token': current_admin.session_token
                    }, room=current_admin.socket_id)
            
            # Encontrar ou criar sessão para o novo admin
            session = SessionService.get_session_by_socket(request.sid)
            if session:
                session.user_name = name
                session.is_admin = True
            else:
                session = SessionService.create_session(name, True, request.sid)
            
            db.session.commit()
            
            # Definir novo admin
            game_state['admin_id'] = request.sid
            save_game_state()
        
        emit('user_info', {
            'user_id': request.sid,
            'is_admin': True,
            'name': name,
            'session_token': session.session_token
        })
        emit('game_state_update', game_state, room='game')
        emit('auth_success', {
            'message': 'Autenticado como organizador com sucesso!',
            'session_token': session.session_token
        })
    else:
        emit('auth_error', {'message': 'Senha incorreta!'})

@socketio.on('start_drawing')
def handle_start_drawing():
    """Iniciar sorteio"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode iniciar o sorteio'})
        return
    
    if not game_state['is_drawing']:
        game_state['is_drawing'] = True
        save_game_state()
        draw_number()

@socketio.on('stop_drawing')
def handle_stop_drawing():
    """Parar sorteio"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode parar o sorteio'})
        return
    
    game_state['is_drawing'] = False
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('new_game')
def handle_new_game():
    """Iniciar novo jogo"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode iniciar novo jogo'})
        return
    
    # Resetar estado do jogo
    game_state['drawn_numbers'] = []
    game_state['current_number'] = None
    game_state['is_drawing'] = False
    game_state['winners'] = []
    
    # Gerar novas cartelas para todos os jogadores
    for player in game_state['players']:
        player['card'] = generate_bingo_card()
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('add_player')
def handle_add_player(data):
    """Adicionar novo jogador"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode adicionar jogadores'})
        return
    
    name = data.get('name', f'Jogador {len(game_state["players"]) + 1}')
    
    # Criar novo jogador com cartela
    player = {
        'id': f'player_{len(game_state["players"]) + 1}_{int(time.time())}',
        'name': name,
        'card': generate_bingo_card()
    }
    
    game_state['players'].append(player)
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('remove_player')
def handle_remove_player(data):
    """Remover jogador"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode remover jogadores'})
        return
    
    player_id = data.get('player_id')
    
    # Remover jogador da lista
    game_state['players'] = [p for p in game_state['players'] if p['id'] != player_id]
    
    # Remover de vencedores se estava lá
    if player_id in game_state['winners']:
        game_state['winners'].remove(player_id)
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('edit_player')
def handle_edit_player(data):
    """Editar nome do jogador"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode editar jogadores'})
        return
    
    player_id = data.get('player_id')
    new_name = data.get('name')
    
    # Encontrar e atualizar jogador
    for player in game_state['players']:
        if player['id'] == player_id:
            player['name'] = new_name
            break
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('regenerate_card')
def handle_regenerate_card(data):
    """Regenerar cartela de um jogador"""
    player_id = data.get('player_id')
    
    # Não permitir trocar cartela se já começou o sorteio
    if game_state['is_drawing'] or len(game_state['drawn_numbers']) > 0:
        emit('error', {'message': 'Não é possível trocar cartela após o início do sorteio'})
        return
    
    # Encontrar e regenerar cartela do jogador
    for player in game_state['players']:
        if player['id'] == player_id:
            player['card'] = generate_bingo_card()
            break
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('mark_number')
def handle_mark_number(data):
    """Marcar número manualmente (apenas admin)"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode marcar números manualmente'})
        return
    
    player_id = data.get('player_id')
    number = data.get('number')
    
    # Encontrar jogador e marcar número
    for player in game_state['players']:
        if player['id'] == player_id:
            for row in player['card']:
                for cell in row:
                    if cell['number'] == number:
                        cell['marked'] = not cell['marked']
            
            # Verificar se ganhou
            if check_bingo(player['card']) and player['id'] not in game_state['winners']:
                game_state['winners'].append(player['id'])
            elif not check_bingo(player['card']) and player['id'] in game_state['winners']:
                game_state['winners'].remove(player['id'])
            
            break
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('configure_prize')
def handle_configure_prize(data):
    """Configurar sistema de prêmios"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode configurar prêmios'})
        return
    
    base_prize = data.get('base_prize', 100)
    prize_multiplier = data.get('prize_multiplier', 0.1)
    
    game_state['base_prize'] = base_prize
    game_state['prize_multiplier'] = prize_multiplier
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('send_message')
def handle_send_message(data):
    """Enviar mensagem no chat"""
    message = data.get('message', '')
    
    with app.app_context():
        session = SessionService.get_session_by_socket(request.sid)
        if session:
            user_name = session.user_name
            is_admin = session.is_admin
        else:
            user_name = 'Anônimo'
            is_admin = False
    
    # Adicionar mensagem ao histórico
    if 'chat_messages' not in game_state:
        game_state['chat_messages'] = []
    
    chat_message = {
        'id': f'msg_{int(time.time() * 1000)}',
        'user_name': user_name,
        'is_admin': is_admin,
        'message': message,
        'timestamp': datetime.utcnow().isoformat()
    }
    
    game_state['chat_messages'].append(chat_message)
    
    # Manter apenas as últimas 50 mensagens
    if len(game_state['chat_messages']) > 50:
        game_state['chat_messages'] = game_state['chat_messages'][-50:]
    
    save_game_state()
    emit('new_message', chat_message, room='game')

@socketio.on('configure_whatsapp')
def handle_configure_whatsapp(data):
    """Configurar integração WhatsApp"""
    # Verificar se é admin
    if request.sid != game_state.get('admin_id'):
        emit('error', {'message': 'Apenas o organizador pode configurar WhatsApp'})
        return
    
    whatsapp_number = data.get('whatsapp_number', '')
    whatsapp_message = data.get('whatsapp_message', '')
    
    game_state['whatsapp_number'] = whatsapp_number
    game_state['whatsapp_message'] = whatsapp_message
    
    save_game_state()
    emit('game_state_update', game_state, room='game')

@socketio.on('update_name')
def handle_update_name(data):
    """Atualizar nome do usuário"""
    new_name = data.get('name', '')
    
    with app.app_context():
        session = SessionService.get_session_by_socket(request.sid)
        if session:
            session.user_name = new_name
            db.session.commit()
            
            emit('user_info', {
                'user_id': request.sid,
                'is_admin': session.is_admin,
                'name': new_name,
                'session_token': session.session_token
            })
            
            emit('name_updated', {
                'message': f'Nome atualizado para {new_name}',
                'session_token': session.session_token
            })
        else:
            # Criar nova sessão se não existir
            session = SessionService.create_session(new_name, False, request.sid)
            
            emit('user_info', {
                'user_id': request.sid,
                'is_admin': False,
                'name': new_name,
                'session_token': session.session_token
            })
    
    emit('game_state_update', game_state, room='game')

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404

# Para Gunicorn
if __name__ != '__main__':
    gunicorn_app = app
    gunicorn_socketio = socketio
