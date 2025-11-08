const express = require('express');
const router = express.Router();
const passport = require('passport');
const crypto = require('crypto');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const { generateToken, authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Register
router.post('/register', [
  body('username').trim().isLength({ min: 3 }).withMessage('اسم المستخدم يجب أن يكون 3 أحرف على الأقل'),
  body('email').isEmail().withMessage('البريد الإلكتروني غير صحيح'),
  body('password').isLength({ min: 6 }).withMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, phone, fullName } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'المستخدم موجود بالفعل' });
    }

    // Create user
    const user = new User({
      username,
      email: email.toLowerCase(),
      password,
      phone,
      fullName
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'تم التسجيل بنجاح',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'خطأ في التسجيل' });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().withMessage('البريد الإلكتروني غير صحيح'),
  body('password').notEmpty().withMessage('كلمة المرور مطلوبة')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, deviceId, deviceInfo } = req.body;

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'حسابك معطل' });
    }

    // Update device info
    if (deviceId && deviceInfo) {
      const deviceIndex = user.devices.findIndex(d => d.deviceId === deviceId);
      if (deviceIndex >= 0) {
        user.devices[deviceIndex].lastLogin = new Date();
        user.devices[deviceIndex].deviceInfo = deviceInfo;
      } else {
        user.devices.push({ deviceId, deviceInfo, lastLogin: new Date() });
      }
      await user.save();
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        wallet: user.wallet
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'خطأ في تسجيل الدخول' });
  }
});

// Forgot Password
router.post('/forgot-password', [
  body('email').isEmail().withMessage('البريد الإلكتروني غير صحيح')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if user exists for security
      return res.json({ message: 'إذا كان البريد موجوداً، سيتم إرسال رابط إعادة التعيين' });
    }

    // Generate reset token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    // Save reset token
    await PasswordReset.create({
      email: email.toLowerCase(),
      token,
      expiresAt
    });

    // Send email
    const resetUrl = `${req.headers.origin || process.env.FRONTEND_URL}/reset-password?token=${token}`;
    
    if (transporter && process.env.SMTP_USER) {
      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject: 'إعادة تعيين كلمة المرور - السوق بلس',
        html: `
          <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>إعادة تعيين كلمة المرور</h2>
            <p>مرحباً ${user.username},</p>
            <p>لقد طلبت إعادة تعيين كلمة المرور. اضغط على الرابط التالي:</p>
            <p><a href="${resetUrl}" style="background: #ff6b35; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">إعادة تعيين كلمة المرور</a></p>
            <p>أو انسخ الرابط التالي:</p>
            <p>${resetUrl}</p>
            <p>هذا الرابط صالح لمدة ساعة واحدة فقط.</p>
            <p>إذا لم تطلب هذا، يمكنك تجاهل هذه الرسالة.</p>
          </div>
        `
      });
    }

    res.json({ message: 'إذا كان البريد موجوداً، سيتم إرسال رابط إعادة التعيين' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'خطأ في إرسال رابط إعادة التعيين' });
  }
});

// Reset Password
router.post('/reset-password', [
  body('token').notEmpty().withMessage('رمز إعادة التعيين مطلوب'),
  body('password').isLength({ min: 6 }).withMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, password } = req.body;

    // Find reset token
    const resetToken = await PasswordReset.findOne({ token, used: false });
    if (!resetToken || resetToken.expiresAt < new Date()) {
      return res.status(400).json({ error: 'الرمز غير صحيح أو منتهي الصلاحية' });
    }

    // Find user
    const user = await User.findOne({ email: resetToken.email });
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    // Update password
    user.password = password;
    await user.save();

    // Mark token as used
    resetToken.used = true;
    await resetToken.save();

    res.json({ message: 'تم إعادة تعيين كلمة المرور بنجاح' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'خطأ في إعادة تعيين كلمة المرور' });
  }
});

// Google OAuth
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}));

router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  async (req, res) => {
    try {
      const { id, emails, displayName, photos } = req.user;
      const email = emails[0].value;
      const avatar = photos[0]?.value || '';

      // Find or create user
      let user = await User.findOne({ email: email.toLowerCase() });
      
      if (!user) {
        user = new User({
          username: displayName.replace(/\s/g, '').toLowerCase() + id.slice(0, 5),
          email: email.toLowerCase(),
          password: crypto.randomBytes(16).toString('hex'), // Random password
          fullName: displayName,
          avatar,
          isVerified: true,
          oauthProvider: 'google',
          oauthId: id
        });
        await user.save();
      } else {
        // Update OAuth info
        user.oauthProvider = 'google';
        user.oauthId = id;
        if (avatar) user.avatar = avatar;
        await user.save();
      }

      const token = generateToken(user._id);

      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth-callback.html?token=${token}`);
    } catch (error) {
      console.error('Google OAuth error:', error);
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login.html?error=oauth_failed`);
    }
  }
);

// Facebook OAuth
router.get('/facebook', passport.authenticate('facebook', {
  scope: ['email']
}));

router.get('/facebook/callback',
  passport.authenticate('facebook', { session: false }),
  async (req, res) => {
    try {
      const { id, email, name, picture } = req.user;
      const avatar = picture?.data?.url || '';

      // Find or create user
      let user = await User.findOne({ email: email?.toLowerCase() || `facebook_${id}@temp.com` });
      
      if (!user) {
        user = new User({
          username: name.replace(/\s/g, '').toLowerCase() + id.slice(0, 5),
          email: email?.toLowerCase() || `facebook_${id}@temp.com`,
          password: crypto.randomBytes(16).toString('hex'),
          fullName: name,
          avatar,
          isVerified: true,
          oauthProvider: 'facebook',
          oauthId: id
        });
        await user.save();
      } else {
        user.oauthProvider = 'facebook';
        user.oauthId = id;
        if (avatar) user.avatar = avatar;
        await user.save();
      }

      const token = generateToken(user._id);

      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth-callback.html?token=${token}`);
    } catch (error) {
      console.error('Facebook OAuth error:', error);
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login.html?error=oauth_failed`);
    }
  }
);

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('savedAds favoriteAds');
    
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب بيانات المستخدم' });
  }
});

// Logout (client-side token removal)
router.post('/logout', authenticate, (req, res) => {
  res.json({ message: 'تم تسجيل الخروج بنجاح' });
});

module.exports = router;
