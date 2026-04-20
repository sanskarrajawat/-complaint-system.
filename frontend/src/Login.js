// Unified login screen with backend-driven role-based access control.
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, LogIn } from "lucide-react";
import "./App.css";

// Renders login UI and manages authentication flow.
function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const getFriendlyErrorMessage = (err, fallbackMessage) => {
    if (err.code === "ERR_NETWORK") {
      return "Cannot connect to server. Start backend on port 5000.";
    }
    return err.response?.data?.message || fallbackMessage;
  };

  useEffect(() => {
    // Always clear old session when login screen opens
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userName");

    const notice = location.state?.notice;
    if (notice) {
      setSuccessMessage(notice);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Submits credentials and routes user to dashboard on successful auth.
  const handleLogin = async () => {
    if (!form.email.trim() || !form.password.trim()) {
      setErrorMessage("Email and password are required");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");
      setSuccessMessage("");
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: form.email.trim(),
        password: form.password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("userName", res.data.name || "");
      sessionStorage.setItem(
        "gh-toast",
        JSON.stringify({ type: "success", message: "Login successful" })
      );

      navigate(res.data.role === "admin" ? "/admin/dashboard" : "/dashboard");
    } catch (err) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("userName");
      setErrorMessage(getFriendlyErrorMessage(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="auth-page login-page login-page-full glass-login-page">
      <section className="glass-login-card">
        {/* Brand & tag */}
        <div className="glass-login-topline">
          <span className="glass-login-brand">
            <ShieldCheck size={16} /> GrievanceHub
          </span>
          <span className="glass-login-tag">RBAC Secure Access</span>
        </div>

        <h1>Sign In</h1>
        <p className="glass-login-copy">
          One login for students and admins. The backend validates your credentials,
          detects your role, and sends you to the right dashboard.
        </p>

        <div className="glass-badge-row">
          <span>Single Login</span>
          <span>Backend Role Check</span>
          <span>JWT Protected</span>
        </div>

        {errorMessage && <p className="message error">{errorMessage}</p>}
  {successMessage && <p className="message success">{successMessage}</p>}

        <div className="glass-input-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            placeholder="you@campus.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            onKeyDown={handleKeyDown}
            autoComplete="email"
          />
        </div>

        <div className="glass-input-group">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            placeholder="Your password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            onKeyDown={handleKeyDown}
            autoComplete="current-password"
          />
        </div>

        <button
          className="glass-login-btn"
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? "Signing in…" : <><LogIn size={16} /> Sign In</>}
        </button>

        <p className="glass-login-note">
          After login, admins go to <strong>/admin/dashboard</strong> and users go to <strong>/dashboard</strong>.
        </p>

        <div className="glass-login-links">
          <span className="link-text" onClick={() => navigate("/register")}>
            Create Account
          </span>
          <span className="link-text" onClick={() => navigate("/")}>
            Back to Home
          </span>
        </div>
      </section>
    </div>
  );
}

export default Login;