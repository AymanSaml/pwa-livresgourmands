// Routes de gestion des listes de cadeaux (création, ajout d'ouvrages, consultation par code ami)
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const crypto = require("crypto");
const { verifierToken } = require("../middlewares/authMiddleware");

// GET /api/listes/mes-listes : Voir les listes de cadeaux du client connecté
router.get("/mes-listes", verifierToken, (req, res) => {
    const clientId = req.user.id;
    db.query(
        "SELECT * FROM listes_cadeaux WHERE proprietaire_id = ? ORDER BY date_creation DESC",
        [clientId],
        (err, results) => {
            if (err) return res.status(500).json({ erreur: "Erreur serveur." });
            res.status(200).json(results);
        }
    );
});

// POST /api/listes : Créer une liste de cadeaux (et y copier optionnellement des articles)
router.post("/", verifierToken, async (req, res) => {
    const clientId = req.user.id;
    const { nom, items } = req.body;

    if (!nom || !nom.trim()) {
        return res.status(400).json({ erreur: "Le nom de la liste est obligatoire." });
    }

    const codePartage = crypto.randomBytes(4).toString("hex").toUpperCase();
    const promiseDb = db.promise();

    try {
        const [result] = await promiseDb.query(
            "INSERT INTO listes_cadeaux (nom, proprietaire_id, code_partage) VALUES (?, ?, ?)",
            [nom.trim(), clientId, codePartage]
        );
        const listeId = result.insertId;

        // Si des articles sont fournis (ex: depuis le panier), on les ajoute dans liste_items
        if (Array.isArray(items) && items.length > 0) {
            for (const item of items) {
                await promiseDb.query(
                    "INSERT INTO liste_items (liste_id, ouvrage_id, quantite_souhaitee) VALUES (?, ?, ?)",
                    [listeId, item.ouvrage_id || item.id, item.quantite || item.quantity || 1]
                );
            }
        }

        res.status(201).json({
            message: "Liste de cadeaux créée avec succès !",
            id: listeId,
            code_partage: codePartage
        });
    } catch (error) {
        console.error("Erreur création liste :", error);
        res.status(500).json({ erreur: "Erreur serveur lors de la création de la liste." });
    }
});

// GET /api/listes/:code : Un ami consulte une liste de cadeaux via son code personnel
router.get("/:code", async (req, res) => {
    const code = req.params.code.trim();
    const promiseDb = db.promise();

    try {
        const [listResult] = await promiseDb.query(`
            SELECT l.id, l.nom AS nom_liste, l.code_partage, u.nom AS nom_createur, u.prenom AS prenom_createur, l.date_creation
            FROM listes_cadeaux l
            JOIN users u ON l.proprietaire_id = u.id
            WHERE l.code_partage = ?
        `, [code]);

        if (listResult.length === 0) {
            return res.status(404).json({ erreur: "Code de liste de cadeaux invalide ou introuvable." });
        }

        const liste = listResult[0];

        // Récupérer les ouvrages contenus dans cette liste
        const [items] = await promiseDb.query(`
            SELECT li.id, li.quantite_souhaitee, o.id AS ouvrage_id, o.titre, o.auteur, o.prix, o.stock, o.image_url
            FROM liste_items li
            JOIN ouvrages o ON li.ouvrage_id = o.id
            WHERE li.liste_id = ?
        `, [liste.id]);

        res.status(200).json({ ...liste, items });
    } catch (error) {
        console.error("Erreur consultation liste :", error);
        res.status(500).json({ erreur: "Erreur serveur." });
    }
});

module.exports = router;
