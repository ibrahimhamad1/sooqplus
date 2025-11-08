const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// Verify JWT token
exports.authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.cookies?.token || 
                  req.query?.token;

    if (!token) {
      return res.status(401).json({ error: 'غير مصرح - يرجى تسجيل الدخول' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || user.status !== 'active') {
      return res.status(401).json({ error: 'المستخدم غير موجود أو معطل' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'رمز غير صالح' });
  }
};

// Check if user is admin
exports.isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'غير مصرح - تحتاج صلاحيات المدير' });
  }
  next();
};

// Check if user is admin or employee with permission
exports.hasPermission = (permission) => {
  return (req, res, next) => {
    if (req.user.role === 'admin') {
      return next();
    }
    
    if (req.user.role === 'employee' && req.user.employeePermissions[permission]) {
      return next();
    }
    
    return res.status(403).json({ error: 'غير مصرح - لا تملك الصلاحية المطلوبة' });
  };
};

// Generate JWT token
exports.generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
};

