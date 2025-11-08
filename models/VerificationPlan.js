const mongoose = require('mongoose');

const verificationPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  planId: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  period: {
    type: String,
    enum: ['month', '3months', '6months', 'year'],
    required: true
  },
  features: [{
    type: String
  }],
  isEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('VerificationPlan', verificationPlanSchema);

