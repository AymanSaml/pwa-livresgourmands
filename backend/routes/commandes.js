// Routes de gestion des commandes (création avec transaction SQL, consultation, mise à jour statut)
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verifierToken, verifierRole } = require("../middlewares/authMiddleware");

// GET /api/commandes : Consulter les commandes
// - Admin / Gestionnaire : voit toutes les commandes avec infos client et articles
// - Client : voit uniquement ses propres commandes
router.get("/", verifierToken, async (req, res) => {
    const promiseDb = db.promise();
    const isAdmin = req.user.role === "administrateur" || req.user.role === "gestionnaire";

    try {
        const query = isAdmin
            ? `
                SELECT
                    c.*,
                    u.nom AS client_nom,
                    u.prenom AS client_prenom,
                    u.email AS client_email,
                    COUNT(ci.id) AS nb_articles
                FROM commandes c
                JOIN users u ON c.client_id = u.id
                LEFT JOIN commande_items ci ON c.id = ci.commande_id
                GROUP BY c.id
                ORDER BY c.date DESC
            `
            : `
                SELECT
                    c.*,
                    COUNT(ci.id) AS nb_articles
                FROM commandes c
                LEFT JOIN commande_items ci ON c.id = ci.commande_id
                WHERE c.client_id = ?
                GROUP BY c.id
                ORDER BY c.date DESC
            `;

        const params = isAdmin ? [] : [req.user.id];
        const [commandes] = await promiseDb.query(query, params);
        res.status(200).json(commandes);
    } catch (error) {
        console.error("Erreur récupération commandes :", error);
        res.status(500).json({ erreur: "Erreur serveur lors de la récupération des commandes." });
    }
});

// PUT /api/commandes/:id/statut : Mettre à jour le statut d'une commande (Admin)
router.put("/:id/statut", verifierToken, verifierRole(["administrateur", "gestionnaire"]), (req, res) => {
    const commandeId = req.params.id;
    const { statut } = req.body;
    const statutsValides = ["en_cours", "payee", "expediee", "annulee"];

    if (!statut || !statutsValides.includes(statut)) {
        return res.status(400).json({
            erreur: "Statut invalide. Valeurs acceptées : en_cours, payee, expediee, annulee."
        });
    }

    db.query("UPDATE commandes SET statut = ? WHERE id = ?", [statut, commandeId], (err, result) => {
        if (err) return res.status(500).json({ erreur: "Erreur serveur." });
        if (result.affectedRows === 0) return res.status(404).json({ erreur: "Commande introuvable." });
        res.status(200).json({ message: "Statut de la commande mis à jour !" });
    });
});

// POST /api/commandes : Valider le panier et créer la commande (Transaction SQL)
// Supporte soit les articles envoyés directement par le front-end (req.body.items), soit le panier actif en BDD
router.post("/", verifierToken, async (req, res) => {
    const clientId = req.user.id;
    const { adresse_livraison, mode_livraison, mode_paiement, items: bodyItems } = req.body;

    if (!adresse_livraison || !mode_paiement) {
        return res.status(400).json({
            erreur: "Veuillez fournir une adresse de livraison et un mode de paiement."
        });
    }

    const promiseDb = db.promise();

    try {
        // 1. Début de la Transaction SQL
        await promiseDb.query("START TRANSACTION");

        let items = [];
        let panierId = null;

        // 2. Récupérer les articles soit depuis le body (panier Context/localStorage), soit depuis la BDD
        if (Array.isArray(bodyItems) && bodyItems.length > 0) {
            items = bodyItems.map((it) => ({
                ouvrage_id: it.ouvrage_id || it.id,
                quantite: parseInt(it.quantite || it.quantity, 10)
            }));
        } else {
            const [panierRes] = await promiseDb.query(
                "SELECT id FROM panier WHERE client_id = ? AND actif = true",
                [clientId]
            );
            if (panierRes.length === 0) {
                await promiseDb.query("ROLLBACK");
                return res.status(400).json({ erreur: "Aucun panier actif trouvé." });
            }
            panierId = panierRes[0].id;

            const [dbItems] = await promiseDb.query(
                "SELECT ouvrage_id, quantite, prix_unitaire FROM panier_items WHERE panier_id = ?",
                [panierId]
            );
            items = dbItems;
        }

        if (items.length === 0) {
            await promiseDb.query("ROLLBACK");
            return res.status(400).json({ erreur: "Votre panier est vide." });
        }

        let totalCommande = 0;
        const verifiedItems = [];

        // 3. Vérifier les stocks et les prix réels en BDD pour CHAQUE article (avec FOR UPDATE)
        for (let item of items) {
            const [stockRes] = await promiseDb.query(
                "SELECT id, titre, prix, stock FROM ouvrages WHERE id = ? FOR UPDATE",
                [item.ouvrage_id]
            );

            if (stockRes.length === 0) {
                await promiseDb.query("ROLLBACK");
                return res.status(404).json({ erreur: `Ouvrage #${item.ouvrage_id} introuvable.` });
            }

            const ouvrage = stockRes[0];
            if (ouvrage.stock < item.quantite) {
                await promiseDb.query("ROLLBACK");
                return res.status(400).json({
                    erreur: `Stock insuffisant pour le livre : ${ouvrage.titre} (disponible : ${ouvrage.stock})`
                });
            }

            const prixUnitaire = parseFloat(ouvrage.prix);
            totalCommande += item.quantite * prixUnitaire;
            verifiedItems.push({
                ouvrage_id: ouvrage.id,
                quantite: item.quantite,
                prix_unitaire: prixUnitaire
            });
        }

        // 4. Créer la commande
        const [insertCmd] = await promiseDb.query(
            "INSERT INTO commandes (client_id, total, adresse_livraison, mode_livraison, mode_paiement) VALUES (?, ?, ?, ?, ?)",
            [clientId, totalCommande.toFixed(2), adresse_livraison, mode_livraison || "Standard", mode_paiement]
        );
        const commandeId = insertCmd.insertId;

        // 5. Enregistrer les lignes de commande et décrémenter le stock
        for (let item of verifiedItems) {
            await promiseDb.query(
                "INSERT INTO commande_items (commande_id, ouvrage_id, quantite, prix_unitaire) VALUES (?, ?, ?, ?)",
                [commandeId, item.ouvrage_id, item.quantite, item.prix_unitaire]
            );
            await promiseDb.query(
                "UPDATE ouvrages SET stock = stock - ? WHERE id = ?",
                [item.quantite, item.ouvrage_id]
            );
        }

        // 6. Clôturer le panier BDD s'il y en avait un actif
        if (panierId) {
            await promiseDb.query("UPDATE panier SET actif = false WHERE id = ?", [panierId]);
        }

        // 7. Valider la transaction
        await promiseDb.query("COMMIT");

        res.status(201).json({
            message: "Commande validée avec succès !",
            commande_id: commandeId,
            total_paye: Number(totalCommande.toFixed(2)),
            statut: "en_cours",
            url_paiement: `https://paiement-simule.livresgourmands.net/checkout/${commandeId}`
        });
    } catch (error) {
        await promiseDb.query("ROLLBACK");
        console.error("Erreur critique (Transaction annulée) :", error);
        res.status(500).json({ erreur: "Erreur serveur, la commande a été annulée." });
    }
});

module.exports = router;
