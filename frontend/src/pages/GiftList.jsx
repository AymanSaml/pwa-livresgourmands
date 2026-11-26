// Page Listes de cadeaux (Création pour un client connecté + Accès Ami par code personnel)
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { CartContext } from "../context/CartContext";

export default function GiftList() {
  const { user } = useContext(AuthContext);
  const { cart, addToCart } = useContext(CartContext);

  // États pour créer une liste (rôle Client)
  const [listName, setListName] = useState("");
  const [createdCode, setCreatedCode] = useState("");
  const [createError, setCreateError] = useState("");

  // États pour consulter une liste via un code (rôle Ami)
  const [codeInput, setCodeInput] = useState("");
  const [foundList, setFoundList] = useState(null);
  const [searchError, setSearchError] = useState("");

  // Créer une liste de cadeaux avec les articles actuellement dans le panier
  const handleCreateList = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreatedCode("");
    try {
      const res = await api.post("/listes", {
        nom: listName,
        items: cart.map((item) => ({
          ouvrage_id: item.id,
          quantite: item.quantity,
        })),
      });
      setCreatedCode(res.data.code_partage);
      setListName("");
    } catch (err) {
      setCreateError(err.userMessage || "Impossible de créer la liste.");
    }
  };

  // Consulter la liste d'un ami via son code personnel (GET /api/listes/:code)
  const handleSearchList = async (e) => {
    e.preventDefault();
    setSearchError("");
    setFoundList(null);
    try {
      const res = await api.get(`/listes/${codeInput.trim()}`);
      setFoundList(res.data);
    } catch (err) {
      setSearchError(err.userMessage || "Code invalide ou liste introuvable.");
    }
  };

  return (
    <>
      <NavBar />
      <Container className="py-5">
        <h1 className="fw-bold mb-4" style={{ color: "#17102c" }}>
          <i className="fa-solid fa-gift me-2" style={{ color: "#c69c6d" }}></i>
          Listes de cadeaux
        </h1>

        <Row className="g-4">
          {/* Bloc 1 : Parcours Ami — Accéder à une liste avec un code */}
          <Col md={6}>
            <Card className="border-0 shadow-sm p-4 h-100">
              <h4 className="fw-bold mb-2">Accéder à la liste d&apos;un ami</h4>
              <p className="text-muted small">
                Saisissez le code personnel reçu par courriel pour découvrir les
                livres souhaités et les offrir.
              </p>

              <Form onSubmit={handleSearchList} className="d-flex gap-2 mb-3">
                <Form.Control
                  type="text"
                  required
                  placeholder="Code de partage (ex: A1B2C3D4)"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                />
                <Button type="submit" className="btn-gold">
                  Consulter
                </Button>
              </Form>

              {searchError && <Alert variant="danger">{searchError}</Alert>}

              {foundList && (
                <div className="mt-3 p-3 bg-light rounded">
                  <h5 className="fw-bold mb-1">{foundList.nom_liste}</h5>
                  <p className="small text-muted mb-3">
                    Créée par {foundList.prenom_createur} {foundList.nom_createur}
                  </p>

                  {foundList.items && foundList.items.length > 0 ? (
                    foundList.items.map((item) => (
                      <div
                        key={item.id}
                        className="d-flex justify-content-between align-items-center border-bottom py-2"
                      >
                        <div>
                          <div className="fw-semibold">{item.titre}</div>
                          <small className="text-muted">
                            {Number(item.prix).toFixed(2)} € &bull; Qté souhaitée :{" "}
                            {item.quantite_souhaitee}
                          </small>
                        </div>
                        <Button
                          size="sm"
                          className="btn-gourmand"
                          disabled={item.stock <= 0}
                          onClick={() => {
                            const r = addToCart({
                              id: item.ouvrage_id,
                              titre: item.titre,
                              auteur: item.auteur,
                              prix: item.prix,
                              stock: item.stock,
                              image_url: item.image_url,
                            });
                            Swal.fire({
                              icon: r.ok ? "success" : "warning",
                              text: r.message,
                              confirmButtonColor: "#6b1d2f",
                            });
                          }}
                        >
                          Offrir
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="small text-muted mb-0">
                      Cette liste ne contient aucun ouvrage pour le moment.
                    </p>
                  )}
                </div>
              )}
            </Card>
          </Col>

          {/* Bloc 2 : Parcours Client — Créer une liste à partir de son panier */}
          <Col md={6}>
            <Card className="border-0 shadow-sm p-4 h-100">
              <h4 className="fw-bold mb-2">Créer ma liste de cadeaux</h4>
              <p className="text-muted small">
                Transformez les ouvrages de votre panier actuel ({cart.length}{" "}
                article(s)) en une liste partageable avec vos proches.
              </p>

              {!user ? (
                <Alert variant="secondary">
                  <Link to="/login" className="fw-bold">
                    Connectez-vous
                  </Link>{" "}
                  pour créer votre liste de cadeaux.
                </Alert>
              ) : (
                <Form onSubmit={handleCreateList}>
                  {createError && <Alert variant="danger">{createError}</Alert>}
                  {createdCode && (
                    <Alert variant="success">
                      Liste créée ! Code à partager à vos amis :{" "}
                      <Badge bg="dark" className="fs-6 ms-1">
                        {createdCode}
                      </Badge>
                    </Alert>
                  )}

                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold">
                      Nom de votre liste *
                    </Form.Label>
                    <Form.Control
                      type="text"
                      required
                      placeholder="Ex : Anniversaire Gourmand 2026"
                      value={listName}
                      onChange={(e) => setListName(e.target.value)}
                    />
                  </Form.Group>

                  <Button type="submit" className="btn-gourmand w-100">
                    <i className="fa-solid fa-wand-magic-sparkles me-2"></i>
                    Générer ma liste et son code
                  </Button>
                </Form>
              )}
            </Card>
          </Col>
        </Row>
      </Container>
      <Footer />
    </>
  );
}
