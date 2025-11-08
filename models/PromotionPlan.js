const mongoose = require('mongoose');

const promotionPlanSchema = new mongoose.Schema({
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
  days: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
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

module.exports = mongoose.model('PromotionPlan', promotionPlanSchema);

