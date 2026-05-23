from flask import jsonify
import requests
import json
from urllib.parse import quote

class OSINTSearch:
    def __init__(self):
        self.results = {
            "pseudo": [],
            "email": [],
            "person": []
        }
    
    def search_pseudo_platforms(self, pseudo):
        """Cherche si un pseudo existe sur différentes plateformes"""
        platforms = {
            "GitHub": f"https://api.github.com/users/{pseudo}",
            "Twitter": f"https://twitter.com/{pseudo}",
            "Reddit": f"https://www.reddit.com/user/{pseudo}",
            "Instagram": f"https://www.instagram.com/{pseudo}",
            "YouTube": f"https://www.youtube.com/@{pseudo}",
            "TikTok": f"https://www.tiktok.com/@{pseudo}",
            "Twitch": f"https://www.twitch.tv/{pseudo}",
            "Pinterest": f"https://www.pinterest.com/{pseudo}",
            "Snapchat": f"https://www.snapchat.com/add/{pseudo}",
            "Discord": f"https://discordapp.com/users/{pseudo}",
        }
        
        results = []
        
        # Vérifier GitHub avec API
        try:
            response = requests.get(platforms["GitHub"], timeout=5)
            if response.status_code == 200:
                user_data = response.json()
                results.append({
                    "platform": "GitHub",
                    "found": True,
                    "url": f"https://github.com/{pseudo}",
                    "info": {
                        "name": user_data.get("name", "N/A"),
                        "bio": user_data.get("bio", "N/A"),
                        "followers": user_data.get("followers", 0),
                        "public_repos": user_data.get("public_repos", 0),
                        "created_at": user_data.get("created_at", "N/A")
                    }
                })
            else:
                results.append({
                    "platform": "GitHub",
                    "found": False,
                    "url": platforms["GitHub"]
                })
        except:
            results.append({
                "platform": "GitHub",
                "found": False,
                "url": platforms["GitHub"],
                "error": "Erreur de connexion"
            })
        
        # Pour les autres, on retourne simplement les URLs
        for platform, url in platforms.items():
            if platform != "GitHub":
                results.append({
                    "platform": platform,
                    "url": url,
                    "status": "À vérifier manuellement"
                })
        
        return results
    
    def search_email_accounts(self, email):
        """Cherche les comptes associés à un email"""
        results = []
        
        # Services qui peuvent être recherchés
        email_services = [
            {
                "name": "Gravatar",
                "url": f"https://www.gravatar.com/{email}"
            },
            {
                "name": "Have I Been Pwned",
                "url": f"https://haveibeenpwned.com/PwnedWebsites"
            },
            {
                "name": "Email Reverse Lookup",
                "url": f"https://tools.emailhippo.com/"
            }
        ]
        
        results = email_services
        
        # Chercher sur Google (méthode simple)
        results.append({
            "name": "Google Search",
            "url": f"https://www.google.com/search?q=%22{quote(email)}%22",
            "tip": "Cherche l'email entre guillemets"
        })
        
        return results
    
    def search_person_info(self, name):
        """Cherche des infos publiques sur une personne"""
        results = {
            "sources": [
                {
                    "name": "Google Search",
                    "url": f"https://www.google.com/search?q={quote(name)}",
                    "description": "Recherche générale"
                },
                {
                    "name": "LinkedIn",
                    "url": f"https://www.linkedin.com/search/results/people/?keywords={quote(name)}",
                    "description": "Profil professionnel"
                },
                {
                    "name": "Facebook",
                    "url": f"https://www.facebook.com/search/people/?q={quote(name)}",
                    "description": "Profil social"
                },
                {
                    "name": "Twitter/X",
                    "url": f"https://twitter.com/search?q={quote(name)}",
                    "description": "Tweets et profils"
                },
                {
                    "name": "Wikipedia",
                    "url": f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={quote(name)}&format=json",
                    "description": "Articles Wikipedia"
                }
            ],
            "tips": [
                "Ajoute des guillemets pour une recherche exacte",
                "Utilise les filtres par date pour des infos récentes",
                "Cherche sur plusieurs plateformes pour croiser les données",
                "Recherche aussi par image avec Google Images"
            ]
        }
        
        return results

def perform_osint_search(search_type, query):
    """Effectue une recherche OSINT selon le type"""
    osint = OSINTSearch()
    
    if search_type == "pseudo":
        return {
            "type": "pseudo",
            "query": query,
            "results": osint.search_pseudo_platforms(query),
            "message": f"Résultats pour le pseudo '{query}' sur différentes plateformes :"
        }
    
    elif search_type == "email":
        return {
            "type": "email",
            "query": query,
            "results": osint.search_email_accounts(query),
            "message": f"Ressources pour chercher l'email '{query}' :"
        }
    
    elif search_type == "person":
        return {
            "type": "person",
            "query": query,
            "results": osint.search_person_info(query),
            "message": f"Ressources pour chercher des infos sur '{query}' :"
        }
    
    else:
        return {
            "error": "Type de recherche non reconnu",
            "types_disponibles": ["pseudo", "email", "person"]
        }
