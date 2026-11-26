// Barre de navigation principale responsive (React-Bootstrap + Contextes Panier & Auth)
import { useContext } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import { Link, useNavigate } from "react-router-dom";
import { CartContext } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";

function NavBar() {
  // Récupérer le nombre total d'articles depuis le contexte du panier
  const { totalItems } = useContext(CartContext);
  // Récupérer l'utilisateur connecté et la méthode de déconnexion
  const { user, isAdmin, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // Gérer la déconnexion et rediriger vers l'accueil
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <Navbar expand="lg" variant="dark" className="lg-navbar sticky-top">
      <Container>
        {/* Logo de la marque livresgourmands.net */}
        <Navbar.Brand as={Link} to="/">
          <i className="fa-solid fa-book-open-reader me-2 brand-accent" aria-hidden="true"></i>
          Livres<span className="brand-accent">Gourmands</span>.net
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="main-navbar-nav" aria-label="Ouvrir le menu de navigation" />

        <Navbar.Collapse id="main-navbar-nav">
          {/* Liens de navigation principaux */}
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">
              <i className="fa-solid fa-house me-1" aria-hidden="true"></i>
              Accueil
            </Nav.Link>
            <Nav.Link as={Link} to="/listes-cadeaux">
              <i className="fa-solid fa-gift me-1" aria-hidden="true"></i>
              Listes de cadeaux
            </Nav.Link>
            {/* Lien visible uniquement pour les administrateurs / gestionnaires */}
            {isAdmin && (
              <Nav.Link as={Link} to="/admin" className="text-warning">
                <i className="fa-solid fa-gauge-high me-1" aria-hidden="true"></i>
                Dashboard Admin
              </Nav.Link>
            )}
          </Nav>

          {/* Bloc utilisateur et panier dynamique */}
          <Nav className="align-items-lg-center gap-2">
            {user ? (
              <>
                <span className="text-light small me-2">
                  <i className="fa-solid fa-user-circle me-1 brand-accent" aria-hidden="true"></i>
                  {user.prenom || user.nom}{" "}
                  <Badge bg="secondary" className="text-uppercase">
                    {user.role}
                  </Badge>
                </span>
                <Button
                  variant="outline-light"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Se déconnecter"
                >
                  <i className="fa-solid fa-right-from-bracket me-1" aria-hidden="true"></i>
                  Déconnexion
                </Button>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/login">
                  <i className="fa-solid fa-right-to-bracket me-1" aria-hidden="true"></i>
                  Connexion
                </Nav.Link>
                <Nav.Link as={Link} to="/register">
                  <i className="fa-solid fa-user-plus me-1" aria-hidden="true"></i>
                  Inscription
                </Nav.Link>
              </>
            )}

            {/* Bouton Panier avec badge dynamique du nombre d'articles */}
            <Nav.Link
              as={Link}
              to="/cart"
              className="btn btn-gold btn-sm px-3 ms-lg-2 text-dark"
              aria-label={`Voir le panier contenant ${totalItems} articles`}
            >
              <i className="fa-solid fa-cart-shopping me-1" aria-hidden="true"></i>
              Panier{" "}
              <Badge bg="dark" pill className="ms-1">
                {totalItems}
              </Badge>
            </Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBar;
