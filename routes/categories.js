const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Subcategory = require('../models/Subcategory');
const { authenticate, hasPermission } = require('../middleware/auth');

// Get all categories
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate('subcategories')
      .sort('order');
    
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الفئات' });
  }
});

// Get single category
router.get('/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate('subcategories');
    
    if (!category) {
      return res.status(404).json({ error: 'الفئة غير موجودة' });
    }
    
    res.json({ category });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الفئة' });
  }
});

// Create category (admin only)
router.post('/', authenticate, hasPermission('manageCategories'), async (req, res) => {
  try {
    const category = new Category(req.body);
    await category.save();
    res.status(201).json({ message: 'تم إضافة الفئة بنجاح', category });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة الفئة' });
  }
});

// Update category (admin only)
router.put('/:id', authenticate, hasPermission('manageCategories'), async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!category) {
      return res.status(404).json({ error: 'الفئة غير موجودة' });
    }
    
    res.json({ message: 'تم تحديث الفئة بنجاح', category });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في تحديث الفئة' });
  }
});

// Delete category (admin only)
router.delete('/:id', authenticate, hasPermission('manageCategories'), async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'تم حذف الفئة بنجاح' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في حذف الفئة' });
  }
});

// Create subcategory
router.post('/:categoryId/subcategories', authenticate, hasPermission('manageCategories'), async (req, res) => {
  try {
    const subcategory = new Subcategory({
      ...req.body,
      category: req.params.categoryId
    });
    
    await subcategory.save();
    
    // Add to category
    const category = await Category.findById(req.params.categoryId);
    category.subcategories.push(subcategory._id);
    await category.save();
    
    res.status(201).json({ message: 'تم إضافة القسم الفرعي بنجاح', subcategory });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إضافة القسم الفرعي' });
  }
});

module.exports = router;

