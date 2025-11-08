const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: function() {
      return !this.oauthProvider; // Not required if OAuth
    },
    minlength: 6
  },
  phone: {
    type: String,
    trim: true
  },
  fullName: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'employee'],
    default: 'user'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  oauthProvider: {
    type: String,
    enum: ['google', 'facebook'],
    default: null
  },
  oauthId: {
    type: String,
    default: null
  },
  verificationPlan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VerificationPlan',
    default: null
  },
  verificationExpiry: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active'
  },
  wallet: {
    balance: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'IQD'
    }
  },
  employeePermissions: {
    manageAds: { type: Boolean, default: false },
    manageUsers: { type: Boolean, default: false },
    manageCategories: { type: Boolean, default: false },
    manageCountries: { type: Boolean, default: false },
    managePayments: { type: Boolean, default: false },
    viewAnalytics: { type: Boolean, default: false },
    manageEmployees: { type: Boolean, default: false },
    manageSettings: { type: Boolean, default: false }
  },
  savedAds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ad'
  }],
  favoriteAds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ad'
  }],
  devices: [{
    deviceId: String,
    deviceInfo: String,
    lastLogin: Date
  }]
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
