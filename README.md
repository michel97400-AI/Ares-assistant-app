# 🤖 Arés Assistant

Un assistant IA fullstack avec historique des conversations, authentification utilisateur et intégration d'un LLM local via LM Studio.

---

## 🚀 Fonctionnalités

- 💬 Chat intelligent avec un LLM local (via LM Studio)
- 🔐 Authentification complète (inscription / connexion / déconnexion)
- 📝 Historique des conversations sauvegardé par utilisateur
- 🕵️ Mode démo sans compte (historique temporaire)
- 🧹 Nettoyage automatique des outputs de reasoning des LLM
- 📱 Interface responsive

---

## 🛠️ Stack technique

### Frontend
- ⚛️ **React** + Vite
- 🔀 React Router DOM
- 📄 React Markdown

### Backend
- 🐍 **Flask** (Python)
- 🗄️ **SQLite3** via module natif Python
- 🔒 Sessions Flask sécurisées
- 🌐 Flask-CORS

### IA
- 🧠 **LM Studio** — serveur LLM local
- Compatible avec tous les modèles supportés par LM Studio

---

## ⚙️ Installation

### Prérequis
- Python 3.10+
- Node.js 18+
- [LM Studio](https://lmstudio.ai/) installé avec un modèle chargé

### Backend

```bash
# Cloner le projet
git clone https://github.com/michel97400-AI/ares-assistant.git
cd ares-assistant/backend

# Installer les dépendances
pip install -r requirements.txt

# Configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos paramètres

# Lancer le serveur
python app.py
```

### Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env

# Lancer en développement
npm run dev

# Ou builder pour la production
npm run build
```

---

## 🔧 Configuration

### Variables d'environnement Backend (`.env`)

```env
SECRET_KEY=votre-clé-secrète
LM_STUDIO_API_URL=http://localhost:1234/v1
LM_STUDIO_API_KEY=lm-studio
MODEL_NAME=nom-du-modele
MAX_TOKENS=2000
TEMPERATURE=0.7
```

### Variables d'environnement Frontend (`.env`)

```env
VITE_API_URL=
```

> Laisser vide si le frontend est servi par Flask

---

## 🗄️ Structure du projet

```
ares-assistant/
├── backend/
│   ├── app.py              # API Flask principale
│   ├── database.py         # Gestion SQLite
│   ├── config.py           # Configuration
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/          # Pages React
│   │   ├── composants/     # Composants réutilisables
│   │   └── styles/         # CSS
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## 🚦 Lancement complet

1. **Démarrer LM Studio** → activer le serveur local sur le port 1234
2. **Lancer Flask** → `python app.py` (port 8000)
3. **Lancer React** → `npm run dev` (port 5173)

---

## 📡 API Endpoints

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Créer un compte |
| POST | `/api/auth/login` | Se connecter |
| POST | `/api/auth/logout` | Se déconnecter |
| GET | `/api/auth/me` | Utilisateur connecté |
| GET | `/api/conversations` | Liste des conversations |
| POST | `/api/conversations` | Nouvelle conversation |
| GET | `/api/conversations/:id` | Détail conversation |
| DELETE | `/api/conversations/:id` | Supprimer conversation |
| POST | `/api/chat/message` | Envoyer un message |

---

## 👤 Auteur

**Michel Payet** — [@michel97400-AI](https://github.com/michel97400-AI)

Projet développé en autodidacte dans le cadre d'une reconversion vers les métiers de l'IA.

---

## 📄 Licence

MIT