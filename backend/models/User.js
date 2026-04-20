// Defines persisted user accounts used for authentication and authorization.
// User Schema (with role + password hashing support)

const mongoose = require("mongoose");

// User document shape stored in MongoDB.
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },

  email: {
    type: String,
    required: true,
    unique: true,
  },

  password: {
    type: String,
    required: true,
  },

  role: {
    type: String,
    enum: ["user", "admin"], // only these values allowed
    default: "user",
  },
});

module.exports = mongoose.model("User", userSchema);