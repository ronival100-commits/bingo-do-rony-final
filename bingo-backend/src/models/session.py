from src.models.game import db
import json
import uuid
from datetime import datetime, timedelta

class UserSession(db.Model):
    """Modelo para gerenciar sessões persistentes de usuários"""
    id = db.Column(db.Integer, primary_key=True)
    session_token = db.Column(db.String(100), unique=True, nullable=False)
    socket_id = db.Column(db.String(100), nullable=True)  # ID atual do socket
    user_name = db.Column(db.String(100), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_seen = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=False)
    
    def __init__(self, user_name, is_admin=False, session_duration_hours=24):
        self.session_token = str(uuid.uuid4())
        self.user_name = user_name
        self.is_admin = is_admin
        self.expires_at = datetime.utcnow() + timedelta(hours=session_duration_hours)
    
    def __repr__(self):
        return f'<UserSession {self.user_name}>'
    
    def is_expired(self):
        """Verifica se a sessão expirou"""
        return datetime.utcnow() > self.expires_at
    
    def extend_session(self, hours=24):
        """Estende a duração da sessão"""
        self.expires_at = datetime.utcnow() + timedelta(hours=hours)
        self.last_seen = datetime.utcnow()
    
    def update_socket_id(self, socket_id):
        """Atualiza o ID do socket atual"""
        self.socket_id = socket_id
        self.last_seen = datetime.utcnow()
    
    def to_dict(self):
        return {
            'session_token': self.session_token,
            'socket_id': self.socket_id,
            'user_name': self.user_name,
            'is_admin': self.is_admin,
            'is_active': self.is_active,
            'last_seen': self.last_seen.isoformat() if self.last_seen else None,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None
        }

class GameStateBackup(db.Model):
    """Modelo para backup automático do estado do jogo"""
    id = db.Column(db.Integer, primary_key=True)
    backup_id = db.Column(db.String(50), unique=True, nullable=False)
    game_state_json = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    backup_type = db.Column(db.String(20), default='auto')  # 'auto', 'manual', 'checkpoint'
    
    def __init__(self, game_state_dict, backup_type='auto'):
        self.backup_id = f"{backup_type}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}"
        self.game_state_json = json.dumps(game_state_dict)
        self.backup_type = backup_type
    
    def get_game_state(self):
        """Retorna o estado do jogo do backup"""
        return json.loads(self.game_state_json)
    
    def __repr__(self):
        return f'<GameStateBackup {self.backup_id}>'

