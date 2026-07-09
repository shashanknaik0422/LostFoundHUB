require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const socketio = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const connectDB = require('./config/db');
const Chat = require('./models/chat');
const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const chatRoutes = require('./routes/chatRoutes');
const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', cors());
app.use(helmet());
app.use(mongoSanitize());
app.use(hpp());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests. Please try again later.'
});
app.use('/api', limiter);
connectDB();
app.get('/api/health', (req, res) => res.status(200).json({ status: 'healthy', dbStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/chat', chatRoutes);
const io = socketio(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  },
});
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }
  jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, decoded) => {
    if (err) {
      console.error("Socket Auth Error:", err.message);
      return next(new Error('Authentication error: Invalid token'));
    }
    socket.userId = decoded.id;
    next();
  });
});
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id} (User ID: ${socket.userId})`);
  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
    console.log(`User ${socket.userId} joined chat room: ${chatId}`);
  });
  socket.on('sendMessage', async (data) => {
    const { chatId, content } = data;
    const senderId = socket.userId;
    try {
      const chat = await Chat.findById(chatId);
      if (!chat) return;
      if (!chat.participants.map(p => p.toString()).includes(senderId)) {
        return; 
      }
      const message = {
        sender: senderId,
        content: content,
        timestamp: new Date(),
      };
      chat.messages.push(message);
      chat.lastActive = new Date();
      await chat.save();
      const populatedMessage = await User.populate(message, { path: 'sender', select: 'username _id' });
      socket.to(chatId).emit('newMessage', populatedMessage);

    } catch (error) {
      console.error('Error handling message:', error);
      socket.emit('messageError', { message: 'Failed to send message.' });
    }
  });
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '..', 'client', 'build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'build', 'index.html'));
  });
}
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ 
    success: false, 
    error: err.message || 'Internal Server Error' 
  });
});
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
