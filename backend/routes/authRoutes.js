// Authentication routes: user registration and login (including fixed admin login).
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

const deriveNameFromEmail = (email) => {
  if (typeof email !== "string" || !email.includes("@")) {
    return "User";
  }

  const localPart = email.split("@")[0].trim();
  return localPart || "User";
};

// ================= REGISTER =================
// Creates a new user account with role=user.
router.post("/register", async (req, res) => {
  try {
    let { name, email, password } = req.body || {};

    // validation
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({ message: "All fields required" });
    }

    const trimmedName = name.trim();
    email = email.toLowerCase().trim();

    if (trimmedName.length < 2) {
      return res.status(400).json({ message: "Name should be at least 2 characters" });
    }

    // check existing user
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // create user
    const newUser = new User({
      name: name.trim(),
      email,
      password: hashedPassword,
      role: "user", // force user registration only
    });

    await newUser.save();

    res.json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= LOGIN =================
// Authenticates either fixed admin credentials or a registered user account.
router.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body || {};
    const adminPasswordInput = typeof password === "string" ? password.trim() : "";

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({ message: "All fields required" });
    }

    email = email.toLowerCase().trim();

    // Optional fixed admin login from environment variables only.
    if (ADMIN_EMAIL && ADMIN_PASSWORD && email === ADMIN_EMAIL && adminPasswordInput === ADMIN_PASSWORD) {
      const adminToken = jwt.sign(
        {
          id: "fixed-admin",
          role: "admin",
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      return res.json({
        token: adminToken,
        role: "admin",
        name: "Admin",
        message: "Admin login successful",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    let displayName = typeof user.name === "string" ? user.name.trim() : "";
    if (!displayName) {
      displayName = deriveNameFromEmail(user.email);
      user.name = displayName;
      await user.save();
    }

    // create JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      role: user.role,
      name: displayName,
      message: "Login successful",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;