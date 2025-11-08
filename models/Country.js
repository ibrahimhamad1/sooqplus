const mongoose = require('mongoose');

const countrySchema = new mongoose.Schema({
  nameAr: {
    type: String,
    required: true,
    trim: true
  },
  nameEn: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    maxlength: 2
  },
  currency: {
    type: String,
    required: true
  },
  currencyCode: {
    type: String,
    required: true,
    uppercase: true
  },
  isEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Country', countrySchema);

