// Composant de routage protégé (React Router) pour sécuriser l'accès au Dashboard Admin
import { useContext } from "react";
import { Navigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Container from "react-bootstrap/Container";
import Button from "react-bootstrap/Button";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import NavBar from "./NavBar";

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, isAdmin } = useContext(AuthContext);

  // Si l'utilisateur n'est pas connecté, redirection vers la page de connexion
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Si la route nécessite le rôle administrateur et que l'utilisateur est un simple client
  if (adminOnly && !isAdmin) {
    return (
      <>
        <NavBar />
        <Container className="py-5">
          <Alert variant="danger" className="shadow-sm">
            <Alert.Heading>
              <i className="fa-solid fa-shield-halved me-2"></i>
              Accès réservé aux administrateurs
            </Alert.Heading>
            <p>
              Votre compte actuel possède le rôle <strong>{user.role}</strong>.
              Connectez-vous avec un compte administrateur pour accéder au tableau de bord.
            </p>
            <Button as={Link} to="/" variant="outline-danger">
              Retour à l&apos;accueil
            </Button>
          </Alert>
        </Container>
      </>
    );
  }

  return children;
}

export default ProtectedRoute;
