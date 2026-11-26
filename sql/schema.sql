-- ========================================================
-- Script de création de la base de données (DDL) — Corrigé
-- Projet : livresgourmands.net
-- Étapes : 02 & 03 - API REST + Intégration Front-end
-- ========================================================

CREATE DATABASE IF NOT EXISTS livresgourmands_db;
USE livresgourmands_db;

-- 1. Table users (Clients, Editeurs, Gestionnaires, Administrateurs)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telephone VARCHAR(20),
    adresse TEXT,
    role ENUM('client', 'editeur', 'gestionnaire', 'administrateur') DEFAULT 'client',
    actif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Table categories (Categories - Ouvrages : 1 à N)
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- 3. Table ouvrages (Livres culinaires avec image_url)
CREATE TABLE IF NOT EXISTS ouvrages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    auteur VARCHAR(255) NOT NULL,
    isbn VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    prix DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url VARCHAR(500) DEFAULT NULL,
    categorie_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categorie_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- 4. Table panier (Users - Panier : 1 à N)
CREATE TABLE IF NOT EXISTS panier (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    actif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Table panier_items (Panier - Panier_items : 1 à N ; Ouvrages - Panier_items : 1 à N)
CREATE TABLE IF NOT EXISTS panier_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    panier_id INT NOT NULL,
    ouvrage_id INT NOT NULL,
    quantite INT NOT NULL DEFAULT 1,
    prix_unitaire DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (panier_id) REFERENCES panier(id) ON DELETE CASCADE,
    FOREIGN KEY (ouvrage_id) REFERENCES ouvrages(id) ON DELETE CASCADE
);

-- 6. Table commandes (Users - Commandes : 1 à N)
CREATE TABLE IF NOT EXISTS commandes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2) NOT NULL,
    statut ENUM('en_cours', 'payee', 'annulee', 'expediee') DEFAULT 'en_cours',
    adresse_livraison TEXT NOT NULL,
    mode_livraison VARCHAR(100),
    mode_paiement VARCHAR(100) NOT NULL,
    payment_provider_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE RESTRICT
);

-- 7. Table commande_items (Commandes - Commande_items : 1 à N ; Ouvrages - Commande_items : 1 à N)
CREATE TABLE IF NOT EXISTS commande_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    commande_id INT NOT NULL,
    ouvrage_id INT NOT NULL,
    quantite INT NOT NULL,
    prix_unitaire DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (commande_id) REFERENCES commandes(id) ON DELETE CASCADE,
    FOREIGN KEY (ouvrage_id) REFERENCES ouvrages(id) ON DELETE RESTRICT
);

-- 8. Table payments (Commandes - Payments : 1 à N) — Ajoutée suite à la correction Étape 02
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    commande_id INT NOT NULL,
    montant DECIMAL(10,2) NOT NULL,
    methode VARCHAR(100) NOT NULL,
    statut ENUM('en_attente', 'reussi', 'echoue', 'rembourse') DEFAULT 'en_attente',
    reference_transaction VARCHAR(255) UNIQUE,
    date_paiement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (commande_id) REFERENCES commandes(id) ON DELETE CASCADE
);

-- 9. Table listes_cadeaux (Users - Listes_cadeaux : 1 à N)
CREATE TABLE IF NOT EXISTS listes_cadeaux (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    proprietaire_id INT NOT NULL,
    code_partage VARCHAR(100) UNIQUE NOT NULL,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proprietaire_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 10. Table liste_items (Listes_cadeaux - Liste_items : 1 à N ; Ouvrages - Liste_items : 1 à N)
CREATE TABLE IF NOT EXISTS liste_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    liste_id INT NOT NULL,
    ouvrage_id INT NOT NULL,
    quantite_souhaitee INT NOT NULL DEFAULT 1,
    FOREIGN KEY (liste_id) REFERENCES listes_cadeaux(id) ON DELETE CASCADE,
    FOREIGN KEY (ouvrage_id) REFERENCES ouvrages(id) ON DELETE CASCADE
);

-- 11. Table avis (Users - Avis : 1 à N ; Ouvrages - Avis : 1 à N)
CREATE TABLE IF NOT EXISTS avis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    ouvrage_id INT NOT NULL,
    note INT NOT NULL CHECK (note BETWEEN 1 AND 5),
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ouvrage_id) REFERENCES ouvrages(id) ON DELETE CASCADE,
    UNIQUE (client_id, ouvrage_id)
);

-- 12. Table commentaires (Users - Commentaires : 1 à N ; Ouvrages - Commentaires : 1 à N)
CREATE TABLE IF NOT EXISTS commentaires (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    ouvrage_id INT NOT NULL,
    contenu TEXT NOT NULL,
    valide BOOLEAN DEFAULT FALSE,
    date_soumission DATETIME DEFAULT CURRENT_TIMESTAMP,
    date_validation DATETIME NULL,
    valide_par INT NULL,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ouvrage_id) REFERENCES ouvrages(id) ON DELETE CASCADE,
    FOREIGN KEY (valide_par) REFERENCES users(id) ON DELETE SET NULL
);
