const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  visitors: {
    type: Number,
    default: 0
  },
  pageViews: {
    type: Number,
    default: 0
  },
  adViews: {
    type: Number,
    default: 0
  },
  clicks: {
    type: Number,
    default: 0
  },
  userAgent: {
    type: String,
    default: ''
  },
  ip: {
    type: String,
    default: ''
  },
  referrer: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

analyticsSchema.index({ date: 1 });

module.exports = mongoose.model('Analytics', analyticsSchema);

