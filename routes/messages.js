const express = require("express");
const Message = require("../models/message");
const Conversation = require("../models/conversation");
const auth = require("../middleware/auth");

const router = express.Router();

// Get messages for a conversation
router.get("/conversation/:conversationId", auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Check if user is participant in the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.includes(req.user.userId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", "username role avatar")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json(messages.reverse());
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Send a message
router.post("/", auth, async (req, res) => {
  try {
    const { conversationId, content, messageType = "text" } = req.body;

    // Check if user is participant in the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.includes(req.user.userId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const message = new Message({
      sender: req.user.userId,
      conversation: conversationId,
      content,
      messageType,
    });

    await message.save();
    await message.populate("sender", "username role avatar");

    // Update conversation's last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date(),
    });

    res.status(201).json(message);
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Mark message as read
router.put("/:messageId/read", auth, async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Check if user is participant in the conversation
    const conversation = await Conversation.findById(message.conversation);
    if (!conversation.participants.includes(req.user.userId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Add user to readBy array if not already there
    const alreadyRead = message.readBy.some(
      (read) => read.user.toString() === req.user.userId
    );

    if (!alreadyRead) {
      message.readBy.push({
        user: req.user.userId,
        readAt: new Date(),
      });
      await message.save();
    }

    res.json({ message: "Message marked as read" });
  } catch (error) {
    console.error("Mark message as read error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
