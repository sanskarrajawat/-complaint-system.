// Complaint routes: create, list, status updates, image upload with role-based access control.
const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const Complaint = require("../models/Complaint");
const jwt = require("jsonwebtoken");

// ================= UPLOADS DIR =================
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ================= MULTER CONFIG =================
// Stores uploaded images in backend/uploads/ with unique filenames.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `complaint-${unique}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

const parseDateFilter = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return "invalid";
  }

  const start = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) {
    return "invalid";
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return { start, end };
};

// ================= MIDDLEWARE (JWT VERIFY) =================
// Validates JWT and attaches decoded user context to the request.
const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization;

    if (!token) {
      return res.status(401).json({ message: "No token, access denied" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded; // { id, role }

    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
};

// ================= CREATE COMPLAINT =================
// Only logged-in users can create. Supports optional image upload.
router.post("/", auth, upload.single("image"), async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ message: "Only users can create complaints" });
    }

    const { title, description } = req.body || {};

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      !title.trim() ||
      !description.trim()
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const complaint = new Complaint({
      title: title.trim(),
      description: description.trim(),
      status: "pending",
      user: req.user.id,
      image: req.file ? req.file.filename : undefined,
    });

    await complaint.save();

    res.status(201).json({
      message: "Complaint created",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ================= GET COMPLAINTS =================
// Admin: all complaints (paginated) with user name populated.
// User: only own complaints (all, no limit).
router.get("/", auth, async (req, res) => {
  try {
    if (req.user.role === "admin") {
      // Parse pagination params
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
      const skip = (page - 1) * limit;
      const filter = {};

      const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
      const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
      const day = parseDateFilter(req.query.date);

      if (status) {
        if (!["pending", "in-progress", "resolved"].includes(status)) {
          return res.status(400).json({ message: "Invalid status filter" });
        }

        filter.status = status;
      }

      if (search) {
        filter.$or = [
          { title: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ];
      }

      if (day === "invalid") {
        return res.status(400).json({ message: "Invalid date filter format (use YYYY-MM-DD)" });
      }

      if (day) {
        filter.createdAt = {
          $gte: day.start,
          $lt: day.end,
        };
      }

      const [complaints, total] = await Promise.all([
        Complaint.find(filter)
          .populate("user", "name email")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Complaint.countDocuments(filter),
      ]);

      const normalizedComplaints = complaints.map((complaint) => {
        const normalized = complaint.toObject();

        if (!normalized.user) {
          normalized.user = { name: "Unknown", email: "" };
          return normalized;
        }

        const safeEmail = typeof normalized.user.email === "string" ? normalized.user.email : "";
        const safeName = typeof normalized.user.name === "string" ? normalized.user.name.trim() : "";

        normalized.user.name = safeName || (safeEmail.includes("@") ? safeEmail.split("@")[0] : "User");
        normalized.user.email = safeEmail;

        return normalized;
      });

      return res.json({
        complaints: normalizedComplaints,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      });
    } else {
      // Regular user — return all their own complaints
      let complaints = await Complaint.find({ user: req.user.id }).sort({
        createdAt: -1,
      });

      // Legacy recovery: older records were saved without `user` linkage.
      if (complaints.length === 0) {
        const orphanFilter = {
          $or: [{ user: { $exists: false } }, { user: null }],
        };

        await Complaint.updateMany(orphanFilter, {
          $set: { user: req.user.id },
        });

        complaints = await Complaint.find({ user: req.user.id }).sort({
          createdAt: -1,
        });
      }

      return res.json({ complaints, pagination: null });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ================= USER EDIT COMPLAINT =================
// Only complaint owner can edit title/description while unresolved.
router.patch("/:id/content", auth, async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ message: "Only users can edit complaints" });
    }

    const { title, description } = req.body || {};

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      !title.trim() ||
      !description.trim()
    ) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    if (String(complaint.user) !== req.user.id) {
      return res.status(403).json({ message: "You can edit only your own complaint" });
    }

    if (complaint.status === "resolved") {
      return res.status(400).json({ message: "Resolved complaints cannot be edited" });
    }

    complaint.title = title.trim();
    complaint.description = description.trim();
    await complaint.save();

    res.json({
      message: "Complaint updated",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= UPDATE STATUS =================
// Only admin. Allows admins to move complaint status through supported states.
router.put("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied (admin only)" });
    }

    const { status } = req.body;

    if (!["pending", "in-progress", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const updated = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("user", "name email");

    if (!updated) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    res.json({
      message: "Status updated",
      updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;