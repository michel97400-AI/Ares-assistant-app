from flask import Blueprint, request, jsonify
import requests
import json
from typing import Dict, List
import re

osint_bp = Blueprint('osint', __name__)

# URLs des plateformes pour vérifier les pseudos
PLATFORM_URLS = {
    'GitHub': 'https://github.com/{username}',
    'Twitter': 'https://twitter.com/{username}',
    'Reddit': 'https://reddit.com/user/{username}',
    'GitLab': 'https://gitlab.com/{username}',
    'Pastebin': 'https://pastebin.com/u/{username}',
    'TikTok': 'https://tiktok.com/@{username}',
    'Instagram': 'https://instagram.com/{username}',
    'LinkedIn': 'https://linkedin.com/in/{username}',
    'YouTube': 'https://youtube.com/@{username}',
    'Twitch': 'https://twitch.tv/{username}',
}

def check_url_exists(url: str) -> bool:
    """Vérifie si une URL existe avec un HEAD request"""
    try:
        response = requests.head(url, timeout=5, allow_redirects=True)
        # On considère que le compte existe si on ne reçoit pas 404
        return response.status_code != 404
    except:
        # Si erreur, on essaie avec GET
        try:
            response = requests.get(url, timeout=5, allow_redirects=True)
            return response.status_code != 404
        except:
            return False

def search_username(username: str) -> Dict:
    """Recherche un pseudo sur différentes plateformes"""
    results = {
        'platforms': {},
        'found_count': 0
    }
    
    for platform, url_template in PLATFORM_URLS.items():
        url = url_template.format(username=username)
        found = check_url_exists(url)
        
        results['platforms'][platform] = {
            'found': found,
            'url': url if found else None
        }
        
        if found:
            results['found_count'] += 1
    
    return results

def search_email(email: str) -> Dict:
    """Recherche des informations associées à un email"""
    results = {
        'email': email,
        'found': False,
        'associated_accounts': []
    }
    
    # Extraire la partie avant @ et @ et essayer de créer des usernames
    try:
        username_part = email.split('@')[0]
        domain_part = email.split('@')[1]
        
        # Chercher le username sur les plateformes
        username_results = search_username(username_part)
        
        if username_results['found_count'] > 0:
            results['found'] = True
            
            # Construire la liste des comptes associés
            for platform, data in username_results['platforms'].items():
                if data['found']:
                    results['associated_accounts'].append({
                        'platform': platform,
                        'username': username_part,
                        'url': data['url']
                    })
    except:
        pass
    
    return results

def search_person(name: str) -> Dict:
    """Recherche des informations publiques sur une personne"""
    results = {
        'query': name,
        'results': []
    }
    
    try:
        # Utiliser DuckDuckGo pour chercher
        search_url = f"https://duckduckgo.com/?q={name}&format=json"
        response = requests.get(search_url, timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            
            # Extraire les résultats
            if 'Results' in data:
                for result in data['Results'][:5]:  # Limiter à 5 résultats
                    results['results'].append({
                        'name': result.get('Text', ''),
                        'description': result.get('Result', ''),
                        'url': result.get('FirstURL', ''),
                        'sources': [{'name': 'DuckDuckGo', 'url': result.get('FirstURL', '')}]
                    })
    except:
        pass
    
    return results

@osint_bp.route('/search', methods=['POST'])
def osint_search():
    """Endpoint pour les recherches OSINT"""
    try:
        data = request.get_json()
        
        if not data or 'search_type' not in data or 'query' not in data:
            return jsonify({'detail': 'Paramètres manquants'}), 400
        
        search_type = data['search_type']
        query = data['query'].strip()
        
        if not query:
            return jsonify({'detail': 'Requête de recherche vide'}), 400
        
        # Exécuter la recherche appropriée
        if search_type == 'username':
            results = search_username(query)
        elif search_type == 'email':
            results = search_email(query)
        elif search_type == 'person':
            results = search_person(query)
        else:
            return jsonify({'detail': 'Type de recherche invalide'}), 400
        
        return jsonify(results)
        
    except Exception as e:
        print(f"Erreur OSINT: {str(e)}")
        return jsonify({'detail': f"Erreur: {str(e)}"}), 500
