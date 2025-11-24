import json
from datetime import datetime, timedelta
from src.models.game import GameState, ConnectedUser, db
from src.services.session_service import BackupService

class GameService:
    """Serviço para gerenciar a persistência do estado do jogo"""
    
    @staticmethod
    def load_game_state():
        """Carrega o estado do jogo do banco de dados"""
        game_state_db = GameState.query.filter_by(game_id='current_game').first()
        
        if not game_state_db:
            # Criar estado inicial se não existir
            game_state_db = GameState(
                game_id='current_game',
                players=json.dumps([
                    {'id': 1, 'name': 'Jogador 1', 'card': GameService._generate_bingo_card()},
                    {'id': 2, 'name': 'Jogador 2', 'card': GameService._generate_bingo_card()},
                    {'id': 3, 'name': 'Jogador 3', 'card': GameService._generate_bingo_card()},
                    {'id': 4, 'name': 'Jogador 4', 'card': GameService._generate_bingo_card()}
                ]),
                next_player_id=5
            )
            db.session.add(game_state_db)
            db.session.commit()
        
        return game_state_db.to_dict()
    
    @staticmethod
    def save_game_state(game_state_dict, create_backup=True):
        """Salva o estado do jogo no banco de dados com backup automático"""
        game_state_db = GameState.query.filter_by(game_id='current_game').first()
        
        if not game_state_db:
            game_state_db = GameState(game_id='current_game')
            db.session.add(game_state_db)
        
        # Criar backup antes de salvar se solicitado
        if create_backup:
            BackupService.create_backup(game_state_dict, 'auto')
        
        game_state_db.update_from_dict(game_state_dict)
        db.session.commit()
    
    @staticmethod
    def save_game_state_immediate(game_state_dict):
        """Salva o estado do jogo imediatamente sem backup (para operações frequentes)"""
        GameService.save_game_state(game_state_dict, create_backup=False)
    
    @staticmethod
    def create_checkpoint(game_state_dict):
        """Cria um checkpoint manual do estado do jogo"""
        BackupService.create_backup(game_state_dict, 'checkpoint')
        GameService.save_game_state(game_state_dict, create_backup=False)
    
    @staticmethod
    def reset_game_state():
        """Reseta o estado do jogo (apenas quando há ganhador ou novo jogo)"""
        game_state_db = GameState.query.filter_by(game_id='current_game').first()
        
        if game_state_db:
            # Manter apenas os jogadores, resetar o resto
            players = json.loads(game_state_db.players)
            for player in players:
                player['card'] = GameService._generate_bingo_card()
            
            game_state_db.players = json.dumps(players)
            game_state_db.drawn_numbers = json.dumps([])
            game_state_db.current_number = None
            game_state_db.is_drawing = False
            game_state_db.winners = json.dumps([])
            game_state_db.chat_messages = json.dumps([])
            game_state_db.updated_at = datetime.utcnow()
            
            db.session.commit()
    
    @staticmethod
    def add_connected_user(socket_id, name, is_admin=False):
        """Adiciona um usuário conectado"""
        # Remover usuário existente se já estiver conectado
        existing_user = ConnectedUser.query.filter_by(socket_id=socket_id).first()
        if existing_user:
            db.session.delete(existing_user)
        
        user = ConnectedUser(
            socket_id=socket_id,
            name=name,
            is_admin=is_admin
        )
        db.session.add(user)
        db.session.commit()
    
    @staticmethod
    def remove_connected_user(socket_id):
        """Remove um usuário conectado"""
        user = ConnectedUser.query.filter_by(socket_id=socket_id).first()
        if user:
            db.session.delete(user)
            db.session.commit()
    
    @staticmethod
    def update_user_admin_status(socket_id, is_admin):
        """Atualiza o status de admin de um usuário"""
        user = ConnectedUser.query.filter_by(socket_id=socket_id).first()
        if user:
            user.is_admin = is_admin
            user.last_seen = datetime.utcnow()
            db.session.commit()
    
    @staticmethod
    def get_connected_users():
        """Obtém todos os usuários conectados"""
        # Limpar usuários inativos (mais de 5 minutos sem atividade)
        cutoff_time = datetime.utcnow() - timedelta(minutes=5)
        ConnectedUser.query.filter(ConnectedUser.last_seen < cutoff_time).delete()
        db.session.commit()
        
        users = ConnectedUser.query.all()
        return {user.socket_id: user.to_dict() for user in users}
    
    @staticmethod
    def update_user_last_seen(socket_id):
        """Atualiza o último acesso do usuário"""
        user = ConnectedUser.query.filter_by(socket_id=socket_id).first()
        if user:
            user.last_seen = datetime.utcnow()
            db.session.commit()
    
    @staticmethod
    def transfer_admin_to_next_user(current_admin_id):
        """Transfere privilégios de admin para o próximo usuário disponível"""
        # Remover admin atual
        current_admin = ConnectedUser.query.filter_by(socket_id=current_admin_id).first()
        if current_admin:
            current_admin.is_admin = False
        
        # Encontrar próximo usuário para ser admin
        next_admin = ConnectedUser.query.filter(
            ConnectedUser.socket_id != current_admin_id,
            ConnectedUser.is_admin == False
        ).first()
        
        if next_admin:
            next_admin.is_admin = True
            db.session.commit()
            return next_admin.socket_id
        
        db.session.commit()
        return None
    
    @staticmethod
    def _generate_bingo_card():
        """Gera uma cartela de bingo com números únicos por coluna"""
        import random
        
        card = []
        ranges = {
            0: [1, 15],   # B
            1: [16, 30],  # I
            2: [31, 45],  # N
            3: [46, 60],  # G
            4: [61, 75]   # O
        }
        
        used_numbers = set()
        
        for row in range(5):
            card_row = []
            for col in range(5):
                if row == 2 and col == 2:
                    # Espaço FREE no centro
                    card_row.append({'number': 'FREE', 'marked': True, 'is_free': True})
                else:
                    min_num, max_num = ranges[col]
                    while True:
                        number = random.randint(min_num, max_num)
                        if number not in used_numbers:
                            used_numbers.add(number)
                            break
                    card_row.append({'number': number, 'marked': False, 'is_free': False})
            card.append(card_row)
        
        return card

