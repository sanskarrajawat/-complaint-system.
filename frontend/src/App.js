// Application route configuration for login, registration, and dashboard screens.
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from "react-router-dom";

// Same-folder imports
import Home from "./Home";
import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard";
import Settings from "./Settings";

function AccessDenied() {
  const location = useLocation();

  return (
    <div className="auth-page access-denied-page">
      <div className="access-denied-card">
        <p className="access-denied-kicker">Restricted Area</p>
        <h1>Access Denied</h1>
        <p>
          You do not have permission to access <strong>{location.pathname}</strong>.
        </p>
        <div className="access-denied-actions">
          <Link className="denied-link" to="/dashboard">Go to Dashboard</Link>
          <Link className="denied-link secondary" to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
}

// Root component that maps URL paths to page components.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;