// Page de connexion utilisateur (POST /api/auth/login)
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";

import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  // Envoyer les identifiants à l'API et rediriger selon le rôle
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.user.role === "administrateur" || data.user.role === "gestionnaire") {
        navigate("/admin");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.userMessage || "Email ou mot de passe incorrect.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <NavBar />
      <Container className="py-5" style={{ maxWidth: "460px" }}>
        <Card className="border-0 shadow-sm p-4">
          <h2 className="fw-bold text-center mb-1" style={{ color: "#17102c" }}>
            Connexion
          </h2>
          <p className="text-muted text-center small mb-4">
            Accédez à votre compte LivresGourmands.net
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Adresse email</Form.Label>
              <Form.Control
                type="email"
                required
                placeholder="ex: admin@livresgourmands.net"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Mot de passe</Form.Label>
              <Form.Control
                type="password"
                required
                placeholder="Votre mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Form.Group>

            <Button
              type="submit"
              className="btn-gourmand w-100 py-2"
              disabled={loading}
            >
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </Form>

          <hr className="my-4" />
          <p className="text-center small mb-0">
            Pas encore de compte ?{" "}
            <Link to="/register" className="fw-bold" style={{ color: "#6b1d2f" }}>
              Créer un compte
            </Link>
          </p>
        </Card>
      </Container>
      <Footer />
    </>
  );
}
