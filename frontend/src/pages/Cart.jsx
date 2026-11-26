// Page Panier dynamique (Context API + localStorage + validation de commande vers POST /api/commandes)
import { useContext, useState } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Table from "react-bootstrap/Table";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import CartContext from "../context/CartContext";
import AuthContext from "../context/AuthContext";
import api from "../api/axios";

const IMAGE_BASE_URL = "http://localhost:3000/image/";
const FALLBACK_IMG = IMAGE_BASE_URL + "patisserie.jpg";

const getImageSrc = (img) => {
  if (!img) return FALLBACK_IMG;
  return img.startsWith("http") ? img : IMAGE_BASE_URL + img;
};

export default function Cart() {
  // Utiliser les méthodes du contexte du panier (Context API + localStorage)
  const { cart, totalPrice, removeFromCart, updateQuantity, clearCart } =
    useContext(CartContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // États du formulaire de livraison et paiement
  const [adresse, setAdresse] = useState("");
  const [modeLivraison, setModeLivraison] = useState("Rapide (48h)");
  const [modePaiement, setModePaiement] = useState("Carte Bancaire");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Supprimer un article avec confirmation SweetAlert2 (même pattern que le projet de classe)
  const handleRemoveItem = (item) => {
    Swal.fire({
      title: "Supprimer cet article ?",
      text: `Voulez-vous retirer "${item.titre}" de votre panier ?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#6b1d2f",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Oui, supprimer",
      cancelButtonText: "Annuler",
    }).then((result) => {
      if (result.isConfirmed) {
        removeFromCart(item.id);
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: "Article supprimé du panier",
          showConfirmButton: false,
          timer: 1500,
        });
      }
    });
  };

  // Passer la commande auprès de l'API REST (POST /api/commandes)
  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!user) {
      Swal.fire({
        icon: "info",
        title: "Connexion requise",
        text: "Veuillez vous connecter pour finaliser votre commande.",
        confirmButtonColor: "#6b1d2f",
      }).then(() => navigate("/login"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/commandes", {
        adresse_livraison: adresse,
        mode_livraison: modeLivraison,
        mode_paiement: modePaiement,
        items: cart.map((item) => ({
          ouvrage_id: item.id,
          quantite: item.quantity,
        })),
      });

      clearCart();
      Swal.fire({
        icon: "success",
        title: "Commande confirmée !",
        html: `
          <p>Commande <strong>#${response.data.commande_id}</strong> enregistrée avec succès.</p>
          <p>Total payé : <strong>${Number(response.data.total_paye).toFixed(2)} €</strong></p>
        `,
        confirmButtonColor: "#6b1d2f",
      });
    } catch (err) {
      setErrorMsg(
        err.userMessage || "Erreur lors de la validation de la commande."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <NavBar />

      <Container className="py-5">
        <h1 className="fw-bold mb-4" style={{ color: "#17102c" }}>
          <i className="fa-solid fa-cart-shopping me-2" style={{ color: "#c69c6d" }}></i>
          Mon Panier
        </h1>

        {errorMsg && (
          <Alert variant="danger">
            <i className="fa-solid fa-triangle-exclamation me-2"></i>
            {errorMsg}
          </Alert>
        )}

        {cart.length === 0 ? (
          <Card className="border-0 shadow-sm text-center p-5">
            <i className="fa-solid fa-basket-shopping fa-3x text-muted mb-3"></i>
            <h4>Votre panier est vide</h4>
            <p className="text-muted">
              Parcourez notre librairie culinaire et ajoutez vos livres préférés.
            </p>
            <div>
              <Button as={Link} to="/" className="btn-gourmand">
                Découvrir les ouvrages
              </Button>
            </div>
          </Card>
        ) : (
          <Row className="g-4">
            {/* Tableau des articles du panier */}
            <Col lg={8}>
              <Card className="border-0 shadow-sm p-3">
                <Table responsive hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Ouvrage</th>
                      <th>Prix</th>
                      <th style={{ width: "130px" }}>Quantité</th>
                      <th>Sous-total</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <img
                              src={getImageSrc(item.image_url)}
                              alt={item.titre}
                              width="60"
                              height="60"
                              style={{ objectFit: "cover", borderRadius: "6px" }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = FALLBACK_IMG;
                              }}
                            />
                            <div>
                              <Link
                                to={`/ouvrage/${item.id}`}
                                className="fw-bold text-dark text-decoration-none"
                              >
                                {item.titre}
                              </Link>
                              <div className="small text-muted">{item.auteur}</div>
                            </div>
                          </div>
                        </td>
                        <td>{Number(item.prix).toFixed(2)} €</td>
                        <td>
                          <Form.Control
                            type="number"
                            min={1}
                            max={item.stock || 99}
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(item.id, parseInt(e.target.value, 10))
                            }
                            aria-label={`Quantité pour ${item.titre}`}
                          />
                        </td>
                        <td className="fw-bold">
                          {(Number(item.prix) * item.quantity).toFixed(2)} €
                        </td>
                        <td className="text-center">
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => handleRemoveItem(item)}
                            aria-label={`Supprimer ${item.titre}`}
                          >
                            <i className="fa-solid fa-trash"></i>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>

                <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                  <Button as={Link} to="/" variant="outline-secondary" size="sm">
                    &larr; Continuer mes achats
                  </Button>
                  <Button variant="outline-danger" size="sm" onClick={clearCart}>
                    <i className="fa-solid fa-trash-can me-1"></i>
                    Vider le panier
                  </Button>
                </div>
              </Card>
            </Col>

            {/* Résumé du panier + formulaire de validation */}
            <Col lg={4}>
              <Card className="border-0 shadow-sm p-4">
                <h4 className="fw-bold mb-3">Résumé de la commande</h4>
                <div className="d-flex justify-content-between mb-2">
                  <span>Sous-total</span>
                  <span>{totalPrice.toFixed(2)} €</span>
                </div>
                <div className="d-flex justify-content-between mb-3">
                  <span>Livraison</span>
                  <span className="text-success fw-semibold">Offerte</span>
                </div>
                <hr />
                <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
                  <span>Total TTC</span>
                  <span style={{ color: "#6b1d2f" }}>{totalPrice.toFixed(2)} €</span>
                </div>

                {/* Formulaire d'adresse et mode de paiement */}
                <Form onSubmit={handleCheckout}>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">
                      Adresse de livraison *
                    </Form.Label>
                    <Form.Control
                      type="text"
                      required
                      placeholder="Ex : 220 Rue Sainte-Catherine, Montréal"
                      value={adresse}
                      onChange={(e) => setAdresse(e.target.value)}
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">
                      Mode de livraison
                    </Form.Label>
                    <Form.Select
                      value={modeLivraison}
                      onChange={(e) => setModeLivraison(e.target.value)}
                    >
                      <option value="Lent (5-7 jours)">Lent (5-7 jours)</option>
                      <option value="Rapide (48h)">Rapide (48h)</option>
                      <option value="24h Chrono">24h Chrono</option>
                    </Form.Select>
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="small fw-semibold">
                      Mode de paiement
                    </Form.Label>
                    <Form.Select
                      value={modePaiement}
                      onChange={(e) => setModePaiement(e.target.value)}
                    >
                      <option value="Carte Bancaire">Carte Bancaire</option>
                      <option value="PayPal">PayPal</option>
                    </Form.Select>
                  </Form.Group>

                  <Button
                    type="submit"
                    className="btn-gourmand w-100 py-2"
                    disabled={submitting}
                  >
                    <i className="fa-solid fa-lock me-2"></i>
                    {submitting ? "Validation en cours..." : "Passer la commande"}
                  </Button>
                </Form>
              </Card>
            </Col>
          </Row>
        )}
      </Container>

      <Footer />
    </>
  );
}
