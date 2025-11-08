const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const session = require('express-session');
const passport = require('passport');
require('dotenv').config();

// Initialize passport
require('./config/passport');

const app = express();

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allow inline scripts for frontend
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Session for OAuth
app.use(session({
  secret: process.env.JWT_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Serve static files
app.use(express.static(path.join(__dirname)));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));

// OAuth callback route (must be before static files)
app.get('/auth-callback.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'auth-callback.html'));
});
app.use('/api/ads', require('./routes/ads'));
app.use('/api/users', require('./routes/users'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/stories', require('./routes/stories'));
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/notifications', require('./routes/notifications'));

// Serve frontend files
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, req.path === '/' ? 'index.html' : req.path));
});

// Database connection
const { connectMongoDB, connectMySQL, initFirebase } = require('./config/database');

// Connect to databases
(async () => {
  // MongoDB (default)
  if (process.env.USE_MYSQL !== 'true' && process.env.USE_FIREBASE !== 'true') {
    await connectMongoDB();
  }
  
  // MySQL (for Hostinger)
  if (process.env.USE_MYSQL === 'true') {
    await connectMySQL();
  }
  
  // Firebase
  if (process.env.USE_FIREBASE === 'true') {
    initFirebase();
  }
})();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 الخادم يعمل على المنفذ ${PORT}`);
  console.log(`🌐 افتح المتصفح على: http://localhost:${PORT}`);
});

