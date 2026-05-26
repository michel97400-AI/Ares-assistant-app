from flask import Flask, request, jsonify, session, Blueprint
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash, check_password_hash
import os
import requests
import json
import re
import base64
from datetime import datetime, timedelta
from flask import send_from_directory
from osint_engine import perform_osint_search

load_dotenv()


from config import LM_STUDIO_API_URL, LM_STUDIO_API_KEY, MAX_TOKENS, TEMPERATURE, MODEL_NAME
from database import (
    create_conversation,
    get_all_conversations,
    get_conversation_with_messages,
    add_message,
    delete_conversation,
    update_conversation_title,
    create_user,
    get_user_by_email,
    get_user_by_id
)

app = Flask(__name__)

CORS(app, supports_credentials=True)

# Configuration de la session
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'None'  
app.config['SESSION_COOKIE_SECURE'] = True       
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=7)

def clean_reasoning_output(text):
    """
    Nettoie les outputs de modèles avec reasoning (Mistral 8B Reasoning, etc.)
    Supprime les sections de pensée et ne garde que la réponse finale.
    """
    # Supprimer les balises [THINK]...[/THINK]
    text = re.sub(r'\[THINK\].*?\[/THINK\]', '', text, flags=re.DOTALL)
    
    # Supprimer les balises <thinking>...</thinking>
    text = re.sub(r'<thinking>.*?</thinking>', '', text, flags=re.DOTALL)
    
    # Supprimer les balises [REASONING]...[/REASONING]
    text = re.sub(r'\[REASONING\].*?\[/REASONING\]', '', text, flags=re.DOTALL)
    
    # Supprimer les balises <reasoning>...</reasoning>
    text = re.sub(r'<reasoning>.*?</reasoning>', '', text, flags=re.DOTALL)
    
    # Nettoie les espaces blancs excessifs
    text = re.sub(r'\n\s*\n', '\n', text)  # Supprime les lignes vides multiples
    text = text.strip()
    
    return text

# Routes catch-all pour servir React (doit être APRÈS toutes les routes API)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    if path and os.path.exists(os.path.join('static', path)):
        return send_from_directory('static', path)
    return send_from_directory('static', 'index.html')

@app.route('/', methods=['GET'])
def root():
    return jsonify({
        "message": "Bienvenue sur Ares Assistant API",
        "version": "1.0.0"
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"})

# ========== AUTHENTIFICATION ENDPOINTS ==========

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Crée un nouveau compte utilisateur"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        # Validation
        if not email or not password:
            return jsonify({"detail": "Email et mot de passe requis"}), 400
        
        if len(password) < 6:
            return jsonify({"detail": "Le mot de passe doit contenir au moins 6 caractères"}), 400
        
        if '@' not in email:
            return jsonify({"detail": "Email invalide"}), 400
        
        # Vérifier si l'utilisateur existe déjà
        existing_user = get_user_by_email(email)
        if existing_user:
            return jsonify({"detail": "Un compte avec cet email existe déjà"}), 400
        
        # Créer l'utilisateur
        password_hash = generate_password_hash(password)
        user_id = create_user(email, password_hash)
        
        if not user_id:
            return jsonify({"detail": "Erreur lors de la création du compte"}), 500
        
        # Créer une session
        session.permanent = True
        session['user_id'] = user_id
        
        return jsonify({
            "id": user_id,
            "email": email,
            "message": "Compte créé avec succès"
        }), 201
    
    except Exception as e:
        print(f"Erreur registration: {str(e)}")
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Connecte un utilisateur"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        # Validation
        if not email or not password:
            return jsonify({"detail": "Email et mot de passe requis"}), 400
        
        # Récupérer l'utilisateur
        user = get_user_by_email(email)
        if not user or not check_password_hash(user['password_hash'], password):
            return jsonify({"detail": "Email ou mot de passe incorrect"}), 401
        
        # Créer une session
        session.permanent = True
        session['user_id'] = user['id']
        
        return jsonify({
            "id": user['id'],
            "email": user['email'],
            "message": "Connexion réussie"
        }), 200
    
    except Exception as e:
        print(f"Erreur login: {str(e)}")
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.clear()
    response = jsonify({"message": "Déconnexion réussie"})
    # Forcer l'expiration du cookie de session
    response.delete_cookie('session')
    return response, 200

@app.route('/api/auth/me', methods=['GET'])
def get_current_user():
    """Récupère l'utilisateur actuellement connecté"""
    try:
        user_id = session.get('user_id')
        
        if not user_id:
            return jsonify({"detail": "Non authentifié"}), 401
        
        user = get_user_by_id(user_id)
        if not user:
            session.clear()
            return jsonify({"detail": "Utilisateur non trouvé"}), 401
        
        return jsonify(user), 200
    
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500

# ========== CONVERSATIONS ENDPOINTS ==========

@app.route('/api/conversations', methods=['GET'])
def list_conversations():
    """Récupère la liste de toutes les conversations"""
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"detail": "Non authentifié"}), 401
        
        conversations = get_all_conversations(user_id)
        return jsonify(conversations)
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500

@app.route('/api/conversations', methods=['POST'])
def create_new_conversation():
    """Crée une nouvelle conversation"""
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"detail": "Non authentifié"}), 401
        
        data = request.get_json()
        title = data.get('title', f'Conversation {datetime.now().strftime("%Y-%m-%d %H:%M")}')
        
        conv_id = create_conversation(title, user_id)
        
        return jsonify({
            "id": conv_id,
            "title": title,
            "messages": [],
            "created_at": datetime.now().isoformat()
        }), 201
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500

@app.route('/api/conversations/<int:conversation_id>', methods=['GET'])
def get_conversation(conversation_id):
    """Récupère une conversation avec tous ses messages"""
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"detail": "Non authentifié"}), 401
        
        conversation = get_conversation_with_messages(conversation_id, user_id)
        
        if not conversation:
            return jsonify({"detail": "Conversation non trouvée"}), 404
        
        return jsonify(conversation)
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500

@app.route('/api/conversations/<int:conversation_id>', methods=['DELETE'])
def delete_conv(conversation_id):
    """Supprime une conversation"""
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"detail": "Non authentifié"}), 401
        
        # Vérifier l'accès
        conversation = get_conversation_with_messages(conversation_id, user_id)
        if not conversation:
            return jsonify({"detail": "Conversation non trouvée"}), 404
        
        delete_conversation(conversation_id)
        return jsonify({"status": "ok"})
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500

@app.route('/api/conversations/<int:conversation_id>/title', methods=['PUT'])
def update_title(conversation_id):
    """Met à jour le titre d'une conversation"""
    try:
        data = request.get_json()
        title = data.get('title')
        
        if not title:
            return jsonify({"detail": "Titre requis"}), 400
        
        update_conversation_title(conversation_id, title)
        return jsonify({"status": "ok"})
    except Exception as e:
        return jsonify({"detail": f"Erreur: {str(e)}"}), 500


@app.route('/api/chat/message', methods=['POST'])
def send_message():
    """
    Envoie un message à LM Studio et récupère une réponse
    Sauvegarde le message et la réponse dans la base de données
    """
    try:
        data = request.get_json()
        
        if not data or 'messages' not in data:
            return jsonify({"detail": "Données invalides"}), 400
        
        conversation_id = data.get('conversation_id')
        messages = data.get('messages', [])
        temperature = data.get('temperature', TEMPERATURE)
        max_tokens = data.get('max_tokens', MAX_TOKENS)
        model = data.get('model', MODEL_NAME)
        
        # Récupérer le dernier message utilisateur
        if not messages or messages[-1].get('role') != 'user':
            return jsonify({"detail": "Le dernier message doit être de l'utilisateur"}), 400
        
        user_message_content = messages[-1].get('content')
        
        # Sauvegarder le message utilisateur dans la DB
        if conversation_id:
            add_message(conversation_id, 'user', user_message_content)

        # Récupérer le nom de l'utilisateur connecté si disponible
        user_id = session.get('user_id')
        user_name = None
        if user_id:
            user = get_user_by_id(user_id)
            if user:
                user_name = user['email'].split('@')[0].capitalize()

        # Personnaliser le prompt système
        if user_name:
            system_content = f"Tu es Arés, un assistant IA intelligent et bienveillant. Tu t'adresses à {user_name}. Tu réponds toujours en français de manière claire et utile."
        else:
            system_content = "Tu es Arés, un assistant IA intelligent et bienveillant. Tu réponds toujours en français de manière claire et utile."

        system_prompt = {
            "role": "system",
            "content": system_content
        }
        
        # Préparer le payload pour LM Studio
        payload = {
            "model": model,
            "messages": [system_prompt] + messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": False
        }
        
        headers = {
            "Authorization": f"Bearer {LM_STUDIO_API_KEY}",
            "Content-Type": "application/json"
        }
        
        # Appel à LM Studio
        response = requests.post(
            f"{LM_STUDIO_API_URL}/chat/completions",
            json=payload,
            headers=headers,
            timeout=60
        )
        
        if response.status_code != 200:
            return jsonify({"detail": f"Erreur LM Studio: {response.text}"}), response.status_code
        
        data = response.json()
        ai_response = data["choices"][0]["message"]["content"]
        
        # Nettoyer la réponse si elle contient du reasoning
        ai_response = clean_reasoning_output(ai_response)
        
        # Sauvegarder la réponse du bot dans la DB
        if conversation_id:
            add_message(conversation_id, 'assistant', ai_response)
        
        return jsonify({
            "response": ai_response,
            "model": model
        })
        
    except requests.exceptions.ConnectionError:
        return jsonify({
            "detail": "LM Studio n'est pas accessible. Vérifiez que le serveur est démarré sur http://localhost:1234"
        }), 503
    except Exception as e:
        print(f"Erreur: {str(e)}")
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/chat/message-with-image', methods=['POST'])
def send_message_with_image():
    """
    Envoie un message avec une image à LM Studio
    """
    try:
        # Récupérer les fichiers et données
        if 'image' not in request.files:
            return jsonify({"detail": "Aucune image fournie"}), 400
        
        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"detail": "Aucune image sélectionnée"}), 400
        
        # Récupérer les paramètres du formulaire
        try:
            conversation_id_str = request.form.get('conversation_id', '')
            conversation_id = int(conversation_id_str) if conversation_id_str else None
        except (ValueError, TypeError):
            conversation_id = None
        
        try:
            messages_json = request.form.get('messages', '[]')
            messages = json.loads(messages_json)
        except json.JSONDecodeError as e:
            return jsonify({"detail": f"Format JSON invalide: {str(e)}"}), 400
        
        temperature = float(request.form.get('temperature', TEMPERATURE))
        max_tokens = int(request.form.get('max_tokens', MAX_TOKENS))
        model = request.form.get('model', MODEL_NAME)
        
        if not messages or messages[-1].get('role') != 'user':
            return jsonify({"detail": "Le dernier message doit être de l'utilisateur"}), 400
        
        user_message_content = messages[-1].get('content')
        
        # Lire l'image en binaire
        image_data = image_file.read()
        content_type = image_file.content_type or 'image/jpeg'
        
        # Sauvegarder le message utilisateur dans la DB avec l'image
        if conversation_id:
            add_message(conversation_id, 'user', user_message_content, image_data, content_type)
        
        # Récupérer le nom de l'utilisateur connecté si disponible
        user_id = session.get('user_id')
        user_name = None
        if user_id:
            user = get_user_by_id(user_id)
            if user:
                user_name = user['email'].split('@')[0].capitalize()
        
        # Personnaliser le prompt système
        if user_name:
            system_content = f"Tu es Arés, un assistant IA intelligent et bienveillant. Tu t'adresses à {user_name}. Tu réponds toujours en français de manière claire et utile."
        else:
            system_content = "Tu es Arés, un assistant IA intelligent et bienveillant. Tu réponds toujours en français de manière claire et utile."
        
        system_prompt = {
            "role": "system",
            "content": system_content
        }
        
        # Construire le message utilisateur avec l'image (format OpenAI compatible)
        # Encoder l'image en base64 pour LM Studio
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        
        user_message_with_image = {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": user_message_content
                },
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:{content_type};base64,{image_base64}"
                    }
                }
            ]
        }
        
        # Préparer le payload pour LM Studio
        payload_messages = [system_prompt]
        
        # Ajouter les messages précédents (sans les images)
        for msg in messages[:-1]:
            payload_messages.append({
                "role": msg.get("role"),
                "content": msg.get("content")
            })
        
        # Ajouter le message avec l'image
        payload_messages.append(user_message_with_image)
        
        payload = {
            "model": model,
            "messages": payload_messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": False
        }
        
        headers = {
            "Authorization": f"Bearer {LM_STUDIO_API_KEY}",
            "Content-Type": "application/json"
        }
        
        print(f"DEBUG: Envoi à LM Studio avec image")
        print(f"DEBUG: Model: {model}")
        
        # Appel à LM Studio
        response = requests.post(
            f"{LM_STUDIO_API_URL}/chat/completions",
            json=payload,
            headers=headers,
            timeout=60
        )
        
        if response.status_code != 200:
            error_detail = f"LM Studio error ({response.status_code}): {response.text[:500]}"
            print(f"DEBUG: {error_detail}")
            return jsonify({"detail": error_detail}), response.status_code
        
        data = response.json()
        ai_response = data["choices"][0]["message"]["content"]
        
        # Nettoyer la réponse si elle contient du reasoning
        ai_response = clean_reasoning_output(ai_response)
        
        # Sauvegarder la réponse du bot dans la DB
        if conversation_id:
            add_message(conversation_id, 'assistant', ai_response)
        
        return jsonify({
            "response": ai_response,
            "model": model
        })
        
    except requests.exceptions.ConnectionError as e:
        print(f"Erreur connection: {str(e)}")
        return jsonify({
            "detail": "LM Studio n'est pas accessible. Vérifiez que le serveur est démarré sur http://localhost:1234"
        }), 503
    except requests.exceptions.Timeout:
        print("Erreur: Timeout LM Studio")
        return jsonify({
            "detail": "LM Studio a mis trop de temps à répondre (timeout)"
        }), 503
    except Exception as e:
        print(f"Erreur dans send_message_with_image: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/messages/<int:message_id>/image')
def get_message_image(message_id):
    """Récupère l'image d'un message"""
    try:
        from database import get_db_connection
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            'SELECT image, image_type FROM messages WHERE id = ?',
            (message_id,)
        )
        row = cursor.fetchone()
        conn.close()
        
        if not row or not row['image']:
            return jsonify({"detail": "Image non trouvée"}), 404
        
        # Retourner l'image binaire
        return send_from_directory.__wrapped__(
            request.environ['werkzeug.request'],
            None
        ) or app.response_class(
            response=row['image'],
            status=200,
            mimetype=row['image_type'] or 'image/jpeg'
        )
    except Exception as e:
        print(f"Erreur: {str(e)}")
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500
    

@app.route('/api/osint/search', methods=['POST'])
def osint_search():
    """Effectue une recherche OSINT"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({"detail": "Données invalides"}), 400
        
        search_type = data.get('type')
        query = data.get('query', '').strip()
        
        if not search_type:
            return jsonify({"detail": "Type de recherche requis (pseudo, email, person)"}), 400
        
        if not query:
            return jsonify({"detail": "La requête ne peut pas être vide"}), 400
        
        results = perform_osint_search(search_type, query)
        
        if 'error' in results:
            return jsonify({"detail": results['error']}), 400
        
        return jsonify(results), 200
    
    except Exception as e:
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/osint/pseudo/<string:pseudo>', methods=['GET'])
def search_pseudo(pseudo):
    """Recherche un pseudo sur les plateformes"""
    try:
        if not pseudo.strip():
            return jsonify({"detail": "Pseudo invalide"}), 400
        
        results = perform_osint_search("pseudo", pseudo)
        return jsonify(results), 200
    
    except Exception as e:
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/osint/email/<string:email>', methods=['GET'])
def search_email(email):
    """Recherche des infos sur un email"""
    try:
        if not email.strip() or '@' not in email:
            return jsonify({"detail": "Email invalide"}), 400
        
        results = perform_osint_search("email", email)
        return jsonify(results), 200
    
    except Exception as e:
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500

@app.route('/api/osint/person/<string:name>', methods=['GET'])
def search_person(name):
    """Recherche des infos sur une personne"""
    try:
        if not name.strip():
            return jsonify({"detail": "Nom invalide"}), 400
        
        results = perform_osint_search("person", name)
        return jsonify(results), 200
    
    except Exception as e:
        return jsonify({"detail": f"Erreur serveur: {str(e)}"}), 500



if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)

