// Page d'inscription d'un nouveau client (POST /api/users)
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { AuthContext } from "../context/AuthContext";

export default function Register() {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await register({
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        password: formData.password,
      });

      Swal.fire({
        icon: "success",
        title: "Inscription réussie !",
        text: "Vous pouvez maintenant vous connecter.",
        confirmButtonColor: "#6b1d2f",
      }).then(() => navigate("/login"));
    } catch (err) {
      setError(err.userMessage || "Erreur lors de la création du compte.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <NavBar />
      <Container className="py-5" style={{ maxWidth: "540px" }}>
        <Card className="border-0 shadow-sm p-4">
          <h2 className="fw-bold text-center mb-1" style={{ color: "#17102c" }}>
            Créer un compte
          </h2>
          <p className="text-muted text-center small mb-4">
            Rejoignez la communauté LivresGourmands.net
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Row className="g-3 mb-3">
              <Col sm={6}>
                <Form.Label className="fw-semibold">Nom *</Form.Label>
                <Form.Control
                  name="nom"
                  required
                  value={formData.nom}
                  onChange={handleChange}
                />
              </Col>
              <Col sm={6}>
                <Form.Label className="fw-semibold">Prénom</Form.Label>
                <Form.Control
                  name="prenom"
                  value={formData.prenom}
                  onChange={handleChange}
                />
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Email *</Form.Label>
              <Form.Control
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Mot de passe *</Form.Label>
              <Form.Control
                type="password"
                name="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">
                Confirmer le mot de passe *
              </Form.Label>
              <Form.Control
                type="password"
                name="confirmPassword"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
              />
            </Form.Group>

            <Button
              type="submit"
              className="btn-gourmand w-100 py-2"
              disabled={loading}
            >
              {loading ? "Inscription..." : "S'inscrire"}
            </Button>
          </Form>

          <hr className="my-4" />
          <p className="text-center small mb-0">
            Déjà inscrit ?{" "}
            <Link to="/login" className="fw-bold" style={{ color: "#6b1d2f" }}>
              Se connecter
            </Link>
          </p>
        </Card>
      </Container>
      <Footer />
    </>
  );
}
