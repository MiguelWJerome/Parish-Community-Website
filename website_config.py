"""
Server-side configuration committed to Git for quick updates across releases.
Non-secret operational settings live here; sensitive credentials (SMTP/API keys)
are read from environment variables (e.g., AWS ECS Task Definition).
"""
import os

# Load local .env file if present (gitignored; production uses AWS ECS env vars)
_ENV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
if os.path.exists(_ENV_PATH):
    with open(_ENV_PATH, 'r', encoding='utf-8') as _f:
        for _line in _f:
            _line = _line.strip()
            if _line and not _line.startswith('#') and '=' in _line:
                _k, _v = _line.split('=', 1)
                os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

# Admin Portal Brute-Force Protection
MAX_LOGIN_ATTEMPTS = int(os.environ.get('MAX_LOGIN_ATTEMPTS', '5'))
LOCKOUT_MINUTES = int(os.environ.get('LOCKOUT_MINUTES', '15'))

# Persistent Data Directory (mount AWS EFS at /app/data in Fargate)
DATA_DIR = os.environ.get(
    'DATA_DIR',
    os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
)

# Security Alert Email Settings (secrets come from ECS / environment variables)
ALERT_EMAIL_TO = os.environ.get('ALERT_EMAIL_TO', 'miguelwjerome@gmail.com')
ALERT_SMTP_HOST = os.environ.get('ALERT_SMTP_HOST', 'smtp.gmail.com')
ALERT_SMTP_PORT = int(os.environ.get('ALERT_SMTP_PORT', '465'))
ALERT_SMTP_USER = os.environ.get('ALERT_SMTP_USER', '')
ALERT_SMTP_PASS = os.environ.get('ALERT_SMTP_PASS', '')
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
