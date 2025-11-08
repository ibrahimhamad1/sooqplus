# دليل البدء السريع

## التثبيت السريع

### 1. تثبيت المتطلبات

```bash
npm install
```

### 2. إعداد قاعدة البيانات

#### خيار 1: MongoDB محلي
```bash
# تأكد من تثبيت MongoDB وتشغيله
mongod
```

#### خيار 2: MongoDB Atlas (موصى به)
1. أنشئ حساب على [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. أنشئ Cluster مجاني
3. احصل على Connection String

### 3. إعداد ملف البيئة

```bash
# انسخ ملف المثال
cp .env.example .env

# عدّل الملف
nano .env
```

أضف:
```env
MONGODB_URI=mongodb://localhost:27017/soukplus
# أو MongoDB Atlas:
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/soukplus

JWT_SECRET=your-secret-key-here
PORT=3000
```

### 4. تهيئة قاعدة البيانات

```bash
npm run init-db
```

سيتم إنشاء:
- حساب مدير افتراضي
- فئات افتراضية
- دولة افتراضية (العراق)
- طرق دفع افتراضية

**الحساب الافتراضي:**
- البريد: `admin@soukplus.com`
- كلمة المرور: `admin123`

### 5. تشغيل التطبيق

```bash
# وضع التطوير
npm run dev

# أو وضع الإنتاج
npm start
```

افتح المتصفح: `http://localhost:3000`

## إعداد الدفع (اختياري)

### Stripe

1. أنشئ حساب على [Stripe](https://stripe.com)
2. احصل على Test Keys من Dashboard
3. أضف في `.env`:
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### PayPal

1. أنشئ حساب على [PayPal Developer](https://developer.paypal.com)
2. أنشئ تطبيق جديد
3. أضف في `.env`:
```env
PAYPAL_CLIENT_ID=your_client_id
PAYPAL_CLIENT_SECRET=your_client_secret
PAYPAL_MODE=sandbox
```

## الملفات المهمة

- `server.js` - الخادم الرئيسي
- `api.js` - API Helper للواجهة
- `models/` - نماذج قاعدة البيانات
- `routes/` - مسارات API
- `.env` - متغيرات البيئة (لا ترفعه!)

## النشر

راجع `DEPLOYMENT.md` للتفاصيل الكاملة.

## الدعم

- راجع `README.md` للوثائق الكاملة
- راجع `DEPLOYMENT.md` لدليل النشر

## ملاحظات

- تأكد من تغيير `JWT_SECRET` في الإنتاج
- استخدم HTTPS في الإنتاج
- لا تشارك ملف `.env`
- قم بعمل نسخ احتياطي لقاعدة البيانات بانتظام

