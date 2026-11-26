// Pied de page commun à toutes les pages du site livresgourmands.net
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="lg-footer">
      <Container>
        <Row className="gy-4">
          <Col md={4}>
            <h5 className="text-white fw-bold">
              Livres<span style={{ color: "#c69c6d" }}>Gourmands</span>.net
            </h5>
            <p className="small mb-0">
              Votre librairie en ligne dédiée aux livres de cuisine, pâtisserie,
              boulangerie et gastronomie du monde.
            </p>
          </Col>

          <Col md={4}>
            <h6 className="text-white fw-bold text-uppercase">Navigation</h6>
            <ul className="list-unstyled small mb-0">
              <li className="mb-1">
                <Link to="/">Catalogue des ouvrages</Link>
              </li>
              <li className="mb-1">
                <Link to="/cart">Mon panier</Link>
              </li>
              <li className="mb-1">
                <Link to="/listes-cadeaux">Listes de cadeaux</Link>
              </li>
              <li>
                <Link to="/admin">Espace Administrateur</Link>
              </li>
            </ul>
          </Col>

          <Col md={4}>
            <h6 className="text-white fw-bold text-uppercase">Contact</h6>
            <p className="small mb-1">
              <i className="fa-solid fa-envelope me-2" aria-hidden="true"></i>
              contact@livresgourmands.net
            </p>
            <p className="small mb-1">
              <i className="fa-solid fa-location-dot me-2" aria-hidden="true"></i>
              Institut Grasset — Montréal, QC
            </p>
            <p className="small mb-0">
              Projet Web Avancé [420-WA6-AG] — A. Samlali &amp; E. Mouftakhir
            </p>
          </Col>
        </Row>

        <hr className="border-secondary my-3" />
        <p className="text-center small mb-0">
          &copy; {new Date().getFullYear()} LivresGourmands.net — Tous droits réservés.
        </p>
      </Container>
    </footer>
  );
}

export default Footer;
