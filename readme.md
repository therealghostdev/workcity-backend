# Workcity Chat Backend

A real-time chat system backend built with Node.js, Express, MongoDB, and Socket.IO for the Workcity assessment.

## Features

- **JWT Authentication** with user roles (customer, agent, designer, merchant, admin)
- **Real-time messaging** using Socket.IO
- **MongoDB** for data persistence
- **RESTful API** for user and conversation management
- **Role-based access control**
- **Online/offline user status**
- **Message read receipts**
- **Typing indicators**

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. **Install dependencies:**
   \`\`\`bash
   cd backend
   npm install
   \`\`\`

2. **Environment Setup:**
   \`\`\`bash
   cp .env.example .env
   \`\`\`
   
   Edit `.env` file with your configuration:
   - Set `MONGODB_URI` to your MongoDB connection string
   - Set `JWT_SECRET` to a strong secret key
   - Adjust `PORT` if needed

3. **Start MongoDB:**
   - Local: `mongod`
   - Or use MongoDB Atlas cloud service

4. **Run the server:**
   \`\`\`bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   \`\`\`

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/role/:role` - Get users by role
- `PUT /api/users/:userId/role` - Update user role (admin only)
- `GET /api/users/online` - Get online users

### Conversations
- `GET /api/conversations` - Get user's conversations
- `POST /api/conversations` - Create new conversation
- `GET /api/conversations/:id` - Get conversation details
- `POST /api/conversations/:id/participants` - Add participant
- `DELETE /api/conversations/:id/participants/:userId` - Remove participant

### Messages
- `GET /api/messages/conversation/:id` - Get conversation messages
- `POST /api/messages` - Send message
- `PUT /api/messages/:id/read` - Mark message as read

## Socket.IO Events

### Client to Server
- `join` - Join a conversation room
- `send_message` - Send a message
- `typing` - User is typing
- `stop_typing` - User stopped typing

### Server to Client
- `new_message` - New message received
- `user_online` - User came online
- `user_offline` - User went offline
- `user_typing` - User is typing
- `user_stop_typing` - User stopped typing

## Database Schema

### User Model
- username, email, password
- role (customer, agent, designer, merchant, admin)
- isOnline, lastSeen, avatar

### Conversation Model
- title, participants, conversationType
- lastMessage, isActive, createdBy

### Message Model
- sender, conversation, content
- messageType, isRead, readBy

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- Input validation and sanitization
- CORS protection

## Testing

Use tools like Postman or curl to test the API endpoints:

\`\`\`bash
# Register a user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123","role":"customer"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
\`\`\`

## Production Deployment

1. Set environment variables in production
2. Use a production MongoDB instance
3. Enable SSL/HTTPS
4. Set up proper logging
5. Use PM2 or similar for process management
6. Configure reverse proxy (nginx)

## Architecture Notes

This backend follows RESTful API principles with real-time capabilities through Socket.IO. It's designed to be scalable and maintainable, with clear separation of concerns between routes, models, and middleware.
