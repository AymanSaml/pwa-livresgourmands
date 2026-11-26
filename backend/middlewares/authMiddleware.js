// Middleware d'authentification JWT et de contrôle des rôles (RBAC)
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

// Middleware pour vérifier si l'utilisateur possède un Token JWT valide
const verifierToken = (req, res, next) => {
    // Le token est envoyé dans le header "Authorization: Bearer <token>"
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
        return res.status(403).json({ erreur: "Accès refusé. Aucun token fourni." });
    }

    // On découpe le header pour extraire uniquement le token
    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(403).json({ erreur: "Format du token invalide." });
    }

    // Vérification de la validité et de l'expiration du token
    jwt.verify(token, JWT_SECRET, (err, userDecode) => {
        if (err) {
            return res.status(401).json({ erreur: "Token invalide ou expiré. Veuillez vous reconnecter." });
        }

        // On stocke les infos décodées (id, role) dans req.user pour les routes suivantes
        req.user = userDecode;
        next();
    });
};

// Middleware pour vérifier si l'utilisateur possède l'un des rôles autorisés
const verifierRole = (rolesAutorises = []) => {
    return (req, res, next) => {
        if (!req.user || !rolesAutorises.includes(req.user.role)) {
            return res.status(403).json({
                erreur: "Accès interdit. Vous n'avez pas les droits nécessaires pour cette action."
            });
        }
        next();
    };
};

module.exports = { verifierToken, verifierRole };
