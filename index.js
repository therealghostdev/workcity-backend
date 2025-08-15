const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Import models
const User = require("./models/user");
const Message = require("./models/message");
const Conversation = require("./models/conversation");

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const messageRoutes = require("./routes/messages");
const conversationRoutes = require("./routes/conversations");

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(
  process.env.MONGODB_URI || "mongodb://localhost:27017/workcity-chat",
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }
);

mongoose.connection.on("connected", () => {
  console.log("Connected to MongoDB");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err);
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/conversations", conversationRoutes);

// Socket.IO for real-time chat
const connectedUsers = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Handle user joining
  socket.on("join", async (data) => {
    try {
      const { token, conversationId } = data;
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "your-secret-key"
      );
      const user = await User.findById(decoded.userId).select("-password");

      if (user) {
        socket.userId = user._id.toString();
        socket.join(conversationId);
        connectedUsers.set(socket.userId, {
          socketId: socket.id,
          user: user,
          conversationId,
        });

        // Notify others in the conversation that user is online
        socket.to(conversationId).emit("user_online", {
          userId: user._id,
          username: user.username,
        });
      }
    } catch (error) {
      console.error("Socket join error:", error);
    }
  });

  // Handle sending messages
  socket.on("send_message", async (data) => {
    try {
      const { conversationId, content, token } = data;
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "your-secret-key"
      );

      const message = new Message({
        sender: decoded.userId,
        conversation: conversationId,
        content: content,
        timestamp: new Date(),
      });

      await message.save();
      await message.populate("sender", "username role");

      // Update conversation's last message
      await Conversation.findByIdAndUpdate(conversationId, {
        lastMessage: message._id,
        updatedAt: new Date(),
      });

      // Emit message to all users in the conversation
      io.to(conversationId).emit("new_message", {
        _id: message._id,
        content: message.content,
        sender: message.sender,
        timestamp: message.timestamp,
        conversation: conversationId,
      });
    } catch (error) {
      console.error("Send message error:", error);
      socket.emit("error", { message: "Failed to send message" });
    }
  });

  // Handle typing indicators
  socket.on("typing", (data) => {
    socket.to(data.conversationId).emit("user_typing", {
      userId: socket.userId,
      username: data.username,
    });
  });

  socket.on("stop_typing", (data) => {
    socket.to(data.conversationId).emit("user_stop_typing", {
      userId: socket.userId,
    });
  });

  // Handle disconnect
  socket.on("disconnect", () => {
    if (socket.userId) {
      const userData = connectedUsers.get(socket.userId);
      if (userData) {
        // Notify others that user went offline
        socket.to(userData.conversationId).emit("user_offline", {
          userId: socket.userId,
        });
        connectedUsers.delete(socket.userId);
      }
    }
    console.log("User disconnected:", socket.id);
  });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Workcity Chat API is running" });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
