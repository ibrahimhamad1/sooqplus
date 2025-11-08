// Multi-database configuration
const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const admin = require('firebase-admin');

let mysqlConnection = null;
let firebaseInitialized = false;

// MongoDB connection
async function connectMongoDB() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/soukplus';
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    return false;
  }
}

// MySQL connection (for Hostinger)
async function connectMySQL() {
  try {
    if (process.env.USE_MYSQL === 'true') {
      mysqlConnection = await mysql.createConnection({
        host: process.env.MYSQL_HOST || 'localhost',
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'soukplus',
        port: process.env.MYSQL_PORT || 3306
      });
      console.log('✅ MySQL connected');
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ MySQL connection error:', error);
    return false;
  }
}

// Firebase initialization
function initFirebase() {
  try {
    if (process.env.USE_FIREBASE === 'true' && process.env.FIREBASE_SERVICE_ACCOUNT) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      firebaseInitialized = true;
      console.log('✅ Firebase initialized');
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    return false;
  }
}

// Get database type
function getDatabaseType() {
  if (process.env.USE_MYSQL === 'true') return 'mysql';
  if (process.env.USE_FIREBASE === 'true') return 'firebase';
  return 'mongodb'; // default
}

// Get MySQL connection
function getMySQL() {
  return mysqlConnection;
}

// Get Firebase admin
function getFirebase() {
  return firebaseInitialized ? admin : null;
}

module.exports = {
  connectMongoDB,
  connectMySQL,
  initFirebase,
  getDatabaseType,
  getMySQL,
  getFirebase
};

