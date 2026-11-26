# LivresGourmands.net — Application E-Commerce Full-Stack

> **Cours** : Programmation Web avancée `[420-WA6-AG]` — Institut Grasset  
> **Enseignante** : Kahina Tamazouzt  
> **Session** : Automne 2026  
> **Binôme** : Ayman Samlali (2537021) & El-Mehdi Mouftakhir (2537030)

---

## Présentation du projet

**LivresGourmands.net** est une plateforme e-commerce dédiée à la vente de livres culinaires (pâtisserie, boulangerie, cuisine du monde, cuisine végétarienne, etc.).

- **Étape 02 (Back-end)** : API REST Node.js / Express / MySQL avec authentification JWT, hachage bcrypt, contrôle des rôles (RBAC), transactions SQL et gestion des stocks.
- **Étape 03 (Conception visuelle & Intégration Front-end / Back-end)** : Application React + Bootstrap 5 connectée à l'API via Axios, panier dynamique (Context API + `localStorage`), Dashboard Administrateur protégé (CRUD ouvrages, suivi commandes, gestion utilisateurs), et dossier de conception UX/UI.

---

## Architecture du dépôt

```text
pwa-livresgourmands/
├── backend/                 # API REST Node.js / Express / MySQL
│   ├── config/              # Connexion MySQL (db.js)
│   ├── image/               # Images locales des ouvrages servies sur /image
│   ├── middlewares/         # Authentification JWT & vérification des rôles (RBAC)
│   ├── routes/              # auth, users, categories, ouvrages, panier, commandes, commentaires, listes
│   ├── server.js            # Point d'entrée de l'API Express (port 3000)
│   ├── package.json
│   └── .env.example         # Exemple de configuration environnement
├── frontend/                # Application React + Bootstrap 5 (Vite)
│   ├── index.html
│   └── src/
│       ├── api/             # Instance Axios + intercepteur JWT (axios.jsx)
│       ├── assets/          # Charte graphique CSS responsive (stl.css)
│       ├── components/      # NavBar.jsx, Footer.jsx, ProtectedRoute.jsx
│       ├── context/         # AuthContext.jsx, CartContext.jsx (Context API + localStorage)
│       ├── pages/           # Home.jsx, ProductDetail.jsx, Cart.jsx, AdminDashboard.jsx, Login.jsx, Register.jsx, GiftList.jsx
│       └── routes/          # AppRouter.jsx (React Router DOM)
├── sql/                     # Base de données
│   └── schema.sql           # DDL complet (12 tables dont payments + image_url)
├── docs/                    # Documentation & Conception UX/UI
│   ├── dictionnaire_donnees.md
│   ├── Dossier_Conception_LivresGourmands.pdf
│   └── liens_livrables.txt
├── .gitignore
└── README.md
```

---

## Installation et lancement

### 1. Base de données MySQL (XAMPP)
1. Démarrez **MySQL** dans XAMPP (port `3307` ou `3306` selon votre configuration).
2. Importez `sql/schema.sql` dans phpMyAdmin pour créer la base `livresgourmands_db` et ses tables.
3. Dans `backend/`, copiez `.env.example` en `.env` et adaptez vos identifiants MySQL (`DB_PORT`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`).

### 2. Lancer le Back-end (API Node.js / Express)
```bash
cd backend
npm install
npm run dev        # Démarre l'API sur http://localhost:3000
```

### 3. Lancer le Front-end (React + Vite)
```bash
cd frontend
npm install
npm run dev        # Démarre l'application sur http://localhost:5173
```

---

## Comptes de démonstration (après `npm run seed`)

| Rôle | Email | Mot de passe |
|---|---|---|
| **Administrateur** | `admin@livresgourmands.net` | `Admin123!` |
| **Client** | `client@livresgourmands.net` | `Client123!` |

---

## Principaux endpoints API utilisés par le Front-end

| Méthode | Endpoint | Description | Accès |
|---|---|---|---|
| `POST` | `/api/auth/login` | Connexion et génération du token JWT | Public |
| `POST` | `/api/users` | Inscription d'un nouvel utilisateur | Public |
| `GET` | `/api/ouvrages` | Catalogue des ouvrages (`?all=true` inclut stock = 0) | Public |
| `GET` | `/api/ouvrages/:id` | Fiche détaillée d'un ouvrage (avis + commentaires validés) | Public |
| `POST` / `PUT` / `DELETE` | `/api/ouvrages` | CRUD complet des ouvrages (Dashboard Admin) | Admin |
| `GET` | `/api/categories` | Liste des catégories culinaires | Public |
| `POST` / `GET` | `/api/commandes` | Création de commande (transaction SQL) & consultation | Authentifié / Admin |
| `PUT` | `/api/commandes/:id/statut` | Mise à jour du statut d'une commande | Admin |
| `POST` / `GET` | `/api/listes` & `/api/listes/:code` | Création et consultation d'une liste de cadeaux | Authentifié / Public |
