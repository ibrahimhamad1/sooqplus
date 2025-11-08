# السوق بلس - منصة إعلانات كاملة

منصة إعلانات كاملة مع قاعدة بيانات حقيقية وطرق دفع حقيقية، جاهزة للنشر على الإنترنت.

## المميزات

✅ قاعدة بيانات MongoDB حقيقية  
✅ نظام مصادقة JWT آمن  
✅ تكامل دفع حقيقي (Stripe & PayPal)  
✅ رفع ملفات (صور وفيديوهات)  
✅ لوحة تحكم إدارية كاملة  
✅ نظام رسائل ومحادثات  
✅ إشعارات  
✅ تحليلات وإحصائيات  
✅ تصميم متجاوب (موبايل، تابلت، لابتوب)  
✅ دعم جميع المنصات  

## التثبيت

### 1. تثبيت المتطلبات

```bash
npm install
```

### 2. إعداد قاعدة البيانات

#### خيار 1: MongoDB محلي
- قم بتثبيت MongoDB على جهازك
- تأكد من تشغيل MongoDB

#### خيار 2: MongoDB Atlas (موصى به للنشر)
- أنشئ حساب على [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- أنشئ قاعدة بيانات جديدة
- احصل على رابط الاتصال (Connection String)

### 3. إعداد ملف البيئة

انسخ ملف `.env.example` إلى `.env` واملأ البيانات:

```bash
cp .env.example .env
```

عدّل الملف `.env`:

```env
MONGODB_URI=mongodb://localhost:27017/soukplus
# أو MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/soukplus

JWT_SECRET=your-super-secret-key-change-this
PORT=3000

# Stripe (للدفع)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

# PayPal (للدفع)
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
PAYPAL_MODE=sandbox
```

### 4. تشغيل التطبيق

#### وضع التطوير:
```bash
npm run dev
```

#### وضع الإنتاج:
```bash
npm start
```

افتح المتصفح على: `http://localhost:3000`

## النشر على الإنترنت

### Heroku

1. أنشئ حساب على [Heroku](https://www.heroku.com)
2. ثبت Heroku CLI
3. قم بتسجيل الدخول:
```bash
heroku login
```
4. أنشئ تطبيق جديد:
```bash
heroku create your-app-name
```
5. أضف MongoDB Atlas:
```bash
heroku addons:create mongolab:sandbox
```
6. أضف متغيرات البيئة:
```bash
heroku config:set JWT_SECRET=your-secret-key
heroku config:set STRIPE_SECRET_KEY=sk_live_...
```
7. انشر التطبيق:
```bash
git push heroku main
```

### Vercel / Netlify

هذه المنصات تدعم Node.js. قم برفع المشروع وضبط متغيرات البيئة.

### DigitalOcean / AWS / Azure

اتبع إرشادات النشر الخاصة بكل منصة.

## إعدادات الدفع

### Stripe

1. أنشئ حساب على [Stripe](https://stripe.com)
2. احصل على المفاتيح من Dashboard
3. أضفها في ملف `.env`

### PayPal

1. أنشئ حساب على [PayPal Developer](https://developer.paypal.com)
2. أنشئ تطبيق جديد
3. احصل على Client ID و Secret
4. أضفها في ملف `.env`

## الحساب الافتراضي للمدير

عند أول تشغيل، قم بإنشاء حساب مدير من خلال:

1. سجل حساب جديد من واجهة الموقع
2. في قاعدة البيانات، غيّر `role` إلى `admin`:
```javascript
db.users.updateOne(
  { email: "your-email@example.com" },
  { $set: { role: "admin" } }
)
```

أو استخدم MongoDB Compass أو أي أداة أخرى.

## البنية

```
├── models/          # نماذج قاعدة البيانات
├── routes/          # مسارات API
├── middleware/        # Middleware (المصادقة)
├── uploads/          # الملفات المرفوعة
├── server.js         # ملف الخادم الرئيسي
├── api.js           # API Helper للواجهة
└── package.json      # التبعيات
```

## API Endpoints

### المصادقة
- `POST /api/auth/register` - تسجيل جديد
- `POST /api/auth/login` - تسجيل دخول
- `GET /api/auth/me` - بيانات المستخدم الحالي

### الإعلانات
- `GET /api/ads` - جلب جميع الإعلانات
- `GET /api/ads/:id` - جلب إعلان واحد
- `POST /api/ads` - إنشاء إعلان
- `PUT /api/ads/:id` - تحديث إعلان
- `DELETE /api/ads/:id` - حذف إعلان

### الدفع
- `POST /api/payments/create` - إنشاء دفع
- `POST /api/payments/verify/:id` - التحقق من الدفع
- `GET /api/payments/methods` - طرق الدفع المتاحة

### رفع الملفات
- `POST /api/upload/image` - رفع صورة
- `POST /api/upload/images` - رفع عدة صور
- `POST /api/upload/video` - رفع فيديو

## الدعم

للمساعدة والدعم، راجع الوثائق أو تواصل مع فريق الدعم.

## الترخيص

ISC
