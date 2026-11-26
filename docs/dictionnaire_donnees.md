# Dictionnaire de données — livresgourmands.net

> Complément ajouté suite à la rétroaction de l'Étape 02 (Cours 420-WA6-AG — Institut Grasset).

## Récapitulatif des cardinalités (Modèle Entité-Association)

| Relation | Cardinalité | Description |
|---|---|---|
| `users` — `commandes` | 1 à N | Un utilisateur peut passer plusieurs commandes |
| `users` — `panier` | 1 à N | Un utilisateur peut avoir plusieurs paniers (historique + actif) |
| `panier` — `panier_items` | 1 à N | Un panier contient plusieurs lignes d'articles |
| `ouvrages` — `panier_items` | 1 à N | Un ouvrage peut apparaître dans plusieurs lignes de panier |
| `commandes` — `commande_items` | 1 à N | Une commande contient plusieurs articles commandés |
| `ouvrages` — `commande_items` | 1 à N | Un ouvrage peut figurer dans plusieurs lignes de commande |
| `categories` — `ouvrages` | 1 à N | Une catégorie regroupe plusieurs ouvrages |
| `users` — `avis` | 1 à N | Un client peut déposer plusieurs avis |
| `ouvrages` — `avis` | 1 à N | Un ouvrage peut recevoir plusieurs avis |
| `users` — `commentaires` | 1 à N | Un client peut soumettre plusieurs commentaires |
| `ouvrages` — `commentaires` | 1 à N | Un ouvrage peut recevoir plusieurs commentaires |
| `users` — `listes_cadeaux` | 1 à N | Un client peut créer plusieurs listes de cadeaux |
| `listes_cadeaux` — `liste_items` | 1 à N | Une liste contient plusieurs ouvrages souhaités |
| `ouvrages` — `liste_items` | 1 à N | Un ouvrage peut être ajouté dans plusieurs listes |
| `commandes` — `payments` | 1 à N | Une commande peut avoir plusieurs tentatives/transactions de paiement |

---

## Dictionnaire détaillé des tables

### 1. Table `users`
| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `INT` | PK, AUTO_INCREMENT | Identifiant unique de l'utilisateur |
| `nom` | `VARCHAR(100)` | NOT NULL | Nom de famille |
| `prenom` | `VARCHAR(100)` | NULL | Prénom |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Adresse courriel servant d'identifiant |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Mot de passe haché avec bcrypt |
| `telephone` | `VARCHAR(20)` | NULL | Numéro de téléphone |
| `adresse` | `TEXT` | NULL | Adresse postale |
| `role` | `ENUM` | DEFAULT `'client'` | Rôle (`client`, `editeur`, `gestionnaire`, `administrateur`) |
| `actif` | `BOOLEAN` | DEFAULT `TRUE` | Statut d'activation du compte |
| `created_at` | `TIMESTAMP` | DEFAULT CURRENT_TIMESTAMP | Date de création |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP | Date de dernière modification |

### 2. Table `categories`
| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `INT` | PK, AUTO_INCREMENT | Identifiant unique de la catégorie |
| `nom` | `VARCHAR(100)` | UNIQUE, NOT NULL | Libellé de la catégorie culinaire |
| `description` | `TEXT` | NULL | Description de la catégorie |

### 3. Table `ouvrages`
| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `INT` | PK, AUTO_INCREMENT | Identifiant unique de l'ouvrage |
| `titre` | `VARCHAR(255)` | NOT NULL | Titre du livre culinaire |
| `auteur` | `VARCHAR(255)` | NOT NULL | Nom de l'auteur ou du chef |
| `isbn` | `VARCHAR(20)` | UNIQUE, NOT NULL | Code ISBN unique |
| `description` | `TEXT` | NULL | Résumé détaillé du livre |
| `prix` | `DECIMAL(10,2)` | NOT NULL | Prix unitaire en euros (€) |
| `stock` | `INT` | NOT NULL, DEFAULT 0, CHECK (>= 0) | Quantité disponible en inventaire |
| `image_url` | `VARCHAR(500)` | NULL | URL ou chemin de la couverture |
| `categorie_id` | `INT` | FK → `categories(id)`, NOT NULL | Catégorie associée |
| `created_at` | `TIMESTAMP` | DEFAULT CURRENT_TIMESTAMP | Date d'ajout |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP | Date de mise à jour |

### 4. Table `panier` & 5. Table `panier_items`
| Table | Champ | Type | Contraintes | Description |
|---|---|---|---|---|
| `panier` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant du panier |
| `panier` | `client_id` | `INT` | FK → `users(id)`, NOT NULL | Propriétaire du panier |
| `panier` | `actif` | `BOOLEAN` | DEFAULT `TRUE` | Indique si le panier est en cours |
| `panier_items` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de la ligne |
| `panier_items` | `panier_id` | `INT` | FK → `panier(id)`, NOT NULL | Panier parent |
| `panier_items` | `ouvrage_id` | `INT` | FK → `ouvrages(id)`, NOT NULL | Livre ajouté |
| `panier_items` | `quantite` | `INT` | NOT NULL, DEFAULT 1 | Quantité choisie |
| `panier_items` | `prix_unitaire` | `DECIMAL(10,2)` | NOT NULL | Prix unitaire au moment de l'ajout |

### 6. Table `commandes`, 7. `commande_items` & 8. `payments`
| Table | Champ | Type | Contraintes | Description |
|---|---|---|---|---|
| `commandes` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de la commande |
| `commandes` | `client_id` | `INT` | FK → `users(id)`, NOT NULL | Client ayant commandé |
| `commandes` | `date` | `DATETIME` | DEFAULT CURRENT_TIMESTAMP | Date de la commande |
| `commandes` | `total` | `DECIMAL(10,2)` | NOT NULL | Montant total TTC |
| `commandes` | `statut` | `ENUM` | DEFAULT `'en_cours'` | `en_cours`, `payee`, `annulee`, `expediee` |
| `commandes` | `adresse_livraison` | `TEXT` | NOT NULL | Adresse d'expédition |
| `commandes` | `mode_livraison` | `VARCHAR(100)` | NULL | Lent, Rapide, 24h chrono |
| `commandes` | `mode_paiement` | `VARCHAR(100)` | NOT NULL | Carte bancaire, PayPal, etc. |
| `commande_items` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de la ligne |
| `commande_items` | `commande_id` | `INT` | FK → `commandes(id)`, NOT NULL | Commande associée |
| `commande_items` | `ouvrage_id` | `INT` | FK → `ouvrages(id)`, NOT NULL | Ouvrage acheté |
| `commande_items` | `quantite` | `INT` | NOT NULL | Quantité achetée |
| `commande_items` | `prix_unitaire` | `DECIMAL(10,2)` | NOT NULL | Prix unitaire facturé |
| `payments` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant du paiement |
| `payments` | `commande_id` | `INT` | FK → `commandes(id)`, NOT NULL | Commande réglée |
| `payments` | `montant` | `DECIMAL(10,2)` | NOT NULL | Montant payé |
| `payments` | `methode` | `VARCHAR(100)` | NOT NULL | Moyen de paiement |
| `payments` | `statut` | `ENUM` | DEFAULT `'en_attente'` | `en_attente`, `reussi`, `echoue`, `rembourse` |
| `payments` | `reference_transaction` | `VARCHAR(255)` | UNIQUE | Référence externe |

### 9. Table `listes_cadeaux` & 10. `liste_items`
| Table | Champ | Type | Contraintes | Description |
|---|---|---|---|---|
| `listes_cadeaux` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de la liste |
| `listes_cadeaux` | `nom` | `VARCHAR(255)` | NOT NULL | Titre de la liste |
| `listes_cadeaux` | `proprietaire_id` | `INT` | FK → `users(id)`, NOT NULL | Créateur de la liste |
| `listes_cadeaux` | `code_partage` | `VARCHAR(100)` | UNIQUE, NOT NULL | Code personnel partagé aux amis |
| `liste_items` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de l'item |
| `liste_items` | `liste_id` | `INT` | FK → `listes_cadeaux(id)`, NOT NULL | Liste parente |
| `liste_items` | `ouvrage_id` | `INT` | FK → `ouvrages(id)`, NOT NULL | Ouvrage souhaité |
| `liste_items` | `quantite_souhaitee` | `INT` | NOT NULL, DEFAULT 1 | Quantité souhaitée |

### 11. Table `avis` & 12. `commentaires`
| Table | Champ | Type | Contraintes | Description |
|---|---|---|---|---|
| `avis` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant de l'avis |
| `avis` | `client_id` | `INT` | FK → `users(id)`, NOT NULL | Auteur de la note |
| `avis` | `ouvrage_id` | `INT` | FK → `ouvrages(id)`, NOT NULL | Ouvrage noté (UNIQUE avec `client_id`) |
| `avis` | `note` | `INT` | CHECK (1..5), NOT NULL | Note sur 5 |
| `commentaires` | `id` | `INT` | PK, AUTO_INCREMENT | Identifiant du commentaire |
| `commentaires` | `client_id` | `INT` | FK → `users(id)`, NOT NULL | Auteur du commentaire |
| `commentaires` | `ouvrage_id` | `INT` | FK → `ouvrages(id)`, NOT NULL | Ouvrage commenté |
| `commentaires` | `contenu` | `TEXT` | NOT NULL | Texte du commentaire |
| `commentaires` | `valide` | `BOOLEAN` | DEFAULT `FALSE` | Validation par un éditeur |
| `commentaires` | `valide_par` | `INT` | FK → `users(id)`, NULL | Éditeur ayant validé |
