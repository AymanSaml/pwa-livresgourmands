// Configuration de Axios pour les appels API vers le back-end Node.js / Express
import axios from "axios";

// Création d'une instance Axios avec l'URL de base de l'API livresgourmands.net
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Intercepteur pour ajouter automatiquement le token JWT à chaque requête sortante
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // Récupération du token depuis le stockage local
    if (token) {
      config.headers.Authorization = `Bearer ${token}`; // Ajout du token dans l'en-tête Authorization
    }
    return config;
  },
  (error) => {
    return Promise.reject(error); // Gestion des erreurs de requête
  }
);

// Intercepteur de réponse pour formater les messages d'erreur de façon claire pour l'utilisateur
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      // Serveur injoignable ou problème de connexion réseau
      error.userMessage =
        "Impossible de contacter le serveur. Vérifiez que l'API Node.js est bien démarrée.";
    } else if (error.response.status === 401) {
      error.userMessage =
        error.response.data?.erreur || "Session expirée. Veuillez vous reconnecter.";
    } else {
      error.userMessage =
        error.response.data?.erreur || "Une erreur inattendue est survenue.";
    }
    return Promise.reject(error);
  }
);

export default api;
