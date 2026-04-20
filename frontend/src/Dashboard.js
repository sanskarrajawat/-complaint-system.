// Dashboard screen for user/admin complaint workflows, status tracking, photo upload.
// Sections below are grouped by page area for easier maintenance.
import React, { useEffect, useState, useCallback, useRef } from "react";
import "./App.css";
import axios from "axios";
import {
  LayoutDashboard,
  MessageSquareText,
  Settings2,
  ShieldCheck,
  Search,
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Clock3,
  PlusCircle,
  Camera,
  ListChecks,
  LogOut,
} from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

function getLocalDateInputValue(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ─── helper ──────────────────────────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getComplaintTimeline(complaint) {
  const submittedAt = complaint?.createdAt || "";
  const progressedAt =
    complaint?.status === "in-progress" || complaint?.status === "resolved"
      ? complaint?.updatedAt || ""
      : "";
  const resolvedAt = complaint?.status === "resolved" ? complaint?.updatedAt || "" : "";

  return [
    {
      key: "submitted",
      label: "Submitted",
      done: true,
      timestamp: submittedAt ? formatDate(submittedAt) : "--",
    },
    {
      key: "in-progress",
      label: "In Progress",
      done: complaint?.status === "in-progress" || complaint?.status === "resolved",
      timestamp: progressedAt ? formatDate(progressedAt) : "--",
    },
    {
      key: "resolved",
      label: "Resolved",
      done: complaint?.status === "resolved",
      timestamp: resolvedAt ? formatDate(resolvedAt) : "--",
    },
  ];
}

// ─── IMAGE MODAL ─────────────────────────────────────────────────────────────
function ImageModal({ src, onClose }) {
  if (!src) return null;
  return (
    <div className="img-modal-overlay" onClick={onClose}>
      <img
        src={src}
        alt="Full size complaint"
        className="img-modal-full"
        onClick={(e) => e.stopPropagation()}
      />
      <button className="img-modal-close" onClick={onClose}>✕</button>
    </div>
  );
}

function CameraCaptureModal({ isOpen, error, videoRef, onCapture, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="camera-modal-overlay" onClick={onClose}>
      <div className="camera-modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>Capture Photo</h3>
        {error ? (
          <p className="message error">{error}</p>
        ) : (
          <video ref={videoRef} className="camera-live-video" autoPlay playsInline muted />
        )}

        <div className="camera-modal-actions">
          {!error && (
            <button type="button" onClick={onCapture}>Capture</button>
          )}
          <button type="button" className="secondary-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function Toast({ toast, onClose }) {
  if (!toast) return null;

  return (
    <div className={`app-toast app-toast-${toast.type}`}>
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={onClose}>✕</button>
    </div>
  );
}

function SidebarNav({ active, onNavigate, items }) {
  return (
    <nav className="sidebar-nav" aria-label="Dashboard navigation">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            className={`sidebar-nav-item ${active === item.id ? "active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            <Icon size={16} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-line w-40" />
      <div className="skeleton-line w-72" />
      <div className="skeleton-line w-full h-36" />
      <div className="skeleton-line w-28" />
      <div className="skeleton-actions">
        <div className="skeleton-line w-full h-10" />
        <div className="skeleton-line w-full h-10" />
      </div>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon, actionLabel, onAction }) {
  return (
    <div className="empty-state-card">
      <div className="empty-state-icon"><Icon size={22} /></div>
      <h4>{title}</h4>
      <p>{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
function Dashboard() {
  const [token] = useState(localStorage.getItem("token"));
  const [role]  = useState(localStorage.getItem("role"));
  const [userName] = useState(localStorage.getItem("userName") || "");

  // ── state ──
  const [complaints, setComplaints]     = useState([]);
  const [pagination, setPagination]     = useState(null); // { total, page, limit, totalPages }
  const [currentPage, setCurrentPage]   = useState(1);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  const [adminStatusFilter, setAdminStatusFilter] = useState(
    () => localStorage.getItem("gh-admin-default-status") || ""
  );
  const [adminDateFilter, setAdminDateFilter] = useState(() => {
    const storedMode = localStorage.getItem("gh-admin-default-date-mode");
    return storedMode === "none" ? "" : getLocalDateInputValue();
  });
  const [adminSearchInput, setAdminSearchInput] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [settingsChecking, setSettingsChecking] = useState(false);
  const [isSettingsDrawerOpen, setIsSettingsDrawerOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState("Unknown");
  const [lastRefreshAt, setLastRefreshAt] = useState("");

  const [errorMessage, setErrorMessage]   = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting]       = useState(false);
  const [toast, setToast] = useState(null);
  const [activeNav, setActiveNav] = useState("dashboard-overview");

  const [formErrors, setFormErrors] = useState({ title: "", description: "" });
  const [form, setForm] = useState({ title: "", description: "" });

  // Photo upload state
  const [selectedImage, setSelectedImage] = useState(null); // File object
  const [previewUrl, setPreviewUrl]       = useState(null); // ObjectURL
  const cameraInputRef  = useRef(null);
  const galleryInputRef = useRef(null);

  // Edit state
  const [editingComplaintId, setEditingComplaintId] = useState("");
  const [editForm, setEditForm] = useState({ title: "", description: "" });

  // Full-size image modal
  const [modalImageSrc, setModalImageSrc] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraStream, setCameraStream] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const dashboardSectionRef = useRef(null);
  const complaintsSectionRef = useRef(null);
  const settingsSectionRef = useRef(null);

  // ── fetch ──
  const fetchComplaints = useCallback(async (page = 1, overrides = {}) => {
    try {
      setLoadingComplaints(true);
      setErrorMessage("");

      const nextStatus = overrides.status ?? adminStatusFilter;
      const nextDate = overrides.date ?? adminDateFilter;
      const nextSearch = overrides.search ?? adminSearch;

      const res = await axios.get(`${API_BASE_URL}/api/complaints`, {
        headers: { Authorization: token },
        params: role === "admin"
          ? {
              page,
              limit: 20,
              ...(nextStatus ? { status: nextStatus } : {}),
              ...(nextDate ? { date: nextDate } : {}),
              ...(nextSearch ? { search: nextSearch } : {}),
            }
          : {},
      });
      // API now returns { complaints, pagination }
      const data = res.data;
      if (data && Array.isArray(data.complaints)) {
        setComplaints(data.complaints);
        setPagination(data.pagination);
      } else if (Array.isArray(data)) {
        // backwards compat
        setComplaints(data);
        setPagination(null);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        window.location.href = "/login";
        return;
      }
      setErrorMessage(err.response?.data?.message || "Failed to load complaints");
    } finally {
      setLoadingComplaints(false);
    }
  }, [token, role, adminStatusFilter, adminDateFilter, adminSearch]);

  useEffect(() => {
    if (token) fetchComplaints(currentPage);
  }, [token, fetchComplaints, currentPage]);

  useEffect(() => {
    const storedToast = sessionStorage.getItem("gh-toast");
    if (storedToast) {
      try {
        setToast(JSON.parse(storedToast));
      } catch {
        setToast({ type: "success", message: "Login successful" });
      }
      sessionStorage.removeItem("gh-toast");
    }
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isSettingsDrawerOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsSettingsDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSettingsDrawerOpen]);

  const applyAdminSearch = () => {
    const trimmedSearch = adminSearchInput.trim();
    setAdminSearch(trimmedSearch);
    // Search should scan complaints across all dates, not only today's filter.
    setAdminDateFilter("");
    setCurrentPage(1);
    fetchComplaints(1, { search: trimmedSearch, date: "" });
  };

  const clearAdminFilters = () => {
    setAdminStatusFilter("");
    const today = getLocalDateInputValue();
    setAdminDateFilter(today);
    setAdminSearchInput("");
    setAdminSearch("");
    setCurrentPage(1);
    fetchComplaints(1, { status: "", date: today, search: "" });
  };

  const applyTodayFilter = () => {
    const today = getLocalDateInputValue();
    setAdminDateFilter(today);
    setCurrentPage(1);
    fetchComplaints(1, { date: today });
  };

  const shiftAdminDate = (dayOffset) => {
    const baseDate = adminDateFilter ? new Date(`${adminDateFilter}T00:00:00`) : new Date();
    baseDate.setDate(baseDate.getDate() + dayOffset);
    const nextDate = getLocalDateInputValue(baseDate);
    setAdminDateFilter(nextDate);
    setCurrentPage(1);
    fetchComplaints(1, { date: nextDate });
  };

  // ── image pick helpers ──
  const handleImageFile = (file) => {
    if (!file) return;
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setSelectedImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const stopCameraStream = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  }, [cameraStream]);

  const closeCameraModal = useCallback(() => {
    setCameraOpen(false);
    setCameraError("");
    stopCameraStream();
  }, [stopCameraStream]);

  const openCameraCapture = async () => {
    setCameraError("");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      setCameraStream(stream);
      setCameraOpen(true);
    } catch (err) {
      setCameraError("Camera access blocked. Allow camera permission or use file upload.");
      setCameraOpen(true);
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: "image/jpeg" });
      handleImageFile(file);
      closeCameraModal();
    }, "image/jpeg", 0.9);
  };

  useEffect(() => {
    if (cameraOpen && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraOpen, cameraStream]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // ── create complaint ──
  const createComplaint = async () => {
    const trimmedTitle       = form.title.trim();
    const trimmedDescription = form.description.trim();

    const nextErrors = { title: "", description: "" };
    if (!trimmedTitle)               nextErrors.title       = "Title is required";
    else if (trimmedTitle.length < 3) nextErrors.title       = "Title should be at least 3 characters";
    if (!trimmedDescription)          nextErrors.description = "Description is required";
    else if (trimmedDescription.length < 5) nextErrors.description = "Description should be at least 5 characters";

    if (nextErrors.title || nextErrors.description) {
      setFormErrors(nextErrors);
      setErrorMessage("");
      setSuccessMessage("");
      return;
    }

    try {
      setSubmitting(true);
      setFormErrors({ title: "", description: "" });
      setErrorMessage("");

      // Build FormData so we can attach an optional image
      const formData = new FormData();
      formData.append("title", trimmedTitle);
      formData.append("description", trimmedDescription);
      if (selectedImage) formData.append("image", selectedImage);

      await axios.post(`${API_BASE_URL}/api/complaints`, formData, {
        headers: {
          Authorization: token,
          "Content-Type": "multipart/form-data",
        },
      });

      setForm({ title: "", description: "" });
      clearImage();
      setSuccessMessage("Request submitted! Track status below in My Requests.");
      setToast({ type: "success", message: "Complaint submitted" });
      fetchComplaints(1);
    } catch (err) {
      setSuccessMessage("");
      setErrorMessage(err.response?.data?.message || "Error while submitting complaint");
    } finally {
      setSubmitting(false);
    }
  };

  // ── update status (admin) ──
  const updateStatus = async (id, status) => {
    try {
      setErrorMessage("");
      await axios.put(
        `${API_BASE_URL}/api/complaints/${id}`,
        { status },
        { headers: { Authorization: token } }
      );
      setToast({
        type: "success",
        message: status === "resolved" ? "Complaint marked as Resolved" : "Complaint marked In Progress",
      });
      fetchComplaints(currentPage);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Failed to update status");
      setToast({ type: "error", message: "Status update failed" });
    }
  };

  // ── edit helpers (user) ──
  const startEditComplaint = (complaint) => {
    setEditingComplaintId(complaint._id);
    setEditForm({ title: complaint.title, description: complaint.description });
    setErrorMessage("");
    setSuccessMessage("");
  };

  const cancelEditComplaint = () => {
    setEditingComplaintId("");
    setEditForm({ title: "", description: "" });
  };

  const saveEditedComplaint = async (id) => {
    const trimmedTitle       = editForm.title.trim();
    const trimmedDescription = editForm.description.trim();

    if (!trimmedTitle || !trimmedDescription) {
      setErrorMessage("Title and description are required");
      setSuccessMessage("");
      return;
    }

    if (trimmedTitle.length < 3 || trimmedDescription.length < 5) {
      setErrorMessage("Please provide a longer title and description");
      setSuccessMessage("");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage("");
      await axios.patch(
        `${API_BASE_URL}/api/complaints/${id}/content`,
        { title: trimmedTitle, description: trimmedDescription },
        { headers: { Authorization: token } }
      );
      setEditingComplaintId("");
      setEditForm({ title: "", description: "" });
      setSuccessMessage("Complaint updated successfully");
      fetchComplaints(1);
    } catch (err) {
      setSuccessMessage("");
      setErrorMessage(err.response?.data?.message || "Failed to update complaint");
    } finally {
      setSubmitting(false);
    }
  };

  // ── logout ──
  const logout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const navigateSection = (sectionId) => {
    setActiveNav(sectionId);

    if (isAdmin && sectionId === "settings-panel") {
      setSettingsMessage("");
      setSettingsError("");
      setIsSettingsDrawerOpen(true);
      return;
    }

    if (isSettingsDrawerOpen) {
      setIsSettingsDrawerOpen(false);
    }

    const node = {
      "dashboard-overview": dashboardSectionRef.current,
      "complaint-list": complaintsSectionRef.current,
      "settings-panel": settingsSectionRef.current,
    }[sectionId] || document.getElementById(sectionId);
    if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ── pagination helpers ──
  const goToPage = (p) => {
    setCurrentPage(p);
  };

  // ── admin settings tools ──
  const saveCurrentFiltersAsDefault = () => {
    localStorage.setItem("gh-admin-default-status", adminStatusFilter || "");
    localStorage.setItem("gh-admin-default-date-mode", adminDateFilter ? "today" : "none");
    setSettingsError("");
    setSettingsMessage("Current filters saved as default.");
  };

  const clearSavedDefaults = () => {
    localStorage.removeItem("gh-admin-default-status");
    localStorage.setItem("gh-admin-default-date-mode", "today");
    setSettingsError("");
    setSettingsMessage("Saved defaults cleared.");
  };

  const applySavedDefaultsNow = () => {
    const savedStatus = localStorage.getItem("gh-admin-default-status") || "";
    const savedDateMode = localStorage.getItem("gh-admin-default-date-mode") || "today";
    const nextDate = savedDateMode === "none" ? "" : getLocalDateInputValue();

    setAdminStatusFilter(savedStatus);
    setAdminDateFilter(nextDate);
    setCurrentPage(1);
    fetchComplaints(1, { status: savedStatus, date: nextDate });

    setSettingsError("");
    setSettingsMessage("Saved defaults applied to complaint list.");
  };

  const runBackendHealthCheck = async () => {
    try {
      setSettingsChecking(true);
      setSettingsError("");
      setSettingsMessage("");

      const res = await axios.get(`${API_BASE_URL}/api/complaints`, {
        headers: { Authorization: token },
        params: {
          page: 1,
          limit: 1,
          ...(adminStatusFilter ? { status: adminStatusFilter } : {}),
          ...(adminDateFilter ? { date: adminDateFilter } : {}),
          ...(adminSearch ? { search: adminSearch } : {}),
        },
      });

      const total = res.data?.pagination?.total ?? 0;
      setBackendStatus("Healthy");
      setSettingsMessage(`Backend connected. ${total} complaint(s) match current filters.`);
    } catch (err) {
      setBackendStatus("Issue detected");
      setSettingsError(err.response?.data?.message || "Backend check failed");
    } finally {
      setSettingsChecking(false);
    }
  };

  const refreshAdminData = async () => {
    setSettingsError("");
    setSettingsMessage("");
    setCurrentPage(1);
    await fetchComplaints(1);
    setLastRefreshAt(new Date().toLocaleString());
    setSettingsMessage("Complaint data refreshed.");
  };

  const closeSettingsDrawer = () => {
    setIsSettingsDrawerOpen(false);
    setActiveNav("dashboard-overview");
  };

  // ── guard ──
  if (!token) return <h2>Login first from the Home page</h2>;

  const isAdmin = role === "admin";

  const pendingCount = complaints.filter((c) => c.status === "pending").length;
  const inProgressCount = complaints.filter((c) => c.status === "in-progress").length;
  const resolvedCount = complaints.filter((c) => c.status === "resolved").length;
  const resolutionRate = complaints.length
    ? Math.round((resolvedCount / complaints.length) * 100)
    : 0;
  const analyticsTotal = pagination?.total ?? complaints.length;
  const analyticsResolvedRate = analyticsTotal ? Math.round((resolvedCount / analyticsTotal) * 100) : 0;
  const analyticsPendingRate = analyticsTotal ? 100 - analyticsResolvedRate : 0;

  if (!isAdmin) {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <ImageModal src={modalImageSrc} onClose={() => setModalImageSrc(null)} />
        <CameraCaptureModal
          isOpen={cameraOpen}
          error={cameraError}
          videoRef={videoRef}
          onCapture={captureFromCamera}
          onClose={closeCameraModal}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {/* User Dashboard Page */}
        <div className="user-dashboard-page">
          <div className="user-dashboard-shell">
            {/* User Sidebar */}
            <aside className="user-dashboard-sidebar">
              <div className="user-profile-head">
                <div className="user-avatar-lg">{(userName || "U").charAt(0).toUpperCase()}</div>
                <h3>{userName || "User"}</h3>
                <p>Complaint Portal</p>
                  <span className="role-badge role-badge-user"><ShieldCheck size={12} /> User</span>
              </div>

              <SidebarNav
                active={activeNav}
                onNavigate={navigateSection}
                items={[
                  { id: "dashboard-overview", label: "Dashboard", icon: LayoutDashboard },
                  { id: "complaint-list", label: "Complaints", icon: MessageSquareText },
                ]}
              />

              <div className="user-stat-list">
                <div className="user-stat-card">
                  <ListChecks size={14} />
                  <span>Total</span>
                  <strong>{complaints.length}</strong>
                </div>
                <div className="user-stat-card">
                  <Clock3 size={14} />
                  <span>Active</span>
                  <strong>{pendingCount + inProgressCount}</strong>
                </div>
                <div className="user-stat-card">
                  <CheckCircle2 size={14} />
                  <span>Resolved</span>
                  <strong>{resolvedCount}</strong>
                </div>
                <div className="user-stat-card">
                  <span>Resolution Rate</span>
                  <strong>{resolutionRate}%</strong>
                </div>
              </div>

              <div className="user-side-media">
                <img
                  src="/assets/help-center.svg"
                  alt="Customer support assistance"
                />
                <p>Need urgent support? Add clear photos for faster handling.</p>
              </div>

              <button className="user-logout-btn" onClick={logout}><LogOut size={14} /> Logout</button>
            </aside>

            {/* User Main Content */}
            <section className="user-dashboard-main" id="dashboard-overview" ref={dashboardSectionRef}>
              <div className="user-main-head">
                <div>
                  <h2>Hello {userName || "there"}</h2>
                  <p>Submit complaints and track progress in real time.</p>
                </div>
                <div className="user-head-meta">
                  <span className="role-badge role-badge-user"><ShieldCheck size={12} /> User</span>
                  <span className="user-date-chip">{new Date().toLocaleDateString()}</span>
                </div>
              </div>

              {errorMessage && <p className="message error">{errorMessage}</p>}
              {successMessage && <p className="message success">{successMessage}</p>}

              {/* Complaint Form and Requests */}
              <div className="user-dashboard-stack">
                <div className="admin-panel user-panel" id="settings-panel" ref={settingsSectionRef}>
                  <div className="section-header-row">
                    <h3 className="section-title">Create Complaint</h3>
                    <span className="total-badge">User form</span>
                  </div>

                  <input
                    placeholder="Problem Title"
                    value={form.title}
                    onChange={(e) => {
                      setForm({ ...form, title: e.target.value });
                      if (formErrors.title) setFormErrors((p) => ({ ...p, title: "" }));
                    }}
                  />
                  {formErrors.title && <p className="field-error">{formErrors.title}</p>}

                  <textarea
                    placeholder="Describe your problem in detail"
                    value={form.description}
                    onChange={(e) => {
                      setForm({ ...form, description: e.target.value });
                      if (formErrors.description) setFormErrors((p) => ({ ...p, description: "" }));
                    }}
                    rows={4}
                  />
                  {formErrors.description && <p className="field-error">{formErrors.description}</p>}

                  <div className="photo-upload-section">
                    <p className="photo-label">Attach Photo (optional)</p>
                    <div className="photo-btn-row">
                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        style={{ display: "none" }}
                        onChange={(e) => handleImageFile(e.target.files[0])}
                      />
                      <button type="button" className="photo-btn" onClick={openCameraCapture}>
                        <Camera size={16} />
                        Open Camera
                      </button>

                      <input
                        ref={galleryInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) => handleImageFile(e.target.files[0])}
                      />
                      <button
                        type="button"
                        className="photo-btn secondary-btn"
                        onClick={() => galleryInputRef.current?.click()}
                      >
                        Choose File
                      </button>
                    </div>

                    {previewUrl && (
                      <div className="photo-preview-wrap">
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="photo-preview"
                          onClick={() => setModalImageSrc(previewUrl)}
                        />
                        <button type="button" className="photo-remove-btn" onClick={clearImage}>
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <button onClick={createComplaint} disabled={submitting}>
                    {submitting ? <Loader2 size={16} className="spin" /> : <PlusCircle size={16} />} 
                    {submitting ? "Submitting..." : "Submit Complaint"}
                  </button>
                </div>

                <div className="admin-panel user-panel" id="complaint-list" ref={complaintsSectionRef}>
                  <div className="section-header-row">
                    <h3 className="section-title">My Requests</h3>
                    <span className="total-badge">{complaints.length} total</span>
                  </div>

                  {loadingComplaints && (
                    <div className="skeleton-list">
                      <SkeletonCard />
                      <SkeletonCard />
                    </div>
                  )}
                  {!loadingComplaints && complaints.length === 0 && (
                    <>
                      <EmptyState
                        icon={Sparkles}
                        title="No complaints yet"
                        description="Create your first complaint and attach a photo if needed."
                        actionLabel="Create Complaint"
                        onAction={() => document.getElementById("settings-panel")?.scrollIntoView({ behavior: "smooth" })}
                      />
                      <p className="list-empty-note">No complaints found.</p>
                    </>
                  )}

                  <div className="user-complaints-list">
                    {complaints.map((c) => {
                      const imageUrl = c.image
                        ? (c.image.startsWith("http") ? c.image : `${API_BASE_URL}/uploads/${c.image}`)
                        : null;

                      return (
                        <div key={c._id} className="complaint-item user-complaint-card">
                          {editingComplaintId === c._id ? (
                            <>
                              <input
                                value={editForm.title}
                                onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                                placeholder="Problem Title"
                              />
                              <textarea
                                value={editForm.description}
                                onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                                rows={4}
                                placeholder="Describe your problem"
                              />
                            </>
                          ) : (
                            <>
                              <h4>{c.title}</h4>
                              <p>{c.description}</p>
                            </>
                          )}

                          {imageUrl && (
                            <img
                              src={imageUrl}
                              alt="Complaint attachment"
                              className="complaint-thumb"
                              onClick={() => setModalImageSrc(imageUrl)}
                            />
                          )}

                          <div className="complaint-meta-row">
                            <p className={`status-chip status-${c.status}`}>{c.status}</p>
                            <span className="complaint-date">{formatDate(c.createdAt)}</span>
                          </div>

                          <div className="complaint-timeline" aria-label="Complaint timeline">
                            {getComplaintTimeline(c).map((step) => (
                              <div
                                key={step.key}
                                className={`timeline-step ${step.done ? "done" : "pending"}`}
                              >
                                <span className="timeline-dot" />
                                <div>
                                  <p>{step.label}</p>
                                  <small>{step.timestamp}</small>
                                </div>
                              </div>
                            ))}
                          </div>

                          {editingComplaintId === c._id && (
                            <div className="action-row">
                              <button onClick={() => saveEditedComplaint(c._id)} disabled={submitting}>
                                {submitting ? "Saving..." : "Save"}
                              </button>
                              <button className="secondary-btn" onClick={cancelEditComplaint}>
                                Cancel
                              </button>
                            </div>
                          )}

                          {editingComplaintId !== c._id && c.status !== "resolved" && (
                            <div className="action-row single-action">
                              <button onClick={() => startEditComplaint(c)}>Edit</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* User Guidance Panels */}
              <div className="admin-panel user-insight-card">
                <div className="section-header-row">
                  <h3 className="section-title">How Resolution Works</h3>
                  <span className="total-badge">Process</span>
                </div>
                <p className="user-insight-text">
                  Every complaint moves through pending, in-progress, and resolved states.
                  Uploading a photo helps your admin team prioritize and close requests quickly.
                </p>
                <div className="user-workflow-row">
                  <span className="workflow-chip">Pending</span>
                  <span className="workflow-arrow">→</span>
                  <span className="workflow-chip">In Progress</span>
                  <span className="workflow-arrow">→</span>
                  <span className="workflow-chip">Resolved</span>
                </div>
              </div>

            </section>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <ImageModal src={modalImageSrc} onClose={() => setModalImageSrc(null)} />

      {/* Admin Dashboard Page */}
      <div className="admin-dashboard-page">
        <div className="admin-dashboard-shell">
          {/* Admin Sidebar */}
          <aside className="admin-dashboard-sidebar">
            <div className="admin-profile-head">
              <div className="admin-avatar-lg">A</div>
              <h3>{userName || "Admin"}</h3>
              <p>College Operations Panel</p>
                <span className="role-badge role-badge-admin"><ShieldCheck size={12} /> Admin</span>
            </div>

              <SidebarNav
                active={activeNav}
                onNavigate={navigateSection}
                items={[
                  { id: "dashboard-overview", label: "Dashboard", icon: LayoutDashboard },
                  { id: "complaint-list", label: "Complaints", icon: MessageSquareText },
                  { id: "settings-panel", label: "Settings", icon: Settings2 },
                ]}
              />

            <div className="admin-stat-list">
              <div className="admin-stat-card">
                <ListChecks size={14} />
                <span>Total</span>
                <strong>{pagination?.total ?? complaints.length}</strong>
              </div>
              <div className="admin-stat-card">
                <Clock3 size={14} />
                <span>Pending</span>
                <strong>{pendingCount}</strong>
              </div>
              <div className="admin-stat-card">
                <Loader2 size={14} className="spin" />
                <span>In Progress</span>
                <strong>{inProgressCount}</strong>
              </div>
              <div className="admin-stat-card">
                <CheckCircle2 size={14} />
                <span>Resolved</span>
                <strong>{resolvedCount}</strong>
              </div>
            </div>
            <div className="admin-side-info">
              <h4>Campus Categories</h4>
              <ul>
                <li>Hostel and sanitation</li>
                <li>Classroom and furniture</li>
                <li>Electrical and network</li>
                <li>Library and transport</li>
              </ul>
            </div>

            <button className="user-logout-btn" onClick={logout}><LogOut size={14} /> Logout</button>
          </aside>

            {/* Admin Main Content */}
            <section className="admin-dashboard-main" id="dashboard-overview" ref={dashboardSectionRef}>
            <div className="user-main-head">
              <div>
                <h2>Admin Command Center</h2>
                <p>Monitor, filter and resolve campus complaints efficiently.</p>
              </div>
                <div className="user-head-meta">
                  <span className="role-badge role-badge-admin"><ShieldCheck size={12} /> Admin</span>
                  <span className="user-date-chip">{new Date().toLocaleDateString()}</span>
                </div>
            </div>

            {errorMessage && <p className="message error">{errorMessage}</p>}
            {successMessage && <p className="message success">{successMessage}</p>}

            <div className="admin-panel admin-analytics-panel" id="analytics-overview">
              <div className="section-header-row">
                <h3 className="section-title">Minimal Analytics</h3>
                <span className="total-badge">Live</span>
              </div>

              <div className="analytics-grid">
                <div className="analytics-chart-card">
                  <h4>Status Distribution</h4>
                  <div className="analytics-bar-wrap">
                    <div className="analytics-bar-track">
                      <div className="analytics-bar-segment pending" style={{ width: `${analyticsPendingRate}%` }} />
                      <div className="analytics-bar-segment resolved" style={{ width: `${analyticsResolvedRate}%` }} />
                    </div>
                    <div className="analytics-legend-row">
                      <span>Pending {pendingCount}</span>
                      <span>Resolved {resolvedCount}</span>
                    </div>
                  </div>
                </div>

                <div className="analytics-chart-card compact">
                  <h4>Resolved Ratio</h4>
                  <div
                    className="analytics-pie"
                    style={{
                      background: `conic-gradient(#22C55E 0 ${Math.max(1, Math.round((analyticsResolvedRate / 100) * 360))}deg, #1F2937 ${Math.max(1, Math.round((analyticsResolvedRate / 100) * 360))}deg 360deg)`,
                    }}
                  >
                    <strong>{analyticsResolvedRate}%</strong>
                  </div>
                  <p className="analytics-note">Total complaints: {analyticsTotal}</p>
                </div>
              </div>
            </div>

            {/* Filters and Complaint List */}
            <div className="admin-panel" id="complaint-list" ref={complaintsSectionRef}>
              <div className="section-header-row">
                <h3 className="section-title">All Complaints</h3>
                {pagination && <span className="total-badge">{pagination.total} total</span>}
              </div>

              <div className="admin-toolbar">
                <div className="admin-toolbar-grid">
                  <select
                    value={adminStatusFilter}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setAdminStatusFilter(nextStatus);
                      setCurrentPage(1);
                      fetchComplaints(1, { status: nextStatus });
                    }}
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>

                  <input
                    type="date"
                    value={adminDateFilter}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setAdminDateFilter(nextDate);
                      setCurrentPage(1);
                      fetchComplaints(1, { date: nextDate });
                    }}
                  />

                  <input
                    placeholder="Search title or description"
                    value={adminSearchInput}
                    onChange={(e) => setAdminSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        applyAdminSearch();
                      }
                    }}
                  />
                </div>

                <div className="admin-toolbar-actions">
                  <button className="secondary-btn" onClick={() => shiftAdminDate(-1)}>
                    Previous Day
                  </button>
                  <button onClick={applyAdminSearch}><Search size={16} /> Search</button>
                  <button className="secondary-btn" onClick={applyTodayFilter}>Today</button>
                  <button className="secondary-btn" onClick={clearAdminFilters}>Reset</button>
                </div>
              </div>

              {loadingComplaints && (
                <div className="skeleton-list">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              )}
              {loadingComplaints && <p className="list-loading-note">Loading complaints...</p>}
              {!loadingComplaints && complaints.length === 0 && (
                <>
                  <EmptyState
                    icon={AlertCircle}
                    title="No complaints yet"
                    description="Clear filters or wait for students to submit new complaints."
                    actionLabel="Reset Filters"
                    onAction={clearAdminFilters}
                  />
                  <p className="list-empty-note">No complaints found.</p>
                </>
              )}

              <div className="complaints-grid">
                {complaints.map((c) => {
                  const imageUrl = c.image
                    ? (c.image.startsWith("http") ? c.image : `${API_BASE_URL}/uploads/${c.image}`)
                    : null;

                  const filerEmail = c.user?.email || "";
                  const filerName = c.user?.name || (filerEmail.includes("@") ? filerEmail.split("@")[0] : "User");

                  return (
                    <div key={c._id} className="complaint-item">
                      <div className="submitter-badge">
                        <span className="submitter-avatar">
                          {filerName.charAt(0).toUpperCase()}
                        </span>
                        <div className="submitter-info">
                          <span className="submitter-name">{filerName}</span>
                          <span className="submitter-email">{filerEmail}</span>
                        </div>
                      </div>

                      <h4>{c.title}</h4>
                      <p>{c.description}</p>

                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt="Complaint attachment"
                          className="complaint-thumb"
                          onClick={() => setModalImageSrc(imageUrl)}
                          title="Click to enlarge"
                        />
                      )}

                      <div className="complaint-meta-row">
                        <p className={`status-chip status-${c.status}`}>{c.status}</p>
                        <span className="complaint-date">{formatDate(c.createdAt)}</span>
                      </div>

                      <div className="complaint-timeline" aria-label="Complaint timeline">
                        {getComplaintTimeline(c).map((step) => (
                          <div
                            key={step.key}
                            className={`timeline-step ${step.done ? "done" : "pending"}`}
                          >
                            <span className="timeline-dot" />
                            <div>
                              <p>{step.label}</p>
                              <small>{step.timestamp}</small>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="action-row">
                        <button
                          className={c.status === "in-progress" ? "active-action-btn" : ""}
                          disabled={c.status === "in-progress" || c.status === "resolved"}
                          onClick={() => updateStatus(c._id, "in-progress")}
                        >
                          Mark In Progress
                        </button>
                        <button
                          className={c.status === "resolved" ? "active-action-btn" : ""}
                          disabled={c.status === "resolved"}
                          onClick={() => updateStatus(c._id, "resolved")}
                        >
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="pagination-row">
                  <button
                    className="page-btn"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    Prev
                  </button>

                  <div className="page-numbers">
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter((p) =>
                        p === 1 ||
                        p === pagination.totalPages ||
                        Math.abs(p - currentPage) <= 2
                      )
                      .reduce((acc, p, idx, arr) => {
                        if (idx > 0 && p - arr[idx - 1] > 1) {
                          acc.push("...");
                        }
                        acc.push(p);
                        return acc;
                      }, [])
                      .map((p, idx) =>
                        p === "..." ? (
                          <span key={`ellipsis-${idx}`} className="page-ellipsis">...</span>
                        ) : (
                          <button
                            key={p}
                            className={`page-num-btn ${p === currentPage ? "active-page" : ""}`}
                            onClick={() => goToPage(p)}
                          >
                            {p}
                          </button>
                        )
                      )}
                  </div>

                  <button
                    className="page-btn"
                    disabled={currentPage >= pagination.totalPages}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    Next
                  </button>
                </div>
              )}

              {pagination && (
                <p className="pagination-info">
                  Showing {complaints.length} of {pagination.total} complaints
                  - Page {pagination.page} / {pagination.totalPages}
                </p>
              )}
            </div>

          </section>
        </div>

        {/* Admin Settings Drawer */}
        <div
          className={`settings-drawer-overlay ${isSettingsDrawerOpen ? "open" : ""}`}
          onClick={closeSettingsDrawer}
        >
          <aside
            className={`settings-drawer ${isSettingsDrawerOpen ? "open" : ""}`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="settings-drawer-head">
              <div>
                <h3>Settings</h3>
                <p>Manage defaults, tools, and account controls.</p>
              </div>
              <button
                type="button"
                className="settings-close-btn"
                onClick={closeSettingsDrawer}
                aria-label="Close settings panel"
              >
                ×
              </button>
            </div>

            {settingsError && <p className="message error">{settingsError}</p>}
            {settingsMessage && <p className="message success">{settingsMessage}</p>}

            <div className="settings-drawer-body">
              <section className="settings-drawer-section">
                <div className="section-header-row">
                  <h4 className="section-title">Default Settings</h4>
                </div>
                <p className="user-insight-text">Save and apply your filter defaults.</p>
                <div className="admin-toolbar-actions">
                  <button className="secondary-btn" onClick={saveCurrentFiltersAsDefault}>Save</button>
                  <button className="secondary-btn" onClick={applySavedDefaultsNow}>Apply</button>
                  <button className="secondary-btn" onClick={clearSavedDefaults}>Reset</button>
                </div>
              </section>

              <section className="settings-drawer-section">
                <div className="section-header-row">
                  <h4 className="section-title">Admin Tools</h4>
                </div>
                <p className="user-insight-text">Run diagnostics and refresh complaint list.</p>
                <div className="admin-toolbar-actions">
                  <button className="secondary-btn" onClick={runBackendHealthCheck} disabled={settingsChecking}>
                    {settingsChecking ? "Checking..." : "Run Backend Check"}
                  </button>
                  <button className="secondary-btn" onClick={refreshAdminData}>Refresh Data</button>
                </div>
              </section>

              <section className="settings-drawer-section">
                <div className="section-header-row">
                  <h4 className="section-title">System Info</h4>
                </div>
                <div className="settings-info-grid">
                  <div className="settings-info-item"><span>Backend</span><strong>{backendStatus}</strong></div>
                  <div className="settings-info-item"><span>Total</span><strong>{pagination?.total ?? complaints.length}</strong></div>
                  <div className="settings-info-item"><span>Pending</span><strong>{pendingCount}</strong></div>
                  <div className="settings-info-item"><span>Resolved</span><strong>{resolvedCount}</strong></div>
                  <div className="settings-info-item"><span>Last Refresh</span><strong>{lastRefreshAt || "Not yet"}</strong></div>
                </div>
              </section>

              <section className="settings-drawer-section">
                <div className="section-header-row">
                  <h4 className="section-title">Account</h4>
                </div>
                <p className="user-insight-text">Signed in as {userName || "Admin"}. End your session safely.</p>
                <button className="secondary-btn danger" onClick={logout}>
                  <LogOut size={14} /> Logout
                </button>
              </section>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

export default Dashboard;