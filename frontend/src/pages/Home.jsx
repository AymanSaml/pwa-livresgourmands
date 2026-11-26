// Page d'accueil : Carrousel, filtres dynamiques par catégorie/mot-clé/prix et catalogue d'ouvrages via /api/ouvrages
import { useState, useEffect, useContext } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import InputGroup from "react-bootstrap/InputGroup";
import Carousel from "react-bootstrap/Carousel";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import api from "../api/axios"; // Importation de l'instance Axios configurée
import { CartContext } from "../context/CartContext";

const IMAGE_BASE_URL = "http://localhost:3000/image/";
const FALLBACK_IMG = IMAGE_BASE_URL + "patisserie.jpg";

// Construire l'URL d'une image stockée dans backend/image (ou garder une URL externe si fournie)
const getImageSrc = (img) => {
  if (!img) return FALLBACK_IMG;
  return img.startsWith("http") ? img : IMAGE_BASE_URL + img;
};

export default function Home() {
  // États pour les ouvrages, les catégories, le chargement et les erreurs API
  const [ouvrages, setOuvrages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // États pour les filtres dynamiques
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [showOutOfStock, setShowOutOfStock] = useState(true);

  // Récupérer la fonction addToCart depuis le contexte du panier
  const { addToCart } = useContext(CartContext);

  // Charger les ouvrages (/api/ouvrages) et les catégories (/api/categories) au montage
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const [ouvragesRes, categoriesRes] = await Promise.all([
          api.get(`/ouvrages${showOutOfStock ? "?all=true" : ""}`),
          api.get("/categories"),
        ]);
        setOuvrages(ouvragesRes.data);
        setCategories(categoriesRes.data);
      } catch (err) {
        console.error("Erreur lors du chargement du catalogue :", err);
        setError(
          err.userMessage ||
            "Impossible de charger les ouvrages. Vérifiez la connexion au serveur."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [showOutOfStock]);

  // Gérer l'ajout au panier avec retour visuel clair (SweetAlert2)
  const handleAddToCart = (ouvrage) => {
    const result = addToCart(ouvrage, 1);
    if (!result.ok) {
      Swal.fire({
        icon: "warning",
        title: "Ajout impossible",
        text: result.message,
        confirmButtonColor: "#6b1d2f",
      });
      return;
    }

    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: result.message,
      showConfirmButton: false,
      timer: 1800,
    });
  };

  // Filtrer et trier dynamiquement les ouvrages côté client
  const filteredOuvrages = ouvrages
    .filter((livre) => {
      const matchesSearch =
        livre.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        livre.auteur.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (livre.isbn && livre.isbn.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCategory =
        selectedCategory === "all" ||
        String(livre.categorie_id) === String(selectedCategory);

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return Number(a.prix) - Number(b.prix);
      if (sortBy === "price-desc") return Number(b.prix) - Number(a.prix);
      if (sortBy === "rating") return Number(b.note_moyenne) - Number(a.note_moyenne);
      return 0;
    });

  return (
    <>
      <NavBar />

      {/* Carrousel de mise en avant des collections culinaires */}
      <Carousel className="hero-carousel" aria-label="Sélections gourmandes">
        <Carousel.Item>
          <img
            src={IMAGE_BASE_URL + "hero1.jpg"}
            alt="Atelier de pâtisserie et livres de recettes"
          />
          <Carousel.Caption>
            <h1 className="fw-bold display-6">Savourez l&apos;art culinaire</h1>
            <p className="lead d-none d-md-block">
              Découvrez nos meilleurs ouvrages de pâtisserie, boulangerie et cuisines du monde.
            </p>
            <Button href="#catalogue" className="btn-gold">
              Explorer le catalogue
            </Button>
          </Carousel.Caption>
        </Carousel.Item>

        <Carousel.Item>
          <img
            src={IMAGE_BASE_URL + "hero2.jpg"}
            alt="Cuisine du monde et plats colorés"
          />
          <Carousel.Caption>
            <h2 className="fw-bold display-6">Créez votre liste de cadeaux</h2>
            <p className="lead d-none d-md-block">
              Partagez vos livres coup de cœur avec vos amis grâce à votre code personnel.
            </p>
            <Button as={Link} to="/listes-cadeaux" className="btn-gold">
              Accéder aux listes de cadeaux
            </Button>
          </Carousel.Caption>
        </Carousel.Item>
      </Carousel>

      {/* Section principale du catalogue */}
      <Container id="catalogue" className="py-5">
        <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
          <div>
            <h2 className="fw-bold mb-1" style={{ color: "#17102c" }}>
              Notre Catalogue Gourmand
            </h2>
            <p className="text-muted mb-0">
              {filteredOuvrages.length} ouvrage(s) trouvé(s)
            </p>
          </div>

          <Form.Check
            type="switch"
            id="toggle-out-of-stock"
            label="Afficher les ouvrages épuisés"
            checked={showOutOfStock}
            onChange={(e) => setShowOutOfStock(e.target.checked)}
          />
        </div>

        {/* Barre de filtres dynamiques : recherche, catégorie et tri */}
        <Card className="border-0 shadow-sm mb-4 p-3">
          <Row className="g-3 align-items-center">
            <Col xs={12} md={5}>
              <InputGroup>
                <InputGroup.Text aria-hidden="true">
                  <i className="fa-solid fa-magnifying-glass"></i>
                </InputGroup.Text>
                <Form.Control
                  type="search"
                  placeholder="Rechercher par titre, auteur ou ISBN..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Rechercher un ouvrage"
                />
              </InputGroup>
            </Col>

            <Col xs={12} sm={6} md={4}>
              <Form.Select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filtrer par catégorie"
              >
                <option value="all">Toutes les catégories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nom}
                  </option>
                ))}
              </Form.Select>
            </Col>

            <Col xs={12} sm={6} md={3}>
              <Form.Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Trier les ouvrages"
              >
                <option value="default">Tri par défaut</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="rating">Meilleurs avis</option>
              </Form.Select>
            </Col>
          </Row>
        </Card>

        {/* Affichage d'une erreur claire si l'API est indisponible */}
        {error && (
          <Alert variant="danger" className="shadow-sm">
            <i className="fa-solid fa-triangle-exclamation me-2"></i>
            {error}
          </Alert>
        )}

        {/* Indicateur de chargement */}
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" role="status" style={{ color: "#6b1d2f" }}>
              <span className="visually-hidden">Chargement du catalogue...</span>
            </Spinner>
            <p className="mt-2 text-muted">Chargement des ouvrages...</p>
          </div>
        ) : (
          /* Grille responsive : 1 colonne mobile, 2 tablette, 4 desktop */
          <Row className="g-4">
            {filteredOuvrages.map((ouvrage) => {
              const isOutOfStock = ouvrage.stock <= 0;
              return (
                <Col xs={12} sm={6} lg={3} key={ouvrage.id}>
                  <Card className="book-card">
                    <div className="book-img-wrapper">
                      <Link to={`/ouvrage/${ouvrage.id}`}>
                        <Card.Img
                          className="book-card-img"
                          variant="top"
                          src={getImageSrc(ouvrage.image_url)}
                          alt={ouvrage.titre}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = FALLBACK_IMG;
                          }}
                        />
                      </Link>
                      {ouvrage.categorie_nom && (
                        <span className="book-badge-category">
                          {ouvrage.categorie_nom}
                        </span>
                      )}
                      <Badge
                        bg={isOutOfStock ? "danger" : "success"}
                        className="book-badge-stock"
                      >
                        {isOutOfStock ? "Épuisé" : `Stock: ${ouvrage.stock}`}
                      </Badge>
                    </div>

                    <Card.Body className="d-flex flex-column">
                      <Card.Title className="fs-6 fw-bold mb-1">
                        <Link
                          to={`/ouvrage/${ouvrage.id}`}
                          className="text-decoration-none text-dark"
                        >
                          {ouvrage.titre}
                        </Link>
                      </Card.Title>
                      <p className="text-muted small mb-2">Par {ouvrage.auteur}</p>

                      {/* Note moyenne */}
                      <div className="small text-warning mb-2">
                        <i className="fa-solid fa-star me-1"></i>
                        <span className="text-dark fw-semibold">
                          {Number(ouvrage.note_moyenne || 0).toFixed(1)}/5
                        </span>{" "}
                        <span className="text-muted">
                          ({ouvrage.nb_avis || 0} avis)
                        </span>
                      </div>

                      <div className="mt-auto">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <span className="book-price">
                            {Number(ouvrage.prix).toFixed(2)} €
                          </span>
                          <Link
                            to={`/ouvrage/${ouvrage.id}`}
                            className="small fw-semibold text-decoration-none"
                            style={{ color: "#6b1d2f" }}
                          >
                            Détails &rarr;
                          </Link>
                        </div>

                        <Button
                          className="w-100 btn-gourmand"
                          disabled={isOutOfStock}
                          onClick={() => handleAddToCart(ouvrage)}
                        >
                          <i className="fa-solid fa-cart-plus me-2" aria-hidden="true"></i>
                          {isOutOfStock ? "Produit épuisé" : "Ajouter au panier"}
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              );
            })}

            {!error && filteredOuvrages.length === 0 && (
              <Col xs={12}>
                <Alert variant="info" className="text-center py-4">
                  <i className="fa-solid fa-book-open fa-2x mb-2 d-block"></i>
                  Aucun ouvrage ne correspond à vos critères de recherche.
                </Alert>
              </Col>
            )}
          </Row>
        )}
      </Container>

      <Footer />
    </>
  );
}
