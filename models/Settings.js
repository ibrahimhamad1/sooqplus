const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  siteName: {
    type: String,
    default: 'السوق بلس'
  },
  siteDescription: {
    type: String,
    default: ''
  },
  supportEmail: {
    type: String,
    default: 'support@soukplus.com'
  },
  supportPhone: {
    type: String,
    default: ''
  },
  requireApproval: {
    type: Boolean,
    default: true
  },
  allowRegistration: {
    type: Boolean,
    default: true
  },
  siteColor: {
    type: String,
    default: '#ff6b35'
  },
  siteTextColor: {
    type: String,
    default: '#222222'
  },
  siteBgColor: {
    type: String,
    default: '#001f3f'
  },
  siteBgImage: {
    type: String,
    default: ''
  },
  siteBgVideo: {
    type: String,
    default: ''
  },
  enableAnimatedBackground: {
    type: Boolean,
    default: true
  },
  siteLogo: {
    type: String,
    default: ''
  },
  badgeImage: {
    type: String,
    default: ''
  },
  bannerImage: {
    type: String,
    default: ''
  },
  bannerVideo: {
    type: String,
    default: ''
  },
  bannerSlides: [{
    type: String
  }],
  paymentMethodImages: [{
    type: String
  }],
  enableMessages: {
    type: Boolean,
    default: true
  },
  enableNotifications: {
    type: Boolean,
    default: true
  },
  enableSavedAds: {
    type: Boolean,
    default: true
  },
  enableFavorites: {
    type: Boolean,
    default: true
  },
  adsPerPage: {
    type: Number,
    default: 12
  },
  welcomeBar: {
    enabled: { type: Boolean, default: true },
    text: { type: String, default: 'أهلاً وسهلاً في السوق بلس' },
    color: { type: String, default: '#667eea' },
    textColor: { type: String, default: '#ffffff' },
    useImage: { type: Boolean, default: false },
    image: { type: String, default: '' },
    style: { type: String, default: 'gradient' },
    position: { type: String, default: 'top' }
  },
  icons: {
    camera: { type: String, default: '' },
    messages: { type: String, default: '' },
    notifications: { type: String, default: '' },
    saved: { type: String, default: '' },
    favorites: { type: String, default: '' },
    file: { type: String, default: '' },
    document: { type: String, default: '' }
  },
  customCode: {
    html: { type: String, default: '' },
    css: { type: String, default: '' },
    js: { type: String, default: '' }
  },
  freeAdsLimit: {
    type: Number,
    default: 5
  },
  requirePromotionAfterLimit: {
    type: Boolean,
    default: true
  },
  limitExceededMessage: {
    type: String,
    default: 'لقد وصلت إلى الحد الأقصى من الإعلانات المجانية. يرجى ترقية إعلانك للاستمرار.'
  }
}, {
  timestamps: true
});

// Ensure only one settings document exists
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);

