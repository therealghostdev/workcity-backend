const express = require("express");
const User = require("../models/user");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all users (admin only)
router.get("/", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get users by role
router.get("/role/:role", auth, async (req, res) => {
  try {
    const { role } = req.params;
    const validRoles = ["customer", "agent", "designer", "merchant", "admin"];

    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const users = await User.find({ role }).select("-password");
    res.json(users);
  } catch (error) {
    console.error("Get users by role error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update user role (admin only)
router.put("/:userId/role", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { userId } = req.params;
    const { role } = req.body;

    const validRoles = ["customer", "agent", "designer", "merchant", "admin"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "User role updated successfully", user });
  } catch (error) {
    console.error("Update user role error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get online users
router.get("/online", auth, async (req, res) => {
  try {
    const onlineUsers = await User.find({ isOnline: true }).select("-password");
    res.json(onlineUsers);
  } catch (error) {
    console.error("Get online users error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
