// Page Produit (Fiche détaillée d'un ouvrage : infos, stock, avis, commentaires et ajout au panier)
import { useState, useEffect, useContext } from "react";
import { useParams, Link } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Breadcrumb from "react-bootstrap/Breadcrumb";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import api from "../api/axios";
import { CartContext } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";

const IMAGE_BASE_URL = "http://localhost:3000/image/";
const FALLBACK_IMG = IMAGE_BASE_URL + "patisserie.jpg";

// Construire l'URL d'une image depuis backend/image
const getImageSrc = (img) => {
  if (!img) return FALLBACK_IMG;
  return img.startsWith("http") ? img : IMAGE_BASE_URL + img;
};

export default function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);

  const [ouvrage, setOuvrage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  // États pour la soumission d'un avis (note) et d'un commentaire
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState({ type: "", text: "" });

  // Charger les détails complets de l'ouvrage depuis GET /api/ouvrages/:id
  const fetchOuvrage = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/ouvrages/${id}`);
      setOuvrage(response.data);
    } catch (err) {
      setError(err.userMessage || "Ouvrage introuvable.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOuvrage();
  }, [id]);

  // Ajouter l'ouvrage avec la quantité choisie au panier
  const handleAddToCart = () => {
    const result = addToCart(ouvrage, quantity);
    Swal.fire({
      icon: result.ok ? "success" : "warning",
      title: result.ok ? "Ajouté au panier" : "Attention",
      text: result.message,
      confirmButtonColor: "#6b1d2f",
    });
  };

  // Soumettre une note (POST /api/ouvrages/:id/avis)
  const handleSubmitAvis = async (e) => {
    e.preventDefault();
    setFeedbackMsg({ type: "", text: "" });
    try {
      const res = await api.post(`/ouvrages/${id}/avis`, { note: Number(note) });
      setFeedbackMsg({ type: "success", text: res.data.message });
      fetchOuvrage();
    } catch (err) {
      setFeedbackMsg({
        type: "danger",
        text: err.userMessage || "Impossible d'enregistrer votre avis.",
      });
    }
  };

  // Soumettre un commentaire (POST /api/ouvrages/:id/commentaires)
  const handleSubmitComment = async (e) => {
    e.preventDefault();
    setFeedbackMsg({ type: "", text: "" });
    try {
      const res = await api.post(`/ouvrages/${id}/commentaires`, {
        contenu: commentaire,
      });
      setCommentaire("");
      setFeedbackMsg({ type: "info", text: res.data.message });
    } catch (err) {
      setFeedbackMsg({
        type: "danger",
        text: err.userMessage || "Erreur lors de l'envoi du commentaire.",
      });
    }
  };

  return (
    <>
      <NavBar />

      <Container className="py-4">
        {/* Fil d'Ariane pour une navigation claire */}
        <Breadcrumb className="mb-4">
          <Breadcrumb.Item linkAs={Link} linkProps={{ to: "/" }}>
            Accueil
          </Breadcrumb.Item>
          <Breadcrumb.Item active>
            {ouvrage ? ouvrage.titre : "Détail de l'ouvrage"}
          </Breadcrumb.Item>
        </Breadcrumb>

        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" style={{ color: "#6b1d2f" }} />
          </div>
        )}

        {error && (
          <Alert variant="danger">
            <i className="fa-solid fa-circle-exclamation me-2"></i>
            {error}
            <div className="mt-3">
              <Button as={Link} to="/" variant="outline-danger" size="sm">
                Retour au catalogue
              </Button>
            </div>
          </Alert>
        )}

        {!loading && ouvrage && (
          <>
            <Card className="border-0 shadow-sm p-4 mb-4">
              <Row className="g-4 align-items-start">
                {/* Image de couverture */}
                <Col md={5}>
                  <img
                    src={getImageSrc(ouvrage.image_url)}
                    alt={ouvrage.titre}
                    className="product-detail-img"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = FALLBACK_IMG;
                    }}
                  />
                </Col>

                {/* Informations détaillées et bouton d'ajout au panier */}
                <Col md={7}>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    {ouvrage.categorie_nom && (
                      <Badge bg="dark">{ouvrage.categorie_nom}</Badge>
                    )}
                    <Badge bg={ouvrage.stock > 0 ? "success" : "danger"}>
                      {ouvrage.stock > 0
                        ? `En stock (${ouvrage.stock} exemplaires)`
                        : "Produit épuisé"}
                    </Badge>
                  </div>

                  <h1 className="fw-bold mb-1" style={{ color: "#17102c" }}>
                    {ouvrage.titre}
                  </h1>
                  <p className="text-muted mb-2">
                    Par <strong>{ouvrage.auteur}</strong> &bull; ISBN :{" "}
                    <code>{ouvrage.isbn}</code>
                  </p>

                  {/* Note moyenne */}
                  <div className="mb-3 text-warning">
                    <i className="fa-solid fa-star me-1"></i>
                    <strong className="text-dark">
                      {Number(ouvrage.note_moyenne || 0).toFixed(1)} / 5
                    </strong>{" "}
                    <span className="text-muted small">
                      ({ouvrage.nb_avis || 0} avis vérifiés)
                    </span>
                  </div>

                  <div className="fs-2 fw-bold mb-3" style={{ color: "#6b1d2f" }}>
                    {Number(ouvrage.prix).toFixed(2)} €
                  </div>

                  <p className="mb-4">{ouvrage.description || "Aucune description disponible."}</p>

                  {/* Sélecteur de quantité + bouton Ajouter au panier */}
                  {ouvrage.stock > 0 ? (
                    <div className="d-flex flex-wrap align-items-center gap-3">
                      <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Label htmlFor="qty-select" className="mb-0 fw-semibold">
                          Quantité :
                        </Form.Label>
                        <Form.Control
                          id="qty-select"
                          type="number"
                          min={1}
                          max={ouvrage.stock}
                          value={quantity}
                          onChange={(e) =>
                            setQuantity(
                              Math.max(1, Math.min(ouvrage.stock, Number(e.target.value) || 1))
                            )
                          }
                          style={{ width: "85px" }}
                        />
                      </Form.Group>

                      <Button
                        size="lg"
                        className="btn-gourmand px-4"
                        onClick={handleAddToCart}
                      >
                        <i className="fa-solid fa-cart-plus me-2"></i>
                        Ajouter au panier
                      </Button>
                    </div>
                  ) : (
                    <Alert variant="warning" className="mb-0">
                      <i className="fa-solid fa-box-open me-2"></i>
                      Cet ouvrage est temporairement épuisé et ne peut pas être ajouté au panier.
                    </Alert>
                  )}
                </Col>
              </Row>
            </Card>

            {/* Section Avis et Commentaires des utilisateurs */}
            <Row className="g-4">
              <Col md={7}>
                <Card className="border-0 shadow-sm p-4 h-100">
                  <h4 className="fw-bold mb-3">
                    <i className="fa-solid fa-comments me-2" style={{ color: "#c69c6d" }}></i>
                    Avis &amp; Commentaires ({ouvrage.commentaires?.length || 0})
                  </h4>

                  {ouvrage.commentaires && ouvrage.commentaires.length > 0 ? (
                    ouvrage.commentaires.map((comm) => (
                      <div key={comm.id} className="border-bottom pb-3 mb-3">
                        <div className="d-flex justify-content-between">
                          <strong>
                            {comm.prenom} {comm.nom}
                          </strong>
                          <small className="text-muted">
                            {new Date(comm.date_soumission).toLocaleDateString("fr-FR")}
                          </small>
                        </div>
                        <p className="mb-0 mt-1">{comm.contenu}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted">
                      Aucun commentaire publié pour le moment. Soyez le premier à donner votre avis !
                    </p>
                  )}
                </Card>
              </Col>

              <Col md={5}>
                <Card className="border-0 shadow-sm p-4 h-100">
                  <h5 className="fw-bold mb-3">Donner mon avis</h5>

                  {feedbackMsg.text && (
                    <Alert variant={feedbackMsg.type} className="small">
                      {feedbackMsg.text}
                    </Alert>
                  )}

                  {user ? (
                    <>
                      {/* Formulaire de note (1 à 5) */}
                      <Form onSubmit={handleSubmitAvis} className="mb-4">
                        <Form.Label className="fw-semibold small">
                          Note (réservée aux acheteurs vérifiés)
                        </Form.Label>
                        <div className="d-flex gap-2">
                          <Form.Select
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            aria-label="Choisir une note"
                          >
                            <option value={5}>5 - Excellent</option>
                            <option value={4}>4 - Très bon</option>
                            <option value={3}>3 - Bon</option>
                            <option value={2}>2 - Moyen</option>
                            <option value={1}>1 - Décevant</option>
                          </Form.Select>
                          <Button type="submit" className="btn-gold">
                            Noter
                          </Button>
                        </div>
                      </Form>

                      {/* Formulaire de commentaire */}
                      <Form onSubmit={handleSubmitComment}>
                        <Form.Group className="mb-2">
                          <Form.Label className="fw-semibold small">
                            Votre commentaire
                          </Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            required
                            placeholder="Partagez votre expérience avec ce livre..."
                            value={commentaire}
                            onChange={(e) => setCommentaire(e.target.value)}
                          />
                        </Form.Group>
                        <Button type="submit" className="btn-gourmand w-100">
                          Publier le commentaire
                        </Button>
                      </Form>
                    </>
                  ) : (
                    <Alert variant="secondary" className="mb-0">
                      <Link to="/login" className="fw-bold">
                        Connectez-vous
                      </Link>{" "}
                      pour noter cet ouvrage ou laisser un commentaire.
                    </Alert>
                  )}
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Container>

      <Footer />
    </>
  );
}
