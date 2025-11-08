const express = require('express');
const router = express.Router();
const Analytics = require('../models/Analytics');
const Ad = require('../models/Ad');
const { authenticate, hasPermission } = require('../middleware/auth');

// Track page view
router.post('/track', async (req, res) => {
  try {
    const analytics = new Analytics({
      ...req.body,
      date: new Date().toISOString().split('T')[0]
    });
    await analytics.save();
    res.json({ message: 'تم تسجيل الزيارة' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تسجيل الزيارة' });
  }
});

// Get analytics (admin only)
router.get('/', authenticate, hasPermission('viewAnalytics'), async (req, res) => {
  try {
    const { period = '7' } = req.query;
    const days = Number(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Visitors stats
    const totalVisitors = await Analytics.countDocuments();
    const todayVisitors = await Analytics.countDocuments({
      date: new Date().toISOString().split('T')[0]
    });
    const weekVisitors = await Analytics.countDocuments({
      date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    });
    const monthVisitors = await Analytics.countDocuments({
      date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    });

    // Ad views
    const totalAdViews = await Ad.aggregate([
      { $group: { _id: null, total: { $sum: '$views' } } }
    ]);
    const totalAdViewsCount = totalAdViews[0]?.total || 0;

    // Visitors chart data
    const visitorsData = await Analytics.aggregate([
      {
        $match: {
          date: { $gte: startDate.toISOString().split('T')[0] }
        }
      },
      {
        $group: {
          _id: '$date',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Category distribution
    const categoryData = await Ad.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      },
      { $limit: 10 }
    ]);

    res.json({
      totalVisitors,
      todayVisitors,
      weekVisitors,
      monthVisitors,
      totalAdViews: totalAdViewsCount,
      clickRate: '0%', // Calculate based on clicks/views
      visitorsChart: visitorsData,
      categoryChart: categoryData
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'خطأ في جلب التحليلات' });
  }
});

module.exports = router;

