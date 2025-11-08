const express = require('express');
const router = express.Router();
const Ad = require('../models/Ad');
const User = require('../models/User');
const Category = require('../models/Category');
const Country = require('../models/Country');
const PaymentMethod = require('../models/PaymentMethod');
const Payment = require('../models/Payment');
const Settings = require('../models/Settings');
const PromotionPlan = require('../models/PromotionPlan');
const VerificationPlan = require('../models/VerificationPlan');
const Notification = require('../models/Notification');
const Story = require('../models/Story');
const { authenticate, isAdmin, hasPermission } = require('../middleware/auth');

// Dashboard stats
router.get('/stats', authenticate, hasPermission('viewAnalytics'), async (req, res) => {
  try {
    const totalAds = await Ad.countDocuments();
    const totalUsers = await User.countDocuments();
    const pendingAds = await Ad.countDocuments({ status: 'pending' });
    const activeAds = await Ad.countDocuments({ status: 'active' });
    
    res.json({
      totalAds,
      totalUsers,
      pendingAds,
      activeAds
    });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الإحصائيات' });
  }
});

// Approve/Reject ad
router.post('/ads/:id/approve', authenticate, hasPermission('manageAds'), async (req, res) => {
  try {
    const ad = await Ad.findByIdAndUpdate(
      req.params.id,
      { status: 'active' },
      { new: true }
    );
    
    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }
    
    res.json({ message: 'تم قبول الإعلان بنجاح', ad });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في قبول الإعلان' });
  }
});

router.post('/ads/:id/reject', authenticate, hasPermission('manageAds'), async (req, res) => {
  try {
    const ad = await Ad.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected' },
      { new: true }
    );
    
    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }
    
    res.json({ message: 'تم رفض الإعلان بنجاح', ad });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في رفض الإعلان' });
  }
});

// Settings
router.get('/settings', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الإعدادات' });
  }
});

router.put('/settings', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings(req.body);
    } else {
      Object.assign(settings, req.body);
    }
    await settings.save();
    res.json({ message: 'تم حفظ الإعدادات بنجاح', settings });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في حفظ الإعدادات' });
  }
});

// Countries
router.get('/countries', authenticate, hasPermission('manageCountries'), async (req, res) => {
  try {
    const countries = await Country.find().sort('nameAr');
    res.json({ countries });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الدول' });
  }
});

router.post('/countries', authenticate, hasPermission('manageCountries'), async (req, res) => {
  try {
    const country = new Country(req.body);
    await country.save();
    res.status(201).json({ message: 'تم إضافة الدولة بنجاح', country });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة الدولة' });
  }
});

// Payment methods
router.get('/payment-methods', authenticate, hasPermission('managePayments'), async (req, res) => {
  try {
    const methods = await PaymentMethod.find().sort('nameAr');
    res.json({ methods });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب طرق الدفع' });
  }
});

router.post('/payment-methods', authenticate, hasPermission('managePayments'), async (req, res) => {
  try {
    const method = new PaymentMethod(req.body);
    await method.save();
    res.status(201).json({ message: 'تم إضافة طريقة الدفع بنجاح', method });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة طريقة الدفع' });
  }
});

// Promotion plans
router.get('/promotion-plans', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const plans = await PromotionPlan.find().sort('price');
    res.json({ plans });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب خطط الترويج' });
  }
});

router.post('/promotion-plans', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const plan = new PromotionPlan(req.body);
    await plan.save();
    res.status(201).json({ message: 'تم إضافة خطة الترويج بنجاح', plan });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة خطة الترويج' });
  }
});

// Verification plans
router.get('/verification-plans', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const plans = await VerificationPlan.find().sort('price');
    res.json({ plans });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب خطط التوثيق' });
  }
});

router.post('/verification-plans', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const plan = new VerificationPlan(req.body);
    await plan.save();
    res.status(201).json({ message: 'تم إضافة خطة التوثيق بنجاح', plan });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة خطة التوثيق' });
  }
});

// Notifications
router.get('/notifications', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const notifications = await Notification.find({ isActive: true })
      .populate('user', 'username email')
      .sort('-createdAt');
    res.json({ notifications });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الإشعارات' });
  }
});

router.post('/notifications', authenticate, hasPermission('manageSettings'), async (req, res) => {
  try {
    const notification = new Notification(req.body);
    await notification.save();
    res.status(201).json({ message: 'تم إرسال الإشعار بنجاح', notification });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إرسال الإشعار' });
  }
});

// Get all stories (admin)
router.get('/stories', authenticate, hasPermission('manageAds'), async (req, res) => {
  try {
    const { status = 'all' } = req.query;
    const query = {};
    
    if (status !== 'all') {
      query.status = status;
    }
    
    const stories = await Story.find(query)
      .populate('user', 'username email avatar fullName')
      .populate('ad', 'title images price')
      .sort('-createdAt')
      .limit(100);
    
    res.json({ stories });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الستوري' });
  }
});

module.exports = router;

