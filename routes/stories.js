const express = require('express');
const router = express.Router();
const Story = require('../models/Story');
const User = require('../models/User');
const Ad = require('../models/Ad');
const { authenticate, hasPermission } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Get all active stories
router.get('/', async (req, res) => {
  try {
    // Auto-expire old stories
    await Story.updateMany(
      { expiresAt: { $lt: new Date() }, status: 'active' },
      { status: 'expired' }
    );
    
    const stories = await Story.find({
      status: 'active',
      expiresAt: { $gt: new Date() }
    })
      .populate('user', 'username email avatar fullName isVerified')
      .populate('ad', 'title images price')
      .sort('-createdAt')
      .limit(50);
    
    res.json({ stories });
  } catch (error) {
    console.error('Get stories error:', error);
    res.status(500).json({ error: 'خطأ في جلب الستوري' });
  }
});

// Get user stories
router.get('/user/:userId', async (req, res) => {
  try {
    const stories = await Story.find({
      user: req.params.userId,
      status: 'active',
      expiresAt: { $gt: new Date() }
    })
      .populate('ad', 'title images price')
      .sort('-createdAt');
    
    res.json({ stories });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الستوري' });
  }
});

// Get single story
router.get('/:id', async (req, res) => {
  try {
    const story = await Story.findById(req.params.id)
      .populate('user', 'username email avatar fullName isVerified')
      .populate('ad', 'title images price description');
    
    if (!story) {
      return res.status(404).json({ error: 'الستوري غير موجود' });
    }
    
    res.json({ story });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الستوري' });
  }
});

// Create story
router.post('/', authenticate, [
  body('type').isIn(['image', 'video']).withMessage('النوع يجب أن يكون image أو video'),
  body('media').notEmpty().withMessage('الملف مطلوب')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, media, thumbnail, caption, link, linkText, adId } = req.body;

    // Check if user has active stories limit (optional - max 5 active stories)
    const activeStoriesCount = await Story.countDocuments({
      user: req.user._id,
      status: 'active',
      expiresAt: { $gt: new Date() }
    });

    if (activeStoriesCount >= 5) {
      return res.status(400).json({ 
        error: 'لديك 5 ستوري نشطة بالفعل. يرجى الانتظار حتى تنتهي أو حذف بعضها' 
      });
    }

    const story = new Story({
      user: req.user._id,
      type,
      media,
      thumbnail: thumbnail || (type === 'image' ? media : thumbnail),
      caption: caption || '',
      link: link || '',
      linkText: linkText || 'عرض التفاصيل',
      ad: adId || null,
      status: 'pending', // Requires admin approval by default
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    });

    await story.save();
    await story.populate('user ad');

    res.status(201).json({ message: 'تم إضافة الستوري بنجاح', story });
  } catch (error) {
    console.error('Create story error:', error);
    res.status(500).json({ error: 'خطأ في إضافة الستوري' });
  }
});

// Track story view
router.post('/:id/view', authenticate, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ error: 'الستوري غير موجود' });
    }

    // Check if user already viewed
    const existingView = story.views.find(
      v => v.user.toString() === req.user._id.toString()
    );

    if (!existingView) {
      story.views.push({
        user: req.user._id,
        viewedAt: new Date()
      });
      await story.save();
    }

    res.json({ message: 'تم تسجيل المشاهدة' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تسجيل المشاهدة' });
  }
});

// Delete story
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story) {
      return res.status(404).json({ error: 'الستوري غير موجود' });
    }

    // Check ownership or admin
    if (story.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'غير مصرح' });
    }

    await story.deleteOne();

    res.json({ message: 'تم حذف الستوري بنجاح' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في حذف الستوري' });
  }
});

// Admin: Approve/Reject story
router.post('/:id/approve', authenticate, hasPermission('manageAds'), async (req, res) => {
  try {
    const story = await Story.findByIdAndUpdate(
      req.params.id,
      { status: 'active' },
      { new: true }
    );

    if (!story) {
      return res.status(404).json({ error: 'الستوري غير موجود' });
    }

    res.json({ message: 'تم قبول الستوري بنجاح', story });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في قبول الستوري' });
  }
});

router.post('/:id/reject', authenticate, hasPermission('manageAds'), async (req, res) => {
  try {
    const story = await Story.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected' },
      { new: true }
    );

    if (!story) {
      return res.status(404).json({ error: 'الستوري غير موجود' });
    }

    res.json({ message: 'تم رفض الستوري بنجاح', story });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في رفض الستوري' });
  }
});

module.exports = router;

