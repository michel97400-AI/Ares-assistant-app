import sqlite3
import json
from datetime import datetime
from pathlib import Path
import base64

DB_PATH = Path(__file__).parent / "conversations.db"

def get_db_connection():
    """Crée une connexion à la base de données"""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialise la base de données"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Table des utilisateurs
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Table des conversations
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    ''')
    
    # Table des messages
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            image BLOB,
            image_type TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
        )
    ''')
    
    # Ajouter les colonnes image et image_type si elles n'existent pas
    cursor.execute("PRAGMA table_info(messages)")
    columns = [column[1] for column in cursor.fetchall()]
    
    if 'image' not in columns:
        cursor.execute('ALTER TABLE messages ADD COLUMN image BLOB')
    if 'image_type' not in columns:
        cursor.execute('ALTER TABLE messages ADD COLUMN image_type TEXT')
    
    conn.commit()
    conn.close()

def create_conversation(title, user_id):
    """Crée une nouvelle conversation"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        'INSERT INTO conversations (user_id, title) VALUES (?, ?)',
        (user_id, title)
    )
    conn.commit()
    conv_id = cursor.lastrowid
    conn.close()
    
    return conv_id

def get_all_conversations(user_id):
    """Récupère toutes les conversations d'un utilisateur"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        'SELECT id, title, created_at, updated_at FROM conversations WHERE user_id = ? ORDER BY updated_at DESC',
        (user_id,)
    )
    conversations = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    return conversations

def get_conversation_with_messages(conversation_id, user_id=None):
    """Récupère une conversation avec tous ses messages"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT id, title, user_id, created_at FROM conversations WHERE id = ?', (conversation_id,))
    conv_row = cursor.fetchone()
    
    if not conv_row:
        conn.close()
        return None
    
    conversation = dict(conv_row)
    
    if user_id and conversation['user_id'] != user_id:
        conn.close()
        return None
    
    # 👈 Ajouter image et image_type dans le SELECT
    cursor.execute(
        'SELECT id, role, content, image, image_type, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at',
        (conversation_id,)
    )
    
    messages = []
    for row in cursor.fetchall():
        msg = dict(row)
        # Convertir l'image en base64 pour le frontend
        if msg['image']:
            img_base64 = base64.b64encode(msg['image']).decode('utf-8')
            msg['image_url'] = f"data:{msg['image_type']};base64,{img_base64}"
        else:
            msg['image_url'] = None
        del msg['image']  # Ne pas envoyer le binaire brut
        messages.append(msg)
    
    conversation['messages'] = messages
    conn.close()
    return conversation

def add_message(conversation_id, role, content, image_data=None, image_type=None):
    """Ajoute un message à une conversation avec image optionnelle"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        'INSERT INTO messages (conversation_id, role, content, image, image_type) VALUES (?, ?, ?, ?, ?)',
        (conversation_id, role, content, image_data, image_type)
    )
    
    # Mettre à jour le timestamp de la conversation
    cursor.execute(
        'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        (conversation_id,)
    )
    
    conn.commit()
    message_id = cursor.lastrowid
    conn.close()
    
    return message_id

def delete_conversation(conversation_id):
    """Supprime une conversation et tous ses messages"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('DELETE FROM conversations WHERE id = ?', (conversation_id,))
    conn.commit()
    conn.close()

def update_conversation_title(conversation_id, title):
    """Met à jour le titre d'une conversation"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        'UPDATE conversations SET title = ? WHERE id = ?',
        (title, conversation_id)
    )
    conn.commit()
    conn.close()

# ========== AUTHENTIFICATION ==========

def create_user(email, password_hash):
    """Crée un nouvel utilisateur"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute(
            'INSERT INTO users (email, password_hash) VALUES (?, ?)',
            (email, password_hash)
        )
        conn.commit()
        user_id = cursor.lastrowid
        conn.close()
        return user_id
    except sqlite3.IntegrityError:
        conn.close()
        return None  # Email déjà utilisé

def get_user_by_email(email):
    """Récupère un utilisateur par email"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT id, email, password_hash, created_at FROM users WHERE email = ?', (email,))
    user = cursor.fetchone()
    conn.close()
    
    return dict(user) if user else None

def get_user_by_id(user_id):
    """Récupère un utilisateur par ID"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT id, email, created_at FROM users WHERE id = ?', (user_id,))
    user = cursor.fetchone()
    conn.close()
    
    return dict(user) if user else None

# Initialiser la DB au démarrage
init_db()
