// Contexte d'authentification (gestion de l'utilisateur connecté, rôle et token JWT)
import { createContext, useState, useEffect } from "react";
import api from "../api/axios";

export const AuthContext = createContext();

// Provider qui englobe l'application pour fournir l'état d'authentification
export const AuthProvider = ({ children }) => {
  // Charger l'utilisateur depuis localStorage au démarrage
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  });

  const [token, setToken] = useState(() => localStorage.getItem("token") || null);

  // Synchroniser le localStorage à chaque changement d'utilisateur ou de token
  useEffect(() => {
    if (user && token) {
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  }, [user, token]);

  // Connexion via POST /api/auth/login
  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    setToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  };

  // Inscription via POST /api/users
  const register = async (formData) => {
    const response = await api.post("/users", formData);
    return response.data;
  };

  // Déconnexion : nettoyage de l'état et du localStorage
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  // Vérifier si l'utilisateur a les droits d'administration
  const isAdmin =
    user && (user.role === "administrateur" || user.role === "gestionnaire");

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAdmin,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
