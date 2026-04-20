// User registration screen for creating standard user accounts.
import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./App.css";

// Renders registration form and handles account creation request.
function Register() {
  const navigate = useNavigate();
  const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const getFriendlyErrorMessage = (err, fallbackMessage) => {
    if (err.code === "ERR_NETWORK") {
      return "Cannot connect to server. Start backend on port 5000.";
    }
    return err.response?.data?.message || fallbackMessage;
  };

  // Validates input and sends registration request to backend.
  const handleRegister = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      setErrorMessage("Please fill all fields");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      await axios.post(`${API_BASE_URL}/api/auth/register`, {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      navigate("/login", {
        state: { notice: "Registered successfully. Please sign in." },
      });
    } catch (err) {
      console.log(err);
      setErrorMessage(getFriendlyErrorMessage(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleRegister();
  };

  return (
    <div className="auth-page login-page register-page">
      <div className="login-shell">
        {/* ── Left info panel ── */}
        <aside className="login-info-panel">
          <p className="home-tag">College Onboarding</p>
          <h1>Create your campus account</h1>
          <p>
            Register once to raise complaints for hostel, classroom, transport,
            internet and maintenance issues with clear status tracking.
          </p>
          <ul>
            <li>Role-based grievance workflow</li>
            <li>Photo evidence support</li>
            <li>Transparent status updates</li>
            <li>JWT-secured authentication</li>
          </ul>
        </aside>

        {/* ── Right form panel ── */}
        <section className="card auth-card login-form-panel">
          <h2>Create Account</h2>
          <p className="helper-text auth-subtitle">
            New accounts are created with user role.
          </p>

          {errorMessage && <p className="message error">{errorMessage}</p>}

          <div>
            <label className="field-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              placeholder="John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              onKeyDown={handleKeyDown}
              autoComplete="name"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              placeholder="you@campus.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onKeyDown={handleKeyDown}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              placeholder="Create a password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              onKeyDown={handleKeyDown}
              autoComplete="new-password"
            />
          </div>

          <button onClick={handleRegister} disabled={loading}>
            {loading ? "Creating Account…" : "Create Account"}
          </button>

          <div className="auth-links-row">
            <span className="link-text" onClick={() => navigate("/login")}>
              Already have an account? Sign In
            </span>
            <span className="link-text" onClick={() => navigate("/")}>
              Back to Home
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Register;