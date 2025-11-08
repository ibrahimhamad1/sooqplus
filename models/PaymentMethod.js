const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema({
  nameAr: {
    type: String,
    required: true
  },
  nameEn: {
    type: String,
    required: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  type: {
    type: String,
    enum: ['card', 'gateway'],
    required: true
  },
  iconUrl: {
    type: String,
    default: ''
  },
  account: {
    type: String,
    default: ''
  },
  publicKey: {
    type: String,
    default: ''
  },
  secretKey: {
    type: String,
    default: ''
  },
  webhookSecret: {
    type: String,
    default: ''
  },
  testMode: {
    type: Boolean,
    default: true
  },
  isEnabled: {
    type: Boolean,
    default: true
  },
  showInPromotion: {
    type: Boolean,
    default: true
  },
  showInVerification: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);

