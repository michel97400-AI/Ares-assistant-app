# Ares Assistant Backend

Backend FastAPI pour Ares Assistant, se connecte à LM Studio pour utiliser des modèles IA locaux.

## Installation

### 1. Installer les dépendances Python

```bash
pip install -r requirements.txt
```

### 2. Configurer LM Studio

- Télécharge et installe [LM Studio](https://lmstudio.ai/)
- Lance LM Studio
- Charge un modèle (ex: Mistral 7B)
- Lance le serveur local (devrait être sur `http://localhost:1234`)

### 3. Configuration

Édite le fichier `.env` si nécessaire :
- `LM_STUDIO_API_URL` : URL de LM Studio (défaut: `http://localhost:1234/v1`)
- `MODEL_NAME` : Nom du modèle
- `MAX_TOKENS` : Nombre maximum de tokens
- `TEMPERATURE` : Température de la génération

## Lancer le serveur

```bash
python main.py
```

Ou avec uvicorn directement :

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Le serveur sera disponible sur `http://localhost:8000`

## Documentation API

Une fois le serveur lancé, accède à la documentation interactive :
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Endpoints

### POST `/api/chat/message`
Envoie un message et reçoit une réponse

**Body:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Bonjour, comment ça va ?"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 2000
}
```

**Réponse:**
```json
{
  "response": "Réponse du modèle...",
  "model": "local-model"
}
```

### GET `/health`
Vérifier que le serveur est en ligne

## Connecter avec le Frontend

Dans le frontend React, fais un appel à:

```javascript
const response = await fetch('http://localhost:8000/api/chat/message', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messages: [{ role: 'user', content: userMessage }]
  })
});
```

## Troubleshooting

### Erreur: "LM Studio n'est pas accessible"
- Vérifie que LM Studio est lancé
- Vérifie que le port 1234 n'est pas bloqué
- Essaie d'accéder à `http://localhost:1234/v1/models` dans le navigateur

### Erreur CORS
- Le backend accepte les requêtes de `localhost:5173` (Vite) par défaut
- Modifie les `origins` dans `main.py` si nécessaire

## Packager en .exe

Pour créer un executable Windows :

```bash
pip install pyinstaller
pyinstaller --onefile main.py
```

Le fichier `.exe` sera généré dans le dossier `dist/`.
