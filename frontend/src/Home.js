import React from "react";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, ShieldCheck, School, Settings2, ArrowRight } from "lucide-react";
import "./App.css";

// ── Inline dashboard preview (replaces broken SVG) ───────────────────────────
function DashboardPreview() {
  const rows = [
    { title: "Hostel Room Light Flickering", status: "pending",     date: "Apr 14" },
    { title: "Classroom Projector Not Working", status: "in-progress", date: "Apr 13" },
    { title: "Wi-Fi Outage in Block C",        status: "resolved",  date: "Apr 12" },
    { title: "Broken Chair in Lab 3",          status: "pending",   date: "Apr 11" },
  ];

  return (
    <div className="hero-dashboard-preview">
      {/* fake browser chrome */}
      <div className="hero-preview-topbar">
        <div className="hero-preview-dot" />
        <div className="hero-preview-dot" />
        <div className="hero-preview-dot" />
        <div className="hero-preview-url">grievancehub.campus / admin / dashboard</div>
      </div>

      {/* KPI row */}
      <div className="hero-stat-grid">
        <div className="hero-stat-card">
          <span className="hero-stat-label">Total</span>
          <span className="hero-stat-value">142</span>
        </div>
        <div className="hero-stat-card">
          <span className="hero-stat-label">Pending</span>
          <span className="hero-stat-value" style={{ color: "#F59E0B" }}>38</span>
        </div>
        <div className="hero-stat-card">
          <span className="hero-stat-label">Resolved</span>
          <span className="hero-stat-value" style={{ color: "#22C55E" }}>97</span>
        </div>
      </div>

      {/* Complaint rows */}
      <div className="hero-complaint-list">
        {rows.map((r, i) => (
          <div key={i} className="hero-complaint-row">
            <span className="hero-complaint-title">{r.title}</span>
            <span className={`status-chip status-${r.status}`}>{r.status}</span>
            <span className="hero-complaint-date">{r.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Feature cards data ────────────────────────────────────────────────────────
const features = [
  {
    icon: School,
    title: "Student Portal",
    desc: "Submit hostel, classroom, lab, library, or transport issues with optional image evidence.",
  },
  {
    icon: ShieldCheck,
    title: "Admin Control Room",
    desc: "Filter by date and status, view student identity, and close complaints from a central dashboard.",
  },
  {
    icon: LayoutDashboard,
    title: "Campus Modules",
    desc: "Hostel, IT/network, sanitation, electrical, and maintenance — all in one system.",
  },
  {
    icon: Settings2,
    title: "Security & Reliability",
    desc: "JWT authentication, role-based access, validated inputs, and production-ready APIs.",
  },
];

// ── Main Component ────────────────────────────────────────────────────────────
function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-page full-home-page">
      {/* ── NAV ── */}
      <header className="full-home-nav">
        <div className="home-brand-wrap">
          <div className="home-brand">GrievanceHub</div>
          <p className="home-brand-subtitle">Report Issues. Track Status. Get Resolved.</p>
        </div>
        <nav className="home-nav-links">
          <a href="#features">Features</a>
          <a href="#workflow">How It Works</a>
          <a href="#contact">Contact</a>
        </nav>
        <button className="home-nav-btn" onClick={() => navigate("/register")}>
          Create Account
        </button>
      </header>

      {/* ── HERO ── */}
      <section className="full-hero-section">
        <div className="full-hero-copy">
          <p className="home-tag">Campus Complaint Management</p>
          <h1>
            The smarter way to manage campus issues
            <span className="home-heading-accent">for students &amp; admins</span>
          </h1>
          <p className="home-description">
            A role-based platform for colleges to track hostel, classroom, transport, network,
            and maintenance complaints — with photo evidence and real-time status updates.
          </p>
          <div className="home-actions">
            <button className="home-btn primary" onClick={() => navigate("/login")}>
              Sign In <ArrowRight size={16} />
            </button>
            <button className="home-btn secondary" onClick={() => navigate("/register")}>
              Create Account
            </button>
          </div>
        </div>

        <div className="full-hero-visual">
          <DashboardPreview />
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="full-home-info-section">
        {features.map((f) => (
          <article key={f.title} className="home-info-card">
            <div className="home-info-card-icon">{(() => {
              const Icon = f.icon;
              return <Icon size={18} />;
            })()}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </article>
        ))}
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="workflow" className="full-home-workflow">
        <h2>How It Works</h2>
        <div className="workflow-grid">
          <div className="workflow-step">
            <span>1</span>
            <h4>Submit</h4>
            <p>Student raises a complaint with location details and optional image evidence.</p>
          </div>
          <div className="workflow-step">
            <span>2</span>
            <h4>Review</h4>
            <p>Campus admin reviews complaint with student info, date, and complete context.</p>
          </div>
          <div className="workflow-step">
            <span>3</span>
            <h4>Resolve</h4>
            <p>Complaint moves from in-progress to resolved with transparent live updates.</p>
          </div>
        </div>
      </section>

      {/* ── CONTACT ── */}
      <section id="contact" className="full-home-workflow full-home-contact" style={{ marginTop: 24 }}>
        <h2>Contact</h2>
        <div className="workflow-grid">
          <div className="workflow-step">
            <span>✉</span>
            <h4>Email Support</h4>
            <p>support@grievancehub.local</p>
          </div>
          <div className="workflow-step">
            <span>☎</span>
            <h4>Help Desk</h4>
            <p>+91 90000 00000 (Mon–Sat, 9 AM–7 PM)</p>
          </div>
          <div className="workflow-step">
            <span>🏢</span>
            <h4>Office</h4>
            <p>City Operations Center, Complaint Resolution Wing</p>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="full-home-footer">
        <p>© 2026 GrievanceHub — Campus Complaint System</p>
        <p>Built with React, Node.js, Express &amp; MongoDB</p>
      </footer>
    </div>
  );
}

export default Home;