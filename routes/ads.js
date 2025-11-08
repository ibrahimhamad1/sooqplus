const express = require('express');
const router = express.Router();
const Ad = require('../models/Ad');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Get all ads with filters
router.get('/', async (req, res) => {
  try {
    const {
      category,
      subcategory,
      search,
      location,
      minPrice,
      maxPrice,
      status = 'active',
      page = 1,
      limit = 12,
      sort = '-createdAt'
    } = req.query;

    const query = { status };

    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (location) query.location = new RegExp(location, 'i');
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$text = { $search: search };
    }

    const skip = (Number(page) - 1) * Number(limit);
    
    const ads = await Ad.find(query)
      .populate('category subcategory user country', 'nameAr nameEn username email')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    const total = await Ad.countDocuments(query);

    res.json({
      ads,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get ads error:', error);
    res.status(500).json({ error: 'خطأ في جلب الإعلانات' });
  }
});

// Get single ad
router.get('/:id', async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id)
      .populate('category subcategory user country', 'nameAr nameEn username email avatar');

    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    // Increment views
    ad.views += 1;
    await ad.save();

    res.json({ ad });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الإعلان' });
  }
});

// Create ad
router.post('/', authenticate, [
  body('title').trim().isLength({ min: 3 }).withMessage('العنوان يجب أن يكون 3 أحرف على الأقل'),
  body('description').trim().isLength({ min: 10 }).withMessage('الوصف يجب أن يكون 10 أحرف على الأقل'),
  body('price').isFloat({ min: 0 }).withMessage('السعر غير صحيح'),
  body('category').notEmpty().withMessage('الفئة مطلوبة')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check free ads limit
    const settings = await Settings.getSettings();
    const userAdsCount = await Ad.countDocuments({ user: req.user._id, status: 'active' });
    
    if (userAdsCount >= settings.freeAdsLimit) {
      if (settings.requirePromotionAfterLimit) {
        return res.status(403).json({
          error: settings.limitExceededMessage,
          requiresPromotion: true
        });
      }
    }

    const ad = new Ad({
      ...req.body,
      user: req.user._id,
      status: settings.requireApproval ? 'pending' : 'active'
    });

    await ad.save();
    await ad.populate('category subcategory user country');

    res.status(201).json({ message: 'تم إضافة الإعلان بنجاح', ad });
  } catch (error) {
    console.error('Create ad error:', error);
    res.status(500).json({ error: 'خطأ في إضافة الإعلان' });
  }
});

// Update ad
router.put('/:id', authenticate, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    // Check ownership or admin
    if (ad.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'غير مصرح' });
    }

    Object.assign(ad, req.body);
    await ad.save();
    await ad.populate('category subcategory user country');

    res.json({ message: 'تم تحديث الإعلان بنجاح', ad });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تحديث الإعلان' });
  }
});

// Delete ad
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    // Check ownership or admin
    if (ad.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'غير مصرح' });
    }

    await ad.deleteOne();

    res.json({ message: 'تم حذف الإعلان بنجاح' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في حذف الإعلان' });
  }
});

// Save/Unsave ad
router.post('/:id/save', authenticate, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    const user = await User.findById(req.user._id);
    const index = user.savedAds.indexOf(ad._id);

    if (index > -1) {
      user.savedAds.splice(index, 1);
      await user.save();
      res.json({ message: 'تم إلغاء الحفظ', saved: false });
    } else {
      user.savedAds.push(ad._id);
      await user.save();
      res.json({ message: 'تم الحفظ بنجاح', saved: true });
    }
  } catch (error) {
    res.status(500).json({ error: 'خطأ في حفظ الإعلان' });
  }
});

// Favorite/Unfavorite ad
router.post('/:id/favorite', authenticate, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    const user = await User.findById(req.user._id);
    const index = user.favoriteAds.indexOf(ad._id);

    if (index > -1) {
      user.favoriteAds.splice(index, 1);
      ad.favorites = Math.max(0, ad.favorites - 1);
      await user.save();
      await ad.save();
      res.json({ message: 'تم إلغاء المفضلة', favorited: false });
    } else {
      user.favoriteAds.push(ad._id);
      ad.favorites += 1;
      await user.save();
      await ad.save();
      res.json({ message: 'تم إضافة للمفضلة', favorited: true });
    }
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة للمفضلة' });
  }
});

module.exports = router;

