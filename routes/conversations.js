const express = require("express");
const Conversation = require("../models/conversation");
const Message = require("../models/message");
const auth = require("../middleware/auth");

const router = express.Router();

// Get user's conversations
router.get("/", auth, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.userId,
      isActive: true,
    })
      .populate("participants", "username role avatar isOnline")
      .populate("lastMessage")
      .populate("createdBy", "username")
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create a new conversation
router.post("/", auth, async (req, res) => {
  try {
    const { title, participants, conversationType = "direct" } = req.body;

    // Add creator to participants if not already included
    const allParticipants = [...new Set([...participants, req.user.userId])];

    const conversation = new Conversation({
      title,
      participants: allParticipants,
      conversationType,
      createdBy: req.user.userId,
    });

    await conversation.save();
    await conversation.populate(
      "participants",
      "username role avatar isOnline"
    );
    await conversation.populate("createdBy", "username");

    res.status(201).json(conversation);
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get conversation by ID
router.get("/:conversationId", auth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId)
      .populate("participants", "username role avatar isOnline")
      .populate("lastMessage")
      .populate("createdBy", "username");

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    // Check if user is participant
    if (
      !conversation.participants.some(
        (p) => p._id.toString() === req.user.userId
      )
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(conversation);
  } catch (error) {
    console.error("Get conversation error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Add participant to conversation
router.post("/:conversationId/participants", auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userId } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    // Check if user has permission (creator or admin)
    if (
      conversation.createdBy.toString() !== req.user.userId &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Add participant if not already in conversation
    if (!conversation.participants.includes(userId)) {
      conversation.participants.push(userId);
      await conversation.save();
    }

    await conversation.populate(
      "participants",
      "username role avatar isOnline"
    );
    res.json(conversation);
  } catch (error) {
    console.error("Add participant error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Remove participant from conversation
router.delete(
  "/:conversationId/participants/:userId",
  auth,
  async (req, res) => {
    try {
      const { conversationId, userId } = req.params;

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      // Check if user has permission (creator, admin, or removing themselves)
      if (
        conversation.createdBy.toString() !== req.user.userId &&
        req.user.role !== "admin" &&
        userId !== req.user.userId
      ) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Remove participant
      conversation.participants = conversation.participants.filter(
        (p) => p.toString() !== userId
      );
      await conversation.save();

      await conversation.populate(
        "participants",
        "username role avatar isOnline"
      );
      res.json(conversation);
    } catch (error) {
      console.error("Remove participant error:", error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

module.exports = router;
