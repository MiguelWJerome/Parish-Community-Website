import hashlib
import hmac
import json
import os
import re
import secrets
import smtplib
import sqlite3
import threading
import time
import urllib.request
from datetime import datetime, timezone
from email.message import EmailMessage
from urllib.parse import quote

from bs4 import BeautifulSoup
from flask import Flask, jsonify, make_response, redirect, render_template, request, session, url_for

import website_config as cfg

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'olmc-veronica-secret-key-2026-speray')

os.makedirs(cfg.DATA_DIR, exist_ok=True)
SYS_DB_PATH = os.path.join(cfg.DATA_DIR, 'system_variables.db')

# Pre-computed SHA-256 digest of the normalized admin portal password (never stored in plaintext)
DEFAULT_PORTAL_PASSWORD_HASH = '7386c2e0dfb2d908756287371d56303c27076b8b02ea6700fffbc950db3f98d1'
LOCKOUT_ERROR_MESSAGE = 'ERROR TRIED 5 TIMES, sending email to Michael (Dev) to make sure you\'re not hackers.'


def normalize_portal_password(raw_password):
    """Strip all whitespace and lowercase so password verification is case- and space-insensitive."""
    return re.sub(r'\s+', '', raw_password or '').lower()


def hash_portal_password(raw_password):
    """Return the SHA-256 hex digest of the normalized password."""
    normalized = normalize_portal_password(raw_password)
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def init_system_variables():
    """Initialize SQLite tables for system configuration and brute-force login tracking."""
    conn = sqlite3.connect(SYS_DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS system_variables (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS login_attempts (
            ip TEXT PRIMARY KEY,
            failed_count INTEGER DEFAULT 0,
            first_failed_at REAL DEFAULT 0,
            locked_until REAL DEFAULT 0,
            alert_sent INTEGER DEFAULT 0
        )
    ''')
    cursor.execute("SELECT value FROM system_variables WHERE key = 'portal_password_hash'")
    if not cursor.fetchone():
        cursor.execute(
            "INSERT OR REPLACE INTO system_variables (key, value) VALUES (?, ?)",
            ('portal_password_hash', DEFAULT_PORTAL_PASSWORD_HASH)
        )
    conn.commit()
    conn.close()


init_system_variables()


def get_system_variable(key, default=None):
    try:
        conn = sqlite3.connect(SYS_DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT value FROM system_variables WHERE key = ?", (key,))
        row = cursor.fetchone()
        conn.close()
        if row and row[0] is not None:
            return row[0]
    except Exception as e:
        app.logger.error(f"Error reading system variable {key}: {e}")
    return default


def get_client_ip():
    forwarded = request.headers.get('X-Forwarded-For', '')
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.remote_addr or 'unknown'


def _send_security_alert(client_ip, user_agent):
    """Send a security alert email to the developer via Resend API or SMTP SSL."""
    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')
    subject = '[OLMC Security Alert] 5 Failed Admin Portal Login Attempts'
    body = (
        f"Security Alert for Our Lady of Mount Carmel Website\n\n"
        f"Someone failed the Admin Portal password {cfg.MAX_LOGIN_ATTEMPTS} times.\n"
        f"IP Address: {client_ip}\n"
        f"Time: {timestamp}\n"
        f"User-Agent: {user_agent}\n"
        f"Action Taken: IP locked out for {cfg.LOCKOUT_MINUTES} minutes.\n"
    )

    recipient = cfg.ALERT_EMAIL_TO or cfg.ALERT_SMTP_USER
    if cfg.RESEND_API_KEY and recipient:
        try:
            payload = json.dumps({
                'from': 'OLMC Security <onboarding@resend.dev>',
                'to': [recipient],
                'subject': subject,
                'text': body,
            }).encode('utf-8')
            req = urllib.request.Request(
                'https://api.resend.com/emails',
                data=payload,
                headers={
                    'Authorization': f'Bearer {cfg.RESEND_API_KEY}',
                    'Content-Type': 'application/json',
                },
                method='POST',
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                app.logger.info(f"Security alert sent via Resend ({resp.status}) for IP {client_ip}")
            return
        except Exception as e:
            app.logger.error(f"Failed sending Resend security alert: {e}")

    if cfg.ALERT_SMTP_USER and cfg.ALERT_SMTP_PASS and recipient:
        try:
            msg = EmailMessage()
            msg['Subject'] = subject
            msg['From'] = cfg.ALERT_SMTP_USER
            msg['To'] = recipient
            msg.set_content(body)
            with smtplib.SMTP_SSL(cfg.ALERT_SMTP_HOST, cfg.ALERT_SMTP_PORT, timeout=10) as server:
                server.login(cfg.ALERT_SMTP_USER, cfg.ALERT_SMTP_PASS)
                server.send_message(msg)
            app.logger.info(f"Security alert sent via SMTP for IP {client_ip}")
            return
        except Exception as e:
            app.logger.error(f"Failed sending SMTP security alert: {e}")

    app.logger.warning(
        f"Lockout triggered for IP {client_ip}, but no email credentials "
        f"(ALERT_SMTP_USER/ALERT_SMTP_PASS or RESEND_API_KEY) are configured."
    )


def send_lockout_alert_async(client_ip, user_agent):
    threading.Thread(target=_send_security_alert, args=(client_ip, user_agent), daemon=True).start()


@app.route('/')
def index():
    return redirect(url_for('home'))


@app.route('/home')
def home():
    return render_template('home.html')


@app.route('/donate')
def donate():
    return render_template('donate.html')


@app.route('/contact')
def contact():
    return render_template('contact.html')


@app.route('/gallery')
def gallery():
    return render_template('gallery.html')


@app.route('/beliefs')
def beliefs():
    return render_template('beliefs.html')


@app.route('/api/portal_login', methods=['POST'])
def api_portal_login():
    data = request.get_json(silent=True) or {}
    entered = data.get('password', '')
    client_ip = get_client_ip()
    user_agent = request.headers.get('User-Agent', '')[:250]
    now = time.time()
    window_seconds = cfg.LOCKOUT_MINUTES * 60

    conn = sqlite3.connect(SYS_DB_PATH)
    cursor = conn.cursor()
    cursor.execute(
        "SELECT failed_count, first_failed_at, locked_until, alert_sent FROM login_attempts WHERE ip = ?",
        (client_ip,)
    )
    row = cursor.fetchone()

    if row:
        failed_count, first_failed_at, locked_until, alert_sent = row
        if locked_until and now < locked_until:
            conn.close()
            return jsonify({'status': 'locked', 'message': LOCKOUT_ERROR_MESSAGE}), 429
        # Reset counter if previous failure window expired
        if first_failed_at and (now - first_failed_at) > window_seconds:
            failed_count, first_failed_at, locked_until, alert_sent = 0, now, 0, 0
    else:
        failed_count, first_failed_at, locked_until, alert_sent = 0, now, 0, 0

    expected_hash = get_system_variable('portal_password_hash', DEFAULT_PORTAL_PASSWORD_HASH)
    submitted_hash = hash_portal_password(entered)

    if hmac.compare_digest(submitted_hash, expected_hash):
        cursor.execute("DELETE FROM login_attempts WHERE ip = ?", (client_ip,))
        conn.commit()
        conn.close()
        entry_token = secrets.token_urlsafe(32)
        session['portal_authenticated'] = True
        session['portal_entry_token'] = entry_token
        return jsonify({
            'status': 'ok',
            'redirect': url_for('admin'),
            'entry_token': entry_token
        }), 200

    # Handle failed attempt
    if failed_count == 0:
        first_failed_at = now
    failed_count += 1

    if failed_count >= cfg.MAX_LOGIN_ATTEMPTS:
        locked_until = now + window_seconds
        should_alert = not bool(alert_sent)
        cursor.execute(
            """
            INSERT OR REPLACE INTO login_attempts
            (ip, failed_count, first_failed_at, locked_until, alert_sent)
            VALUES (?, ?, ?, ?, 1)
            """,
            (client_ip, failed_count, first_failed_at, locked_until)
        )
        conn.commit()
        conn.close()
        if should_alert:
            send_lockout_alert_async(client_ip, user_agent)
        return jsonify({'status': 'locked', 'message': LOCKOUT_ERROR_MESSAGE}), 429

    cursor.execute(
        """
        INSERT OR REPLACE INTO login_attempts
        (ip, failed_count, first_failed_at, locked_until, alert_sent)
        VALUES (?, ?, ?, 0, 0)
        """,
        (client_ip, failed_count, first_failed_at)
    )
    conn.commit()
    conn.close()

    remaining = cfg.MAX_LOGIN_ATTEMPTS - failed_count
    return jsonify({
        'status': 'error',
        'message': f'Wrong password. Please try again. ({remaining} attempt{"s" if remaining != 1 else ""} left)'
    }), 401


@app.route('/admin', methods=['POST'])
def admin():
    expected_token = session.pop('portal_entry_token', None)
    submitted_token = request.form.get('entry_token', '')
    if (
        not session.get('portal_authenticated')
        or not expected_token
        or not hmac.compare_digest(submitted_token, expected_token)
    ):
        return redirect(url_for('home'))

    resp = make_response(render_template('admin.html'))
    resp.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0, private'
    resp.headers['Pragma'] = 'no-cache'
    resp.headers['Expires'] = '0'
    return resp


@app.route('/admin/logout')
def admin_logout():
    session.pop('portal_authenticated', None)
    session.pop('portal_entry_token', None)
    return redirect(url_for('home'))


@app.route('/search')
def search():
    query = request.args.get('q', '').strip()
    results = []

    if query:
        query_pattern = re.compile(re.escape(query), re.IGNORECASE)
        test_client = app.test_client()

        seen_endpoints = set()
        for rule in app.url_map.iter_rules():
            if rule.endpoint in (
                'static', 'search', 'index', 'admin', 'admin_logout',
                'api_portal_login', 'health_check'
            ) or rule.arguments:
                continue
            if 'GET' not in rule.methods or rule.endpoint in seen_endpoints:
                continue
            seen_endpoints.add(rule.endpoint)

            try:
                response = test_client.get(rule.rule)
                if response.status_code != 200:
                    continue

                soup = BeautifulSoup(response.get_data(as_text=True), 'html.parser')
                for tag in soup(['script', 'style', 'nav', 'header', 'footer']):
                    tag.decompose()

                title = ''
                if soup.title and soup.title.string:
                    title = soup.title.string.split('|')[0].strip()
                elif soup.find('h1'):
                    title = soup.find('h1').get_text(strip=True)
                else:
                    title = rule.endpoint.replace('_', ' ').capitalize()

                content_area = soup.find('main') or soup.find(class_='content-container') or soup.body
                if not content_area:
                    continue

                full_text = content_area.get_text(separator=' ', strip=True)
                matches = list(query_pattern.finditer(full_text))
                if matches:
                    snippets = []
                    seen_spans = []
                    for match in matches[:3]:
                        start = max(0, match.start() - 60)
                        if start > 0:
                            prev_space = full_text.rfind(' ', max(0, start - 20), start + 20)
                            if prev_space != -1:
                                start = prev_space + 1

                        end = min(len(full_text), match.end() + 60)
                        if end < len(full_text):
                            next_space = full_text.find(' ', max(0, end - 20), min(len(full_text), end + 20))
                            if next_space != -1:
                                end = next_space

                        if any(abs(start - s) < 30 for s in seen_spans):
                            continue
                        seen_spans.append(start)

                        raw_snippet = full_text[start:end].strip()
                        if start > 0:
                            raw_snippet = '...' + raw_snippet
                        if end < len(full_text):
                            raw_snippet = raw_snippet + '...'

                        highlighted = query_pattern.sub(
                            lambda m: f'<mark class="search-highlight">{m.group(0)}</mark>',
                            raw_snippet
                        )
                        snippets.append(highlighted)

                    results.append({
                        'title': title,
                        'endpoint': rule.endpoint,
                        'url': url_for(rule.endpoint) + f'?q={quote(query)}',
                        'snippets': snippets,
                        'match_count': len(matches)
                    })
            except Exception as e:
                app.logger.error(f"Error indexing {rule.endpoint}: {e}")

    return render_template('search.html', query=query, results=results, total_results=len(results))


@app.route('/health')
def health_check():
    return "OK", 200


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    app.run(host='0.0.0.0', port=port, debug=True)
