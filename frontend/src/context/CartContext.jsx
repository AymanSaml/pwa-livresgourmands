// Contexte global du panier dynamique (Context API + persistance localStorage + synchronisation API)
import { createContext, useState, useEffect } from "react";
import api from "../api/axios";

export const CartContext = createContext();

// Composant Provider pour englober l'application et fournir le contexte du panier
export const CartProvider = ({ children }) => {
  // Charger le panier depuis le localStorage lors du montage du composant
  const [cart, setCart] = useState(() => {
    try {
      const storedCart = localStorage.getItem("livresgourmands_cart");
      return storedCart ? JSON.parse(storedCart) : [];
    } catch {
      return [];
    }
  });

  // Sauvegarder le panier dans le localStorage à chaque mise à jour
  useEffect(() => {
    localStorage.setItem("livresgourmands_cart", JSON.stringify(cart));
  }, [cart]);

  // Ajouter un ouvrage au panier (avec vérification du stock disponible)
  const addToCart = (ouvrage, quantityToAdd = 1) => {
    if (ouvrage.stock <= 0) {
      return { ok: false, message: "Ce livre est actuellement épuisé." };
    }

    let status = { ok: true, message: `"${ouvrage.titre}" ajouté au panier !` };

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === ouvrage.id);
      if (existingItem) {
        const newQty = existingItem.quantity + quantityToAdd;
        if (newQty > ouvrage.stock) {
          status = {
            ok: false,
            message: `Stock maximum atteint (${ouvrage.stock} exemplaire(s) disponible(s)).`,
          };
          return prevCart;
        }
        return prevCart.map((item) =>
          item.id === ouvrage.id ? { ...item, quantity: newQty } : item
        );
      }

      if (quantityToAdd > ouvrage.stock) {
        status = {
          ok: false,
          message: `Seulement ${ouvrage.stock} exemplaire(s) en stock.`,
        };
        return prevCart;
      }

      return [
        ...prevCart,
        {
          id: ouvrage.id,
          titre: ouvrage.titre,
          auteur: ouvrage.auteur,
          prix: Number(ouvrage.prix),
          stock: ouvrage.stock,
          image_url: ouvrage.image_url,
          quantity: quantityToAdd,
        },
      ];
    });

    // Synchronisation optionnelle avec l'API si l'utilisateur est connecté
    const token = localStorage.getItem("token");
    if (token && status.ok) {
      api
        .post("/panier/items", {
          ouvrage_id: ouvrage.id,
          quantite: quantityToAdd,
        })
        .catch(() => {
          // On conserve l'ajout local même si la synchro arrière-plan échoue
        });
    }

    return status;
  };

  // Supprimer un ouvrage du panier
  const removeFromCart = (ouvrageId) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== ouvrageId));
  };

  // Mettre à jour la quantité d'un ouvrage dans le panier
  const updateQuantity = (ouvrageId, newQuantity) => {
    if (isNaN(newQuantity) || newQuantity <= 0) {
      removeFromCart(ouvrageId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.id !== ouvrageId) return item;
        const clampedQty = item.stock ? Math.min(newQuantity, item.stock) : newQuantity;
        return { ...item, quantity: clampedQty };
      })
    );
  };

  // Vider complètement le panier
  const clearCart = () => {
    setCart([]);
  };

  // Calculs dérivés pratiques (nombre total d'articles et prix total TTC)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + Number(item.prix) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        totalItems,
        totalPrice,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
