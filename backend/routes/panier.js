// Routes de gestion du panier utilisateur connecté (synchronisation avec l'API)
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verifierToken } = require("../middlewares/authMiddleware");

// GET /api/panier : Voir son panier actif
router.get("/", verifierToken, (req, res) => {
    const clientId = req.user.id;

    db.query("SELECT * FROM panier WHERE client_id = ? AND actif = true", [clientId], (err, panierResult) => {
        if (err) return res.status(500).json({ erreur: "Erreur serveur" });

        if (panierResult.length === 0) {
            return res.status(200).json({ message: "Votre panier est vide.", items: [] });
        }

        const panierId = panierResult[0].id;

        // Jointure pour récupérer les détails de chaque livre dans le panier
        const queryItems = `
            SELECT pi.id, pi.ouvrage_id, pi.quantite, pi.prix_unitaire, o.titre, o.image_url, o.stock
            FROM panier_items pi
            JOIN ouvrages o ON pi.ouvrage_id = o.id
            WHERE pi.panier_id = ?
        `;
        db.query(queryItems, [panierId], (err, itemsResult) => {
            if (err) return res.status(500).json({ erreur: "Erreur serveur lors de la lecture des articles." });
            res.status(200).json({
                panier_id: panierId,
                total_articles: itemsResult.length,
                items: itemsResult
            });
        });
    });
});

// POST /api/panier/items : Ajouter un livre au panier (ou incrémenter sa quantité s'il existe déjà)
router.post("/items", verifierToken, (req, res) => {
    const clientId = req.user.id;
    const { ouvrage_id, quantite } = req.body;

    if (!ouvrage_id || !quantite || quantite < 1) {
        return res.status(400).json({ erreur: "Veuillez fournir ouvrage_id et une quantité valide." });
    }

    // 1. Vérifier le stock de l'ouvrage
    db.query("SELECT prix, stock FROM ouvrages WHERE id = ?", [ouvrage_id], (err, ouvrageResult) => {
        if (err) return res.status(500).json({ erreur: "Erreur serveur" });
        if (ouvrageResult.length === 0) return res.status(404).json({ erreur: "Livre introuvable." });

        const livre = ouvrageResult[0];
        if (livre.stock < quantite) {
            return res.status(400).json({ erreur: "Stock insuffisant pour cette quantité." });
        }

        // Fonction locale pour ajouter ou mettre à jour l'article dans le panier
        const ajouterOuIncrementer = (panierId) => {
            db.query(
                "SELECT id, quantite FROM panier_items WHERE panier_id = ? AND ouvrage_id = ?",
                [panierId, ouvrage_id],
                (err, existing) => {
                    if (err) return res.status(500).json({ erreur: "Erreur serveur." });

                    if (existing.length > 0) {
                        const nouvelleQte = existing[0].quantite + parseInt(quantite, 10);
                        if (nouvelleQte > livre.stock) {
                            return res.status(400).json({ erreur: "Stock insuffisant pour cette quantité totale." });
                        }
                        db.query(
                            "UPDATE panier_items SET quantite = ? WHERE id = ?",
                            [nouvelleQte, existing[0].id],
                            (err) => {
                                if (err) return res.status(500).json({ erreur: "Erreur mise à jour panier." });
                                res.status(200).json({ message: "Quantité mise à jour dans le panier !" });
                            }
                        );
                    } else {
                        db.query(
                            "INSERT INTO panier_items (panier_id, ouvrage_id, quantite, prix_unitaire) VALUES (?, ?, ?, ?)",
                            [panierId, ouvrage_id, quantite, livre.prix],
                            (err) => {
                                if (err) return res.status(500).json({ erreur: "Erreur lors de l'ajout au panier." });
                                res.status(201).json({ message: "Livre ajouté au panier avec succès !" });
                            }
                        );
                    }
                }
            );
        };

        // 2. Chercher le panier actif du client ou en créer un
        db.query("SELECT id FROM panier WHERE client_id = ? AND actif = true", [clientId], (err, panierResult) => {
            if (err) return res.status(500).json({ erreur: "Erreur serveur" });

            if (panierResult.length > 0) {
                ajouterOuIncrementer(panierResult[0].id);
            } else {
                db.query("INSERT INTO panier (client_id, actif) VALUES (?, true)", [clientId], (err, insertPanier) => {
                    if (err) return res.status(500).json({ erreur: "Erreur création panier." });
                    ajouterOuIncrementer(insertPanier.insertId);
                });
            }
        });
    });
});

// PUT /api/panier/items/:id : Modifier la quantité d'un article dans le panier
router.put("/items/:id", verifierToken, (req, res) => {
    const itemId = req.params.id;
    const { quantite } = req.body;

    if (!quantite || quantite < 1) {
        return res.status(400).json({ erreur: "La quantité doit être au moins égale à 1." });
    }

    db.query("UPDATE panier_items SET quantite = ? WHERE id = ?", [quantite, itemId], (err, result) => {
        if (err) return res.status(500).json({ erreur: "Erreur serveur." });
        if (result.affectedRows === 0) return res.status(404).json({ erreur: "Article introuvable." });
        res.status(200).json({ message: "Quantité mise à jour." });
    });
});

// DELETE /api/panier/items/:id : Supprimer un article du panier
router.delete("/items/:id", verifierToken, (req, res) => {
    const itemId = req.params.id;

    db.query("DELETE FROM panier_items WHERE id = ?", [itemId], (err, result) => {
        if (err) return res.status(500).json({ erreur: "Erreur serveur." });
        if (result.affectedRows === 0) return res.status(404).json({ erreur: "Article introuvable." });
        res.status(200).json({ message: "Article supprimé du panier." });
    });
});

module.exports = router;
