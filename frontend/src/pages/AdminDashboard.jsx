// Tableau de bord Administrateur : CRUD ouvrages, consultation des commandes et gestion des utilisateurs
import { useState, useEffect } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Nav from "react-bootstrap/Nav";
import Card from "react-bootstrap/Card";
import Table from "react-bootstrap/Table";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import Modal from "react-bootstrap/Modal";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import api from "../api/axios";

const EMPTY_BOOK = {
  titre: "",
  auteur: "",
  isbn: "",
  description: "",
  prix: "",
  stock: 10,
  categorie_id: "",
  image_url: "",
};

export default function AdminDashboard() {
  // Onglet actif dans la barre latérale du Dashboard
  const [activeTab, setActiveTab] = useState("ouvrages");

  // Données chargées dynamiquement depuis l'API
  const [ouvrages, setOuvrages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [commandes, setCommandes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // États du Modal Ajout / Modification d'un ouvrage
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK);
  const [saving, setSaving] = useState(false);

  // Charger toutes les données du Dashboard en parallèle
  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ouvragesRes, categoriesRes, commandesRes, usersRes] =
        await Promise.all([
          api.get("/ouvrages?all=true"),
          api.get("/categories"),
          api.get("/commandes"),
          api.get("/users"),
        ]);
      setOuvrages(ouvragesRes.data);
      setCategories(categoriesRes.data);
      setCommandes(commandesRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      setError(
        err.userMessage || "Erreur lors du chargement des données du Dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Ouvrir le modal pour créer un nouvel ouvrage
  const openCreateModal = () => {
    setEditingId(null);
    setBookForm({
      ...EMPTY_BOOK,
      categorie_id: categories[0]?.id || "",
    });
    setShowModal(true);
  };

  // Ouvrir le modal pré-rempli pour modifier un ouvrage existant
  const openEditModal = (book) => {
    setEditingId(book.id);
    setBookForm({
      titre: book.titre || "",
      auteur: book.auteur || "",
      isbn: book.isbn || "",
      description: book.description || "",
      prix: book.prix || "",
      stock: book.stock ?? 0,
      categorie_id: book.categorie_id || "",
      image_url: book.image_url || "",
    });
    setShowModal(true);
  };

  // Enregistrer (POST) ou modifier (PUT) un ouvrage
  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...bookForm,
        prix: Number(bookForm.prix),
        stock: Number(bookForm.stock),
        categorie_id: Number(bookForm.categorie_id),
      };

      if (editingId) {
        await api.put(`/ouvrages/${editingId}`, payload);
      } else {
        await api.post("/ouvrages", payload);
      }

      setShowModal(false);
      await fetchDashboardData();
      Swal.fire({
        icon: "success",
        title: editingId ? "Ouvrage modifié !" : "Ouvrage ajouté !",
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err.userMessage || "Impossible d'enregistrer l'ouvrage.",
        confirmButtonColor: "#6b1d2f",
      });
    } finally {
      setSaving(false);
    }
  };

  // Supprimer un ouvrage (DELETE /api/ouvrages/:id) avec confirmation
  const handleDeleteBook = (book) => {
    Swal.fire({
      title: "Supprimer cet ouvrage ?",
      text: `Confirmez la suppression de "${book.titre}".`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Oui, supprimer",
      cancelButtonText: "Annuler",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`/ouvrages/${book.id}`);
          await fetchDashboardData();
          Swal.fire({
            icon: "success",
            title: "Ouvrage supprimé !",
            timer: 1500,
            showConfirmButton: false,
          });
        } catch (err) {
          Swal.fire({
            icon: "error",
            title: "Suppression impossible",
            text: err.userMessage || "Erreur lors de la suppression.",
            confirmButtonColor: "#6b1d2f",
          });
        }
      }
    });
  };

  // Modifier le statut d'une commande (PUT /api/commandes/:id/statut)
  const handleUpdateOrderStatus = async (commandeId, newStatut) => {
    try {
      await api.put(`/commandes/${commandeId}/statut`, { statut: newStatut });
      setCommandes((prev) =>
        prev.map((c) => (c.id === commandeId ? { ...c, statut: newStatut } : c))
      );
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Statut de commande mis à jour",
        showConfirmButton: false,
        timer: 1500,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        text: err.userMessage || "Erreur mise à jour statut.",
      });
    }
  };

  // Supprimer un utilisateur (DELETE /api/users/:id)
  const handleDeleteUser = (u) => {
    Swal.fire({
      title: "Supprimer cet utilisateur ?",
      text: `${u.prenom || ""} ${u.nom} (${u.email})`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    }).then(async (res) => {
      if (res.isConfirmed) {
        try {
          await api.delete(`/users/${u.id}`);
          await fetchDashboardData();
        } catch (err) {
          Swal.fire({ icon: "error", text: err.userMessage || "Erreur suppression." });
        }
      }
    });
  };

  const outOfStockCount = ouvrages.filter((o) => o.stock <= 0).length;

  return (
    <>
      <NavBar />

      <Container fluid className="py-4 px-lg-5">
        <Row className="g-4">
          {/* Menu latéral d'administration */}
          <Col lg={3} xl={2}>
            <div className="admin-sidebar shadow-sm">
              <h5 className="fw-bold mb-3">
                <i className="fa-solid fa-gauge-high me-2 text-warning"></i>
                Administration
              </h5>
              <Nav className="flex-column">
                <Nav.Link
                  active={activeTab === "ouvrages"}
                  onClick={() => setActiveTab("ouvrages")}
                >
                  <i className="fa-solid fa-book me-2"></i>
                  Ouvrages ({ouvrages.length})
                </Nav.Link>
                <Nav.Link
                  active={activeTab === "commandes"}
                  onClick={() => setActiveTab("commandes")}
                >
                  <i className="fa-solid fa-bag-shopping me-2"></i>
                  Commandes ({commandes.length})
                </Nav.Link>
                <Nav.Link
                  active={activeTab === "users"}
                  onClick={() => setActiveTab("users")}
                >
                  <i className="fa-solid fa-users me-2"></i>
                  Utilisateurs ({users.length})
                </Nav.Link>
              </Nav>
            </div>
          </Col>

          {/* Contenu principal du Dashboard */}
          <Col lg={9} xl={10}>
            {/* Cartes statistiques (KPI) */}
            <Row className="g-3 mb-4">
              <Col sm={6} md={3}>
                <Card className="border-0 shadow-sm p-3">
                  <small className="text-muted text-uppercase fw-bold">Ouvrages</small>
                  <div className="fs-3 fw-bold" style={{ color: "#17102c" }}>
                    {ouvrages.length}
                  </div>
                </Card>
              </Col>
              <Col sm={6} md={3}>
                <Card className="border-0 shadow-sm p-3">
                  <small className="text-muted text-uppercase fw-bold">Commandes</small>
                  <div className="fs-3 fw-bold" style={{ color: "#6b1d2f" }}>
                    {commandes.length}
                  </div>
                </Card>
              </Col>
              <Col sm={6} md={3}>
                <Card className="border-0 shadow-sm p-3">
                  <small className="text-muted text-uppercase fw-bold">Utilisateurs</small>
                  <div className="fs-3 fw-bold text-primary">{users.length}</div>
                </Card>
              </Col>
              <Col sm={6} md={3}>
                <Card className="border-0 shadow-sm p-3">
                  <small className="text-muted text-uppercase fw-bold">Ruptures stock</small>
                  <div className="fs-3 fw-bold text-danger">{outOfStockCount}</div>
                </Card>
              </Col>
            </Row>

            {error && <Alert variant="danger">{error}</Alert>}

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" style={{ color: "#6b1d2f" }} />
              </div>
            ) : (
              <>
                {/* ONGLET 1 : Gestion CRUD des Ouvrages */}
                {activeTab === "ouvrages" && (
                  <Card className="border-0 shadow-sm p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                      <h4 className="fw-bold mb-0">Gestion des ouvrages</h4>
                      <Button className="btn-gourmand" onClick={openCreateModal}>
                        <i className="fa-solid fa-plus me-2"></i>
                        Ajouter un ouvrage
                      </Button>
                    </div>

                    <Table responsive hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>ID</th>
                          <th>Titre &amp; Auteur</th>
                          <th>Catégorie</th>
                          <th>Prix</th>
                          <th>Stock</th>
                          <th className="text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ouvrages.map((book) => (
                          <tr key={book.id}>
                            <td>#{book.id}</td>
                            <td>
                              <div className="fw-bold">{book.titre}</div>
                              <small className="text-muted">
                                {book.auteur} &bull; {book.isbn}
                              </small>
                            </td>
                            <td>{book.categorie_nom || book.categorie_id}</td>
                            <td className="fw-semibold">
                              {Number(book.prix).toFixed(2)} €
                            </td>
                            <td>
                              <Badge bg={book.stock > 0 ? "success" : "danger"}>
                                {book.stock > 0 ? book.stock : "Épuisé"}
                              </Badge>
                            </td>
                            <td className="text-end">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                className="me-2"
                                onClick={() => openEditModal(book)}
                                aria-label={`Modifier ${book.titre}`}
                              >
                                <i className="fa-solid fa-pen"></i>
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleDeleteBook(book)}
                                aria-label={`Supprimer ${book.titre}`}
                              >
                                <i className="fa-solid fa-trash"></i>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card>
                )}

                {/* ONGLET 2 : Consultation des Commandes */}
                {activeTab === "commandes" && (
                  <Card className="border-0 shadow-sm p-4">
                    <h4 className="fw-bold mb-3">Consultation des commandes</h4>
                    {commandes.length === 0 ? (
                      <p className="text-muted mb-0">Aucune commande enregistrée.</p>
                    ) : (
                      <Table responsive hover className="align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>#</th>
                            <th>Client</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Paiement</th>
                            <th>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {commandes.map((cmd) => (
                            <tr key={cmd.id}>
                              <td>#{cmd.id}</td>
                              <td>
                                <div className="fw-semibold">
                                  {cmd.client_prenom} {cmd.client_nom}
                                </div>
                                <small className="text-muted">{cmd.client_email}</small>
                              </td>
                              <td>
                                {new Date(cmd.date).toLocaleDateString("fr-FR")}
                              </td>
                              <td className="fw-bold">
                                {Number(cmd.total).toFixed(2)} €
                              </td>
                              <td>{cmd.mode_paiement}</td>
                              <td style={{ minWidth: "150px" }}>
                                <Form.Select
                                  size="sm"
                                  value={cmd.statut}
                                  onChange={(e) =>
                                    handleUpdateOrderStatus(cmd.id, e.target.value)
                                  }
                                >
                                  <option value="en_cours">En cours</option>
                                  <option value="payee">Payée</option>
                                  <option value="expediee">Expédiée</option>
                                  <option value="annulee">Annulée</option>
                                </Form.Select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Card>
                )}

                {/* ONGLET 3 : Gestion des Utilisateurs */}
                {activeTab === "users" && (
                  <Card className="border-0 shadow-sm p-4">
                    <h4 className="fw-bold mb-3">Gestion des utilisateurs</h4>
                    <Table responsive hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>ID</th>
                          <th>Nom</th>
                          <th>Email</th>
                          <th>Rôle</th>
                          <th className="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td>#{u.id}</td>
                            <td>
                              {u.prenom} {u.nom}
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <Badge
                                bg={u.role === "administrateur" ? "danger" : "secondary"}
                              >
                                {u.role}
                              </Badge>
                            </td>
                            <td className="text-end">
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleDeleteUser(u)}
                              >
                                <i className="fa-solid fa-trash"></i>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card>
                )}
              </>
            )}
          </Col>
        </Row>
      </Container>

      {/* Modal Ajout / Modification d'un ouvrage */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">
            {editingId ? "Modifier l'ouvrage" : "Ajouter un nouvel ouvrage"}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveBook}>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label className="fw-semibold">Titre *</Form.Label>
                <Form.Control
                  required
                  value={bookForm.titre}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, titre: e.target.value })
                  }
                />
              </Col>
              <Col md={6}>
                <Form.Label className="fw-semibold">Auteur *</Form.Label>
                <Form.Control
                  required
                  value={bookForm.auteur}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, auteur: e.target.value })
                  }
                />
              </Col>
              <Col md={4}>
                <Form.Label className="fw-semibold">ISBN *</Form.Label>
                <Form.Control
                  required
                  value={bookForm.isbn}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, isbn: e.target.value })
                  }
                />
              </Col>
              <Col md={4}>
                <Form.Label className="fw-semibold">Prix (€) *</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={bookForm.prix}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, prix: e.target.value })
                  }
                />
              </Col>
              <Col md={4}>
                <Form.Label className="fw-semibold">Stock *</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  required
                  value={bookForm.stock}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, stock: e.target.value })
                  }
                />
              </Col>
              <Col md={6}>
                <Form.Label className="fw-semibold">Catégorie *</Form.Label>
                <Form.Select
                  required
                  value={bookForm.categorie_id}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, categorie_id: e.target.value })
                  }
                >
                  <option value="">Choisir une catégorie...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nom}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label className="fw-semibold">Image (fichier dans backend/image ou URL)</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="ex: patisserie.jpg"
                  value={bookForm.image_url}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, image_url: e.target.value })
                  }
                />
              </Col>
              <Col xs={12}>
                <Form.Label className="fw-semibold">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={bookForm.description}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, description: e.target.value })
                  }
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Annuler
            </Button>
            <Button type="submit" className="btn-gourmand" disabled={saving}>
              {saving ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Footer />
    </>
  );
}
