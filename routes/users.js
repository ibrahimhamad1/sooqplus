const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Ad = require('../models/Ad');
const { authenticate, isAdmin, hasPermission } = require('../middleware/auth');

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -devices');
    
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب بيانات المستخدم' });
  }
});

// Get user ads
router.get('/:id/ads', async (req, res) => {
  try {
    const ads = await Ad.find({ user: req.params.id, status: 'active' })
      .populate('category subcategory')
      .sort('-createdAt');
    
    res.json({ ads });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب إعلانات المستخدم' });
  }
});

// Update user profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    const { fullName, phone, avatar } = req.body;
    if (fullName) user.fullName = fullName;
    if (phone) user.phone = phone;
    if (avatar) user.avatar = avatar;
    
    await user.save();
    
    res.json({ message: 'تم تحديث الملف الشخصي بنجاح', user });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تحديث الملف الشخصي' });
  }
});

// Get all users (admin only)
router.get('/', authenticate, hasPermission('manageUsers'), async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (search) {
      query.$or = [
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
        { fullName: new RegExp(search, 'i') }
      ];
    }
    
    if (status) query.status = status;
    
    const skip = (Number(page) - 1) * Number(limit);
    const users = await User.find(query)
      .select('-password -devices')
      .skip(skip)
      .limit(Number(limit))
      .sort('-createdAt');
    
    const total = await User.countDocuments(query);
    
    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب المستخدمين' });
  }
});

// Update user (admin only)
router.put('/:id', authenticate, hasPermission('manageUsers'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    
    res.json({ message: 'تم تحديث المستخدم بنجاح', user });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تحديث المستخدم' });
  }
});

// Suspend/Activate user (admin only)
router.post('/:id/toggle-status', authenticate, hasPermission('manageUsers'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    
    user.status = user.status === 'active' ? 'suspended' : 'active';
    await user.save();
    
    res.json({ message: `تم ${user.status === 'active' ? 'تفعيل' : 'تعطيل'} المستخدم بنجاح`, user });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تغيير حالة المستخدم' });
  }
});

module.exports = router;

