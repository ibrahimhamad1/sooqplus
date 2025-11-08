// Script to initialize database with default data
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Category = require('./models/Category');
const Country = require('./models/Country');
const Settings = require('./models/Settings');
const PaymentMethod = require('./models/PaymentMethod');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/soukplus';

async function initDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to database');

    // Create default admin user
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const admin = new User({
        username: 'admin',
        email: process.env.ADMIN_EMAIL || 'admin@soukplus.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
        role: 'admin',
        fullName: 'مدير النظام',
        isVerified: true
      });
      await admin.save();
      console.log('✅ Created default admin user');
      console.log('   Email:', admin.email);
      console.log('   Password:', process.env.ADMIN_PASSWORD || 'admin123');
    }

    // Create default categories
    const categoriesData = [
      { nameAr: 'سيارات', nameEn: 'cars', icon: '🚗', order: 1 },
      { nameAr: 'إلكترونيات', nameEn: 'electronics', icon: '📱', order: 2 },
      { nameAr: 'عقارات', nameEn: 'real-estate', icon: '🏠', order: 3 },
      { nameAr: 'وظائف', nameEn: 'jobs', icon: '💼', order: 4 },
      { nameAr: 'خدمات', nameEn: 'services', icon: '🔧', order: 5 },
      { nameAr: 'أزياء', nameEn: 'fashion', icon: '👕', order: 6 },
      { nameAr: 'حيوانات أليفة', nameEn: 'pets', icon: '🐕', order: 7 },
      { nameAr: 'أثاث', nameEn: 'furniture', icon: '🪑', order: 8 }
    ];

    for (const catData of categoriesData) {
      const existing = await Category.findOne({ nameEn: catData.nameEn });
      if (!existing) {
        const category = new Category(catData);
        await category.save();
        console.log(`✅ Created category: ${catData.nameAr}`);
      }
    }

    // Create default country (Iraq)
    const countryExists = await Country.findOne({ code: 'IQ' });
    if (!countryExists) {
      const country = new Country({
        nameAr: 'العراق',
        nameEn: 'Iraq',
        code: 'IQ',
        currency: 'د.ع',
        currencyCode: 'IQD',
        isEnabled: true
      });
      await country.save();
      console.log('✅ Created default country: Iraq');
    }

    // Create default payment methods
    const paymentMethodsData = [
      {
        nameAr: 'بطاقة ائتمانية',
        nameEn: 'Credit Card',
        code: 'stripe',
        type: 'gateway',
        isEnabled: true,
        showInPromotion: true,
        showInVerification: true
      },
      {
        nameAr: 'PayPal',
        nameEn: 'PayPal',
        code: 'paypal',
        type: 'gateway',
        isEnabled: true,
        showInPromotion: true,
        showInVerification: true
      },
      {
        nameAr: 'محفظة إلكترونية',
        nameEn: 'Wallet',
        code: 'wallet',
        type: 'card',
        isEnabled: true,
        showInPromotion: true,
        showInVerification: true
      }
    ];

    for (const pmData of paymentMethodsData) {
      const existing = await PaymentMethod.findOne({ code: pmData.code });
      if (!existing) {
        const paymentMethod = new PaymentMethod(pmData);
        await paymentMethod.save();
        console.log(`✅ Created payment method: ${pmData.nameAr}`);
      }
    }

    // Initialize settings
    const settings = await Settings.getSettings();
    console.log('✅ Settings initialized');

    console.log('\n🎉 Database initialization completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  }
}

initDatabase();

