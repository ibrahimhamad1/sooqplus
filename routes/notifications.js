const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');

// Get user notifications
router.get('/', authenticate, async (req, res) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { user: req.user._id },
        { user: null } // Global notifications
      ],
      isActive: true,
      $or: [
        { expiryDate: null },
        { expiryDate: { $gte: new Date() } }
      ]
    })
      .sort('-createdAt')
      .limit(50);
    
    res.json({ notifications });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الإشعارات' });
  }
});

// Mark as read
router.post('/:id/read', authenticate, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, {
      isRead: true
    });
    
    res.json({ message: 'تم تحديد الإشعار كمقروء' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تحديث الإشعار' });
  }
});

module.exports = router;

