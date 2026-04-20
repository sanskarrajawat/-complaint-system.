// Stores complaint records submitted by users and managed by admins.
const mongoose = require("mongoose");

// Complaint Schema
// Includes status lifecycle and ownership mapping to a user.
const ComplaintSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true // complaint title is required
    },
    description: {
        type: String,
        required: true,
        trim: true // complaint description is required
    },
    status: {
        type: String,
        enum: ["pending", "in-progress", "resolved"],
        default: "pending" // default status is pending
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    image: {
        type: String // stores uploaded image file name/path
    }
}, { timestamps: true }); // adds createdAt & updatedAt

// Export model
module.exports = mongoose.model("Complaint", ComplaintSchema);