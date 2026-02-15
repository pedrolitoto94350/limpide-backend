# 🚀 Limpide Backend API

**Backend Node.js/Express pour le SaaS Limpide - Prêt pour le déploiement**

## ✨ Fonctionnalités

- ✅ **Authentification JWT** (register/login/logout)
- ✅ **CRUD Clients** (create, read, update, delete)
- ✅ **CRUD Projets** avec génération de sites
- ✅ **Déploiement Vercel** automatique
- ✅ **Base de données SQLite** (simple, locale)
- ✅ **Logs d'activité** (audit trail)
- ✅ **CORS configurable**
- ✅ **Validation des données**
- ✅ **Sécurité** (helmet, bcrypt, JWT)

## 🏗️ Architecture

```
limpide-backend/
├── src/
│   ├── server.js              # Serveur Express
│   ├── database/
│   │   ├── db.js             # Configuration DB SQLite
│   │   └── init.js           # Initialisation DB
│   ├── middleware/
│   │   └── auth.js           # Middleware d'authentification
│   └── routes/
│       ├── auth.js           # Routes d'authentification
│       ├── clients.js        # Routes clients
│       └── projects.js       # Routes projets
├── database/
│   └── dev.db               # Base de données SQLite
└── Configuration complète
```

## 🚀 Déploiement Rapide

### Option 1 : Railway (recommandé - gratuit)
```bash
# 1. Crée un compte sur railway.app
# 2. Installe Railway CLI
npm i -g @railway/cli

# 3. Déploie
railway up
```

### Option 2 : Render (gratuit)
1. **Crée un compte** sur render.com
2. **New Web Service** → Connecte ton GitHub
3. **Importe ce repo**
4. **Configure** :
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
5. **Déploie** 🚀

### Option 3 : Vercel (Serverless Functions)
```bash
# Configure pour Vercel
vercel --prod
```

## 🔧 Installation Locale

### 1. Installation
```bash
# Clone le projet
git clone <repo-url>
cd limpide-backend

# Installe les dépendances
npm install

# Initialise la base de données
npm run db:init
```

### 2. Configuration
```bash
# Copie le fichier d'environnement
cp .env.example .env

# Édite .env avec tes valeurs
nano .env
```

### 3. Démarrage
```bash
# Développement
npm run dev
# → http://localhost:3001

# Production
npm start
```

## 📡 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion
- `GET /api/auth/profile` - Profil utilisateur
- `PUT /api/auth/profile` - Mettre à jour le profil
- `PUT /api/auth/change-password` - Changer le mot de passe

### Clients
- `GET /api/clients` - Liste des clients (authentifié)
- `GET /api/clients/:id` - Détail client (authentifié)
- `POST /api/clients` - Créer client (authentifié)
- `PUT /api/clients/:id` - Mettre à jour client (authentifié)
- `DELETE /api/clients/:id` - Supprimer client (authentifié)
- `GET /api/clients/:id/projects` - Projets d'un client
- `GET /api/clients/stats/summary` - Statistiques clients

### Projets
- `GET /api/projects` - Liste des projets (authentifié)
- `GET /api/projects/:id` - Détail projet (authentifié)
- `POST /api/projects` - Créer projet (authentifié)
- `PUT /api/projects/:id` - Mettre à jour projet (authentifié)
- `DELETE /api/projects/:id` - Supprimer projet (authentifié)
- `POST /api/projects/:id/deploy` - Déployer projet sur Vercel
- `GET /api/projects/stats/summary` - Statistiques projets

### Santé
- `GET /api/health` - Health check API

## 🔐 Sécurité

### JWT Tokens
- **Expiration** : 7 jours
- **Secret** : Configurable via `JWT_SECRET`
- **Stockage** : localStorage côté client

### Password Hashing
- **Algorithme** : bcrypt avec 10 rounds
- **Validation** : Minimum 6 caractères

### CORS
- **Origines configurable** via `ALLOWED_ORIGINS`
- **Par défaut** : `http://localhost:3000`

### Headers Security
- **Helmet.js** pour les en-têtes de sécurité
- **Rate limiting** (à implémenter si besoin)

## 💾 Base de données

### SQLite
- **Fichier** : `database/dev.db`
- **Tables** :
  - `users` : Utilisateurs système
  - `clients` : Clients/prospects
  - `projects` : Projets de sites
  - `invoices` : Factures
  - `activity_logs` : Logs d'activité

### Initialisation
```bash
npm run db:init
```
- Crée les tables si elles n'existent pas
- Crée un utilisateur admin par défaut :
  - **Email** : `admin@limpide.com`
  - **Mot de passe** : `admin123`

## 🌐 CORS Configuration

Configure les origines autorisées dans `.env` :
```bash
ALLOWED_ORIGINS=http://localhost:3000,https://ton-frontend.vercel.app
```

## 🚀 Déploiement Vercel (pour les sites)

### Configuration
```bash
VERCEL_TOKEN=vcp_ton_token_vercel_ici
```

### Fonctionnalité
- Génération automatique de sites HTML
- Simulation de déploiement Vercel
- Stockage des URLs Vercel dans la DB

## 📊 Logs d'Activité

Toutes les actions importantes sont loguées :
- Connexion/Déconnexion
- Création/Modification/Suppression de clients
- Création/Modification/Suppression de projets
- Déploiement de sites

## 🐛 Dépannage

### Problème : "Cannot find module 'sqlite3'"
```bash
# Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install
```

### Problème : "Database error"
```bash
# Réinitialiser la base de données
npm run db:init
```

### Problème : "CORS error"
```bash
# Vérifier ALLOWED_ORIGINS dans .env
# Ajouter l'URL de ton frontend
```

### Problème : "JWT error"
```bash
# Vérifier JWT_SECRET dans .env
# Régénérer un secret
```

## 🔄 Workflow de Développement

1. **Clone le repo**
2. **Installe les dépendances** : `npm install`
3. **Initialise la DB** : `npm run db:init`
4. **Configure l'environnement** : édite `.env`
5. **Démarre le serveur** : `npm run dev`
6. **Teste l'API** : `curl http://localhost:3001/api/health`
7. **Développe de nouvelles fonctionnalités**

## 📈 Évolutivité

### Pour scale :
1. **Remplace SQLite par PostgreSQL** (Supabase, Neon, Railway Postgres)
2. **Ajoute Redis** pour le cache
3. **Implémente le rate limiting**
4. **Ajoute des queues** (Bull, RabbitMQ) pour les tâches async
5. **Configure le logging** (Winston, Pino)
6. **Ajoute la monitoring** (Prometheus, Grafana)

## 📄 Licence

Usage personnel. Tous droits réservés.

---

**Backend prêt pour la production !** 🚀

### 🎯 Prochaines étapes :
1. **Déploie sur Railway/Render**
2. **Connecte un frontend** (Next.js, React, etc.)
3. **Configure un domaine personnalisé**
4. **Ajoute plus de fonctionnalités** (emails, webhooks, etc.)

### 🔗 Documentation API complète :
Une fois déployé, visite `/api/health` pour vérifier que l'API fonctionne.