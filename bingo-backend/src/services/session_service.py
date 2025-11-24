import json
from datetime import datetime, timedelta
from src.models.session import UserSession, GameStateBackup, db

class SessionService:
    """Serviço para gerenciar sessões persistentes de usuários"""
    
    @staticmethod
    def create_session(user_name, is_admin=False, socket_id=None):
        """Cria uma nova sessão para o usuário"""
        # Verificar se já existe uma sessão ativa para este usuário
        existing_session = UserSession.query.filter_by(
            user_name=user_name, 
            is_active=True
        ).first()
        
        if existing_session and not existing_session.is_expired():
            # Atualizar sessão existente
            if socket_id:
                existing_session.update_socket_id(socket_id)
            existing_session.extend_session()
            db.session.commit()
            return existing_session
        elif existing_session:
            # Sessão expirada, desativar
            existing_session.is_active = False
        
        # Criar nova sessão
        session = UserSession(user_name, is_admin)
        if socket_id:
            session.socket_id = socket_id
        
        db.session.add(session)
        db.session.commit()
        return session
    
    @staticmethod
    def get_session_by_token(session_token):
        """Obtém sessão pelo token"""
        session = UserSession.query.filter_by(
            session_token=session_token,
            is_active=True
        ).first()
        
        if session and session.is_expired():
            session.is_active = False
            db.session.commit()
            return None
        
        return session
    
    @staticmethod
    def get_session_by_socket(socket_id):
        """Obtém sessão pelo socket ID"""
        return UserSession.query.filter_by(
            socket_id=socket_id,
            is_active=True
        ).first()
    
    @staticmethod
    def update_socket_id(session_token, socket_id):
        """Atualiza o socket ID de uma sessão"""
        session = SessionService.get_session_by_token(session_token)
        if session:
            session.update_socket_id(socket_id)
            db.session.commit()
            return session
        return None
    
    @staticmethod
    def get_admin_session():
        """Obtém a sessão do administrador ativo"""
        return UserSession.query.filter_by(
            is_admin=True,
            is_active=True
        ).first()
    
    @staticmethod
    def transfer_admin_privileges(from_token, to_token):
        """Transfere privilégios de admin entre sessões"""
        # Remover admin atual
        current_admin = SessionService.get_session_by_token(from_token)
        if current_admin:
            current_admin.is_admin = False
        
        # Definir novo admin
        new_admin = SessionService.get_session_by_token(to_token)
        if new_admin:
            new_admin.is_admin = True
            db.session.commit()
            return new_admin
        
        db.session.commit()
        return None
    
    @staticmethod
    def cleanup_expired_sessions():
        """Remove sessões expiradas"""
        expired_sessions = UserSession.query.filter(
            UserSession.expires_at < datetime.utcnow()
        ).all()
        
        for session in expired_sessions:
            session.is_active = False
        
        db.session.commit()
        return len(expired_sessions)
    
    @staticmethod
    def get_active_sessions():
        """Obtém todas as sessões ativas"""
        SessionService.cleanup_expired_sessions()
        return UserSession.query.filter_by(is_active=True).all()
    
    @staticmethod
    def deactivate_session(session_token):
        """Desativa uma sessão"""
        session = SessionService.get_session_by_token(session_token)
        if session:
            session.is_active = False
            session.socket_id = None
            db.session.commit()
            return True
        return False

class BackupService:
    """Serviço para gerenciar backups do estado do jogo"""
    
    @staticmethod
    def create_backup(game_state_dict, backup_type='auto'):
        """Cria um backup do estado do jogo"""
        backup = GameStateBackup(game_state_dict, backup_type)
        db.session.add(backup)
        
        # Manter apenas os últimos 10 backups automáticos
        if backup_type == 'auto':
            old_backups = GameStateBackup.query.filter_by(
                backup_type='auto'
            ).order_by(GameStateBackup.created_at.desc()).offset(10).all()
            
            for old_backup in old_backups:
                db.session.delete(old_backup)
        
        db.session.commit()
        return backup
    
    @staticmethod
    def get_latest_backup():
        """Obtém o backup mais recente"""
        return GameStateBackup.query.order_by(
            GameStateBackup.created_at.desc()
        ).first()
    
    @staticmethod
    def restore_from_backup(backup_id):
        """Restaura o estado do jogo a partir de um backup"""
        backup = GameStateBackup.query.filter_by(backup_id=backup_id).first()
        if backup:
            return backup.get_game_state()
        return None
    
    @staticmethod
    def list_backups(limit=10):
        """Lista os backups disponíveis"""
        return GameStateBackup.query.order_by(
            GameStateBackup.created_at.desc()
        ).limit(limit).all()

