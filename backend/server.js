const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

/** Allow React (3000), Expo (19006), Flutter web (any port), etc. */
function allowLocalDevOrigin(origin, callback) {
  if (!origin) return callback(null, true);
  try {
    const { hostname } = new URL(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return callback(null, true);
    }
  } catch (_) {
    /* ignore */
  }
  callback(new Error('Not allowed by CORS'));
}

const io = new Server(server, {
  cors: {
    origin: allowLocalDevOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Middleware
app.use(cors({
  origin: allowLocalDevOrigin,
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Make io accessible to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const employeeRoutes = require('./routes/employees');
const clientRoutes = require('./routes/clients');
const attendanceRoutes = require('./routes/attendance');
const paymentRoutes = require('./routes/payments');
const billingRoutes = require('./routes/billing');
const locationRoutes = require('./routes/location');
const feedRoutes = require('./routes/feed');
const exportRoutes = require('./routes/exports');
const notificationRoutes = require('./routes/notifications');
const uniformRoutes = require('./routes/uniform');
const billRecordRoutes = require('./routes/billRecords');
const messageRoutes = require('./routes/messages');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/uniform', uniformRoutes);
app.use('/api/bill-records', billRecordRoutes);
app.use('/api/messages', messageRoutes);

// Socket.IO for real-time location
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('register', (userId) => {
    if (userId) {
      connectedUsers.set(userId, socket.id);
      socket.userId = userId;
      socket.join(`user:${userId}`);
    }
    console.log(`User ${userId} registered with socket ${socket.id}`);
  });

  socket.on('updateLocation', async (data) => {
    const { userId, latitude, longitude, timestamp } = data;
    try {
      const Location = require('./models/Location');
      await Location.findOneAndUpdate(
        { userId },
        { userId, latitude, longitude, timestamp: timestamp || new Date(), isActive: true },
        { upsert: true, new: true }
      );
      // Broadcast to admin/managers
      socket.broadcast.emit('locationUpdate', { userId, latitude, longitude, timestamp });
    } catch (err) {
      console.error('Location update error:', err);
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
    }
    console.log('User disconnected:', socket.id);
  });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB:', mongoose.connection.name);
    server.listen(process.env.PORT || 5001, () => {
      console.log(`🚀 Server running on port ${process.env.PORT || 5001}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
  });

module.exports = { app, io };
