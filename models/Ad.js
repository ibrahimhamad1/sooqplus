const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  subcategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subcategory',
    default: null
  },
  location: {
    type: String,
    required: true
  },
  country: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Country',
    default: null
  },
  images: [{
    type: String
  }],
  videos: [{
    type: String
  }],
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'pending', 'rejected', 'sold', 'expired'],
    default: 'pending'
  },
  isPromoted: {
    type: Boolean,
    default: false
  },
  promotionPlan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PromotionPlan',
    default: null
  },
  promotionExpiry: {
    type: Date,
    default: null
  },
  views: {
    type: Number,
    default: 0
  },
  favorites: {
    type: Number,
    default: 0
  },
  contactPhone: {
    type: String,
    default: ''
  },
  contactEmail: {
    type: String,
    default: ''
  },
  contactWhatsApp: {
    type: String,
    default: ''
  },
  expiryDate: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for better search performance
adSchema.index({ title: 'text', description: 'text' });
adSchema.index({ category: 1, status: 1 });
adSchema.index({ user: 1 });
adSchema.index({ createdAt: -1 });
adSchema.index({ isPromoted: 1, createdAt: -1 });

module.exports = mongoose.model('Ad', adSchema);

