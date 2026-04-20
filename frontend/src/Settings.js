import React, { useMemo, useState } from "react";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";
import { Download, RefreshCcw, Save, ShieldCheck, ArrowLeft, LogOut, Database } from "lucide-react";
import "./App.css";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

function Settings() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const [name, setName] = useState(localStorage.getItem("userName") || "Admin");
  const [defaultStatus, setDefaultStatus] = useState(localStorage.getItem("gh-admin-default-status") || "");
  const [dateMode, setDateMode] = useState(localStorage.getItem("gh-admin-default-date-mode") || "today");

  const [loadingCount, setLoadingCount] = useState(false);
  const [totalCount, setTotalCount] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const today = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, []);

  if (!token || role !== "admin") {
    return <Navigate to="/access-denied" replace />;
  }

  const buildParams = (page = 1, limit = 100) => {
    const params = { page, limit };
    if (defaultStatus) {
      params.status = defaultStatus;
    }
    if (dateMode === "today") {
      params.date = today;
    }
    return params;
  };

  const savePreferences = () => {
    localStorage.setItem("userName", name.trim() || "Admin");
    localStorage.setItem("gh-admin-default-status", defaultStatus);
    localStorage.setItem("gh-admin-default-date-mode", dateMode);
    setMessage("Settings saved successfully.");
    setError("");
  };

  const resetPreferences = () => {
    setName("Admin");
    setDefaultStatus("");
    setDateMode("today");
    localStorage.setItem("userName", "Admin");
    localStorage.removeItem("gh-admin-default-status");
    localStorage.setItem("gh-admin-default-date-mode", "today");
    setMessage("Settings reset to default.");
    setError("");
  };

  const fetchComplaintCount = async () => {
    try {
      setLoadingCount(true);
      setError("");
      const res = await axios.get(`${API_BASE_URL}/api/complaints`, {
        headers: { Authorization: token },
        params: buildParams(1, 1),
      });
      setTotalCount(res.data?.pagination?.total ?? 0);
      setMessage("Backend connection is working.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to connect to backend.");
      setMessage("");
    } finally {
      setLoadingCount(false);
    }
  };

  const escapeCsv = (value) => {
    const raw = value == null ? "" : String(value);
    return `"${raw.replace(/"/g, '""')}"`;
  };

  const exportComplaintsCsv = async () => {
    try {
      setExporting(true);
      setError("");
      setMessage("");

      let page = 1;
      let totalPages = 1;
      const rows = [];

      while (page <= totalPages) {
        const res = await axios.get(`${API_BASE_URL}/api/complaints`, {
          headers: { Authorization: token },
          params: buildParams(page, 100),
        });

        const pageRows = res.data?.complaints || [];
        rows.push(...pageRows);
        totalPages = res.data?.pagination?.totalPages || 1;
        page += 1;
      }

      const header = ["Title", "Description", "Status", "User Name", "User Email", "Created At"];
      const csv = [
        header.join(","),
        ...rows.map((item) => [
          escapeCsv(item.title),
          escapeCsv(item.description),
          escapeCsv(item.status),
          escapeCsv(item.user?.name || ""),
          escapeCsv(item.user?.email || ""),
          escapeCsv(item.createdAt ? new Date(item.createdAt).toLocaleString() : ""),
        ].join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `complaints-export-${today}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      setMessage(`Export complete. ${rows.length} complaints downloaded.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to export complaints.");
    } finally {
      setExporting(false);
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/", { replace: true });
  };

  return (
    <div className="auth-page admin-settings-page">
      <div className="admin-settings-shell">
        <div className="admin-settings-head">
          <button className="secondary-btn" onClick={() => navigate("/admin/dashboard")}> 
            <ArrowLeft size={15} /> Back to Dashboard
          </button>
          <h1>Admin Settings</h1>
          <p>Manage account preferences and operational tools from one place.</p>
        </div>

        {error && <p className="message error">{error}</p>}
        {message && <p className="message success">{message}</p>}

        <div className="admin-settings-grid">
          <section className="admin-settings-card">
            <h3><ShieldCheck size={16} /> Account</h3>
            <label htmlFor="display-name">Display Name</label>
            <input
              id="display-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Admin"
            />
          </section>

          <section className="admin-settings-card">
            <h3><Database size={16} /> Default Dashboard Filters</h3>
            <label htmlFor="default-status">Default Status</label>
            <select
              id="default-status"
              value={defaultStatus}
              onChange={(e) => setDefaultStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <label htmlFor="default-date-mode">Default Date</label>
            <select
              id="default-date-mode"
              value={dateMode}
              onChange={(e) => setDateMode(e.target.value)}
            >
              <option value="today">Today</option>
              <option value="none">No Date Filter</option>
            </select>
          </section>

          <section className="admin-settings-card">
            <h3><RefreshCcw size={16} /> System Check</h3>
            <p className="admin-settings-help">Check backend API and see current complaint count with your default filters.</p>
            <button onClick={fetchComplaintCount} disabled={loadingCount}>
              {loadingCount ? "Checking..." : "Run Backend Check"}
            </button>
            {totalCount !== null && (
              <p className="admin-settings-meta">Visible complaints with current defaults: {totalCount}</p>
            )}
          </section>

          <section className="admin-settings-card">
            <h3><Download size={16} /> Export</h3>
            <p className="admin-settings-help">Download complaints as CSV using current default filters.</p>
            <button onClick={exportComplaintsCsv} disabled={exporting}>
              {exporting ? "Exporting..." : "Export Complaints CSV"}
            </button>
          </section>
        </div>

        <div className="admin-settings-actions">
          <button onClick={savePreferences}><Save size={16} /> Save Settings</button>
          <button className="secondary-btn" onClick={resetPreferences}>Reset Defaults</button>
          <button className="secondary-btn danger" onClick={logout}><LogOut size={16} /> Logout</button>
        </div>
      </div>
    </div>
  );
}

export default Settings;
