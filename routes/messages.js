const express = require('express');
const router = express.Router();
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { authenticate } = require('../middleware/auth');

// Get conversations
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id
    })
      .populate('participants', 'username email avatar')
      .populate('ad', 'title images')
      .populate('lastMessage')
      .sort('-lastMessageAt');
    
    res.json({ conversations });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب المحادثات' });
  }
});

// Get messages
router.get('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    
    if (!conversation || !conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ error: 'غير مصرح' });
    }
    
    const messages = await Message.find({ conversation: req.params.id })
      .populate('sender', 'username email avatar')
      .sort('createdAt');
    
    // Mark as read
    await Message.updateMany(
      { conversation: req.params.id, sender: { $ne: req.user._id }, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب الرسائل' });
  }
});

// Send message
router.post('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    
    if (!conversation || !conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ error: 'غير مصرح' });
    }
    
    const message = new Message({
      conversation: req.params.id,
      sender: req.user._id,
      content: req.body.content
    });
    
    await message.save();
    
    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();
    
    await message.populate('sender', 'username email avatar');
    
    res.status(201).json({ message });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إرسال الرسالة' });
  }
});

// Create conversation
router.post('/conversations', authenticate, async (req, res) => {
  try {
    const { participantId, adId } = req.body;
    
    // Check if conversation exists
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, participantId] },
      ad: adId || null
    });
    
    if (!conversation) {
      conversation = new Conversation({
        participants: [req.user._id, participantId],
        ad: adId || null
      });
      await conversation.save();
    }
    
    await conversation.populate('participants', 'username email avatar');
    
    res.status(201).json({ conversation });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في إنشاء المحادثة' });
  }
});

module.exports = router;

