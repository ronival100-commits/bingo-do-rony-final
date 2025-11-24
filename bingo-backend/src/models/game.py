from flask_sqlalchemy import SQLAlchemy
import json
from datetime import datetime

db = SQLAlchemy()

class GameState(db.Model):
    """Modelo para persistir o estado do jogo Bingo"""
    id = db.Column(db.Integer, primary_key=True)
    game_id = db.Column(db.String(50), unique=True, nullable=False, default='current_game')
    players = db.Column(db.Text, nullable=False, default='[]')  # JSON string
    drawn_numbers = db.Column(db.Text, nullable=False, default='[]')  # JSON string
    current_number = db.Column(db.Integer, nullable=True)
    is_drawing = db.Column(db.Boolean, default=False)
    winners = db.Column(db.Text, nullable=False, default='[]')  # JSON string
    base_prize = db.Column(db.Float, default=10.0)
    prize_multiplier = db.Column(db.Float, default=1.5)
    next_player_id = db.Column(db.Integer, default=1)
    admin_id = db.Column(db.String(100), nullable=True)
    admin_password = db.Column(db.String(100), default='rony123')
    whatsapp_number = db.Column(db.String(20), default='5511999999999')  # Número do WhatsApp para comprar cartelas
    whatsapp_message = db.Column(db.Text, default='Olá! Gostaria de comprar uma cartela para o Bingo do Rony!')  # Mensagem padrão
    chat_messages = db.Column(db.Text, nullable=False, default='[]')  # JSON string
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<GameState {self.game_id}>'
    
    def to_dict(self):
        """Converte o estado do jogo para dicionário"""
        return {
            'players': json.loads(self.players),
            'drawn_numbers': json.loads(self.drawn_numbers),
            'current_number': self.current_number,
            'is_drawing': self.is_drawing,
            'winners': json.loads(self.winners),
            'base_prize': self.base_prize,
            'prize_multiplier': self.prize_multiplier,
            'next_player_id': self.next_player_id,
            'admin_id': self.admin_id,
            'admin_password': self.admin_password,
            'whatsapp_number': self.whatsapp_number,
            'whatsapp_message': self.whatsapp_message,
            'chat_messages': json.loads(self.chat_messages),
            'connected_users': {}  # Será preenchido em tempo de execução
        }
    
    def update_from_dict(self, game_state_dict):
        """Atualiza o estado do jogo a partir de um dicionário"""
        self.players = json.dumps(game_state_dict.get('players', []))
        self.drawn_numbers = json.dumps(game_state_dict.get('drawn_numbers', []))
        self.current_number = game_state_dict.get('current_number')
        self.is_drawing = game_state_dict.get('is_drawing', False)
        self.winners = json.dumps(game_state_dict.get('winners', []))
        self.base_prize = game_state_dict.get('base_prize', 10.0)
        self.prize_multiplier = game_state_dict.get('prize_multiplier', 1.5)
        self.next_player_id = game_state_dict.get('next_player_id', 1)
        self.admin_id = game_state_dict.get('admin_id')
        self.admin_password = game_state_dict.get('admin_password', 'rony123')
        self.whatsapp_number = game_state_dict.get('whatsapp_number', '5511999999999')
        self.whatsapp_message = game_state_dict.get('whatsapp_message', 'Olá! Gostaria de comprar uma cartela para o Bingo do Rony!')
        self.chat_messages = json.dumps(game_state_dict.get('chat_messages', []))
        self.updated_at = datetime.utcnow()

class ConnectedUser(db.Model):
    """Modelo para rastrear usuários conectados"""
    id = db.Column(db.Integer, primary_key=True)
    socket_id = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    connected_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_seen = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<ConnectedUser {self.name}>'
    
    def to_dict(self):
        return {
            'name': self.name,
            'is_admin': self.is_admin
        }

