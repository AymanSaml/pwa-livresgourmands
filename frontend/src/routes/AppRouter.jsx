// Configuration centrale des routes de l'application (React Router DOM)
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Home from "../pages/Home";
import ProductDetail from "../pages/ProductDetail";
import Cart from "../pages/Cart";
import Login from "../pages/Login";
import Register from "../pages/Register";
import GiftList from "../pages/GiftList";
import AdminDashboard from "../pages/AdminDashboard";
import ProtectedRoute from "../components/ProtectedRoute";

// Tableau de routes pour l'application (même structure que le projet de classe)
const routes = [
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/ouvrage/:id",
    element: <ProductDetail />,
  },
  {
    path: "/cart",
    element: <Cart />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/listes-cadeaux",
    element: <GiftList />,
  },
  {
    // Route protégée réservée aux administrateurs / gestionnaires
    path: "/admin",
    element: (
      <ProtectedRoute adminOnly>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
];

export default function AppRouter() {
  return (
    <BrowserRouter>
      {/* Parcours des routes et rendu des composants correspondants */}
      <Routes>
        {routes.map((route, index) => (
          <Route key={index} path={route.path} element={route.element} />
        ))}
      </Routes>
    </BrowserRouter>
  );
}
