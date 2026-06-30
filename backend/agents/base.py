from sqlalchemy.orm import Session
from backend.models import AgentLog
import datetime

class BaseAgent:
    name: str = "Base Agent"

    def __init__(self, db: Session):
        self.db = db

    def log(self, order_id: str | None, message: str, log_level: str = "INFO"):
        """
        Logs agent activities to the database for terminal-like display on the frontend.
        """
        print(f"[{self.name}] {log_level}: {message}")
        log_entry = AgentLog(
            order_id=order_id,
            agent_name=self.name,
            log_level=log_level,
            message=message,
            timestamp=datetime.datetime.utcnow()
        )
        self.db.add(log_entry)
        self.db.commit()

    def run(self, *args, **kwargs):
        raise NotImplementedError("Each agent must implement its own run() workflow.")
