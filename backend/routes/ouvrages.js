// Routes de gestion du catalogue des ouvrages (livres culinaires), avis et commentaires
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verifierToken, verifierRole } = require("../middlewares/authMiddleware");

// GET /api/ouvrages : Récupérer le catalogue des ouvrages avec catégorie et note moyenne
// Par défaut, ne retourne que les ouvrages en stock (stock > 0).
// Passer ?all=true pour inclure aussi les ouvrages épuisés (utile pour le Dashboard Admin ou l'affichage rupture de stock).
router.get("/", (req, res) => {
    const includeAll = req.query.all === "true";
    const whereClause = includeAll ? "" : "WHERE o.stock > 0";

    const query = `
        SELECT
            o.*,
            c.nom AS categorie_nom,
            COALESCE(ROUND(AVG(a.note), 1), 0) AS note_moyenne,
            COUNT(DISTINCT a.id) AS nb_avis
        FROM ouvrages o
        LEFT JOIN categories c ON o.categorie_id = c.id
        LEFT JOIN avis a ON o.id = a.ouvrage_id
        ${whereClause}
        GROUP BY o.id
        ORDER BY o.created_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error("Erreur récupération ouvrages :", err);
            return res.status(500).json({ erreur: "Erreur serveur lors du chargement des ouvrages." });
        }
        res.status(200).json(results);
    });
});

// GET /api/ouvrages/:id : Récupérer le détail complet d'un ouvrage (infos, avis et commentaires validés)
router.get("/:id", async (req, res) => {
    const ouvrageId = req.params.id;
    const promiseDb = db.promise();

    try {
        // 1. Récupérer les informations de l'ouvrage + catégorie + moyenne des notes
        const [ouvrages] = await promiseDb.query(`
            SELECT
                o.*,
                c.nom AS categorie_nom,
                COALESCE(ROUND(AVG(a.note), 1), 0) AS note_moyenne,
                COUNT(DISTINCT a.id) AS nb_avis
            FROM ouvrages o
            LEFT JOIN categories c ON o.categorie_id = c.id
            LEFT JOIN avis a ON o.id = a.ouvrage_id
            WHERE o.id = ?
            GROUP BY o.id
        `, [ouvrageId]);

        if (ouvrages.length === 0) {
            return res.status(404).json({ erreur: "Ouvrage introuvable." });
        }

        // 2. Récupérer les avis (notes) associés à l'ouvrage
        const [avis] = await promiseDb.query(`
            SELECT a.id, a.note, a.date, u.nom, u.prenom
            FROM avis a
            JOIN users u ON a.client_id = u.id
            WHERE a.ouvrage_id = ?
            ORDER BY a.date DESC
        `, [ouvrageId]);

        // 3. Récupérer uniquement les commentaires validés par un éditeur
        const [commentaires] = await promiseDb.query(`
            SELECT c.id, c.contenu, c.date_soumission, u.nom, u.prenom
            FROM commentaires c
            JOIN users u ON c.client_id = u.id
            WHERE c.ouvrage_id = ? AND c.valide = true
            ORDER BY c.date_soumission DESC
        `, [ouvrageId]);

        res.status(200).json({
            ...ouvrages[0],
            avis,
            commentaires
        });
    } catch (error) {
        console.error("Erreur récupération détail ouvrage :", error);
        res.status(500).json({ erreur: "Erreur serveur lors du chargement de l'ouvrage." });
    }
});

// POST /api/ouvrages : Ajouter un nouvel ouvrage (Réservé aux administrateurs / gestionnaires)
router.post("/", verifierToken, verifierRole(["administrateur", "gestionnaire"]), (req, res) => {
    const { titre, auteur, isbn, description, prix, stock, categorie_id, image_url } = req.body;

    // Validation des champs obligatoires
    if (!titre || !auteur || !isbn || prix === undefined || !categorie_id) {
        return res.status(400).json({
            erreur: "Veuillez fournir titre, auteur, isbn, prix et categorie_id."
        });
    }

    const query = `
        INSERT INTO ouvrages (titre, auteur, isbn, description, prix, stock, categorie_id, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        titre,
        auteur,
        isbn,
        description || "",
        prix,
        stock !== undefined ? stock : 0,
        categorie_id,
        image_url || null
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            console.error("Erreur ajout livre :", err);
            if (err.code === "ER_DUP_ENTRY") {
                return res.status(400).json({ erreur: "Un livre avec cet ISBN existe déjà." });
            }
            return res.status(500).json({ erreur: "Erreur serveur lors de l'ajout du livre." });
        }
        res.status(201).json({
            message: "Livre ajouté avec succès !",
            id: result.insertId
        });
    });
});

// PUT /api/ouvrages/:id : Modifier un ouvrage existant (Dashboard Admin)
router.put("/:id", verifierToken, verifierRole(["administrateur", "gestionnaire"]), (req, res) => {
    const ouvrageId = req.params.id;
    const { titre, auteur, isbn, description, prix, stock, categorie_id, image_url } = req.body;

    if (!titre || !auteur || !isbn || prix === undefined || !categorie_id) {
        return res.status(400).json({
            erreur: "Veuillez fournir titre, auteur, isbn, prix et categorie_id."
        });
    }

    const query = `
        UPDATE ouvrages
        SET titre = ?, auteur = ?, isbn = ?, description = ?, prix = ?, stock = ?, categorie_id = ?, image_url = ?
        WHERE id = ?
    `;

    const values = [
        titre,
        auteur,
        isbn,
        description || "",
        prix,
        stock !== undefined ? stock : 0,
        categorie_id,
        image_url || null,
        ouvrageId
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            console.error("Erreur modification livre :", err);
            if (err.code === "ER_DUP_ENTRY") {
                return res.status(400).json({ erreur: "Un autre livre utilise déjà cet ISBN." });
            }
            return res.status(500).json({ erreur: "Erreur serveur lors de la modification." });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ erreur: "Ouvrage introuvable." });
        }
        res.status(200).json({ message: "Ouvrage modifié avec succès !" });
    });
});

// DELETE /api/ouvrages/:id : Supprimer un ouvrage (Dashboard Admin)
router.delete("/:id", verifierToken, verifierRole(["administrateur", "gestionnaire"]), (req, res) => {
    const ouvrageId = req.params.id;

    db.query("DELETE FROM ouvrages WHERE id = ?", [ouvrageId], (err, result) => {
        if (err) {
            console.error("Erreur suppression livre :", err);
            // Si l'ouvrage est lié à une commande existante (clé étrangère ON DELETE RESTRICT)
            if (err.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(400).json({
                    erreur: "Impossible de supprimer cet ouvrage car il figure dans des commandes existantes. Mettez son stock à 0 à la place."
                });
            }
            return res.status(500).json({ erreur: "Erreur serveur lors de la suppression." });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ erreur: "Ouvrage introuvable." });
        }
        res.status(200).json({ message: "Ouvrage supprimé avec succès !" });
    });
});

// POST /api/ouvrages/:id/avis : Ajouter un avis (Note sur 5)
router.post("/:id/avis", verifierToken, async (req, res) => {
    const ouvrageId = req.params.id;
    const clientId = req.user.id;
    const { note } = req.body;

    if (!note || note < 1 || note > 5) {
        return res.status(400).json({ erreur: "La note doit être comprise entre 1 et 5." });
    }

    const promiseDb = db.promise();
    try {
        // RÈGLE MÉTIER : Vérifier que le client a bien ACHETÉ ce livre avant de le noter
        const [achats] = await promiseDb.query(`
            SELECT c.id FROM commandes c
            JOIN commande_items ci ON c.id = ci.commande_id
            WHERE c.client_id = ? AND ci.ouvrage_id = ?
        `, [clientId, ouvrageId]);

        if (achats.length === 0) {
            return res.status(403).json({
                erreur: "Vous devez acheter ce livre pour pouvoir laisser un avis."
            });
        }

        // Insertion de l'avis
        await promiseDb.query(
            "INSERT INTO avis (client_id, ouvrage_id, note) VALUES (?, ?, ?)",
            [clientId, ouvrageId, note]
        );
        res.status(201).json({ message: "Merci pour votre avis !" });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).json({ erreur: "Vous avez déjà noté ce livre." });
        }
        res.status(500).json({ erreur: "Erreur serveur" });
    }
});

// POST /api/ouvrages/:id/commentaires : Soumettre un commentaire (modération par éditeur)
router.post("/:id/commentaires", verifierToken, (req, res) => {
    const ouvrageId = req.params.id;
    const clientId = req.user.id;
    const { contenu } = req.body;

    if (!contenu || !contenu.trim()) {
        return res.status(400).json({ erreur: "Le contenu du commentaire est obligatoire." });
    }

    // RÈGLE MÉTIER : 'valide' est à FALSE par défaut (en attente de validation par un éditeur)
    db.query(
        "INSERT INTO commentaires (client_id, ouvrage_id, contenu, valide) VALUES (?, ?, ?, false)",
        [clientId, ouvrageId, contenu.trim()],
        (err) => {
            if (err) return res.status(500).json({ erreur: "Erreur serveur" });
            res.status(201).json({
                message: "Commentaire soumis. En attente de validation par un éditeur."
            });
        }
    );
});

module.exports = router;
