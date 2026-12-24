"""Configuration loader for CampuShield backend."""

from dataclasses import dataclass
import os
from pathlib import Path


def _load_dotenv(env_path: Path) -> None:
    """Populate os.environ from a .env file without overriding existing vars."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.split("#", 1)[0].strip()
        if key and key not in os.environ:
            os.environ[key] = value


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    """Runtime settings derived from environment variables."""

    admin_ips: set[str]
    wazuh_ip: str
    ssh_user: str
    ssh_key: str
    isolation_mode: str
    correlation_seconds: int
    ssh_brute_rule_ids: set[str]
    cors_origins: list[str]
    db_path: Path
    raw_alerts_path: Path


def load_settings() -> Settings:
    """Load settings from backend/.env (if present) and environment."""
    base_dir = Path(__file__).resolve().parent.parent
    _load_dotenv(base_dir / ".env")
    data_dir = base_dir / "data"
    return Settings(
        admin_ips=set(_split_csv(os.getenv("ADMIN_IPS", "127.0.0.1,192.168.50.10"))),
        wazuh_ip=os.getenv("WAZUH_IP", "192.168.50.20").strip(),
        ssh_user=os.getenv("SSH_USER", "campushield").strip(),
        ssh_key=os.getenv("SSH_KEY", "./campushield_key").strip(),
        isolation_mode=os.getenv("ISOLATION_MODE", "dry-run").strip(),
        correlation_seconds=int(os.getenv("CORRELATION_SECONDS", "300")),
        ssh_brute_rule_ids=set(_split_csv(os.getenv("SSH_BRUTE_RULE_IDS", "5712,5763"))),
        cors_origins=_split_csv(
            os.getenv("CORS_ORIGINS", "http://localhost:5173,http://192.168.50.10:5173")
        ),
        db_path=Path(os.getenv("CAMPUSHIELD_DB", str(data_dir / "campushield.db"))),
        raw_alerts_path=Path(
            os.getenv("CAMPUSHIELD_RAW_ALERTS", str(data_dir / "raw_alerts.jsonl"))
        ),
    )


settings = load_settings()
