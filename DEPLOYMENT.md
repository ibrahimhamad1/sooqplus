# دليل النشر على الإنترنت

## متطلبات النشر

1. **قاعدة بيانات MongoDB**
   - محلي: MongoDB محلي
   - سحابي: MongoDB Atlas (موصى به)

2. **حسابات الدفع**
   - Stripe (للدفع بالبطاقات)
   - PayPal (للدفع عبر PayPal)

3. **منصة النشر**
   - Heroku
   - Vercel
   - Netlify
   - DigitalOcean
   - AWS
   - Azure

## خطوات النشر على Heroku

### 1. إعداد المشروع

```bash
# تأكد من وجود package.json
npm install

# أنشئ ملف Procfile
echo "web: node server.js" > Procfile
```

### 2. إنشاء تطبيق Heroku

```bash
# تسجيل الدخول
heroku login

# إنشاء تطبيق
heroku create your-app-name

# إضافة MongoDB Atlas
heroku addons:create mongolab:sandbox
# أو استخدم MongoDB Atlas مباشرة
```

### 3. إعداد متغيرات البيئة

```bash
# JWT Secret
heroku config:set JWT_SECRET=your-super-secret-key

# MongoDB URI (إذا كنت تستخدم Atlas)
heroku config:set MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/soukplus

# Stripe
heroku config:set STRIPE_SECRET_KEY=sk_live_...
heroku config:set STRIPE_PUBLISHABLE_KEY=pk_live_...

# PayPal
heroku config:set PAYPAL_CLIENT_ID=your_client_id
heroku config:set PAYPAL_CLIENT_SECRET=your_client_secret
heroku config:set PAYPAL_MODE=production
```

### 4. النشر

```bash
# إضافة Heroku كـ remote
heroku git:remote -a your-app-name

# النشر
git push heroku main
```

### 5. تهيئة قاعدة البيانات

```bash
# تشغيل سكريبت التهيئة
heroku run node init-db.js
```

## النشر على Vercel

### 1. إعداد vercel.json

```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server.js"
    },
    {
      "src": "/(.*)",
      "dest": "server.js"
    }
  ]
}
```

### 2. النشر

```bash
# تثبيت Vercel CLI
npm i -g vercel

# النشر
vercel

# النشر للإنتاج
vercel --prod
```

### 3. إعداد متغيرات البيئة

في لوحة تحكم Vercel:
- Settings → Environment Variables
- أضف جميع المتغيرات من `.env`

## النشر على Netlify

### 1. إعداد netlify.toml

```toml
[build]
  command = "npm install"
  publish = "."

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/api/:splat"
  status = 200
```

### 2. النشر

- ارفع المشروع إلى GitHub
- اربطه بـ Netlify
- أضف متغيرات البيئة في Settings

## النشر على DigitalOcean

### 1. إنشاء Droplet

- اختر Ubuntu 22.04
- اختر الخطة المناسبة

### 2. إعداد الخادم

```bash
# تحديث النظام
sudo apt update && sudo apt upgrade -y

# تثبيت Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# تثبيت MongoDB
# أو استخدم MongoDB Atlas

# تثبيت PM2
sudo npm install -g pm2

# نسخ المشروع
git clone your-repo-url
cd your-project

# تثبيت التبعيات
npm install

# إعداد .env
nano .env
```

### 3. تشغيل التطبيق

```bash
# تشغيل مع PM2
pm2 start server.js --name soukplus
pm2 save
pm2 startup
```

### 4. إعداد Nginx

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## إعداد MongoDB Atlas

### 1. إنشاء حساب

1. اذهب إلى [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. أنشئ حساب مجاني
3. أنشئ Cluster جديد

### 2. إعداد قاعدة البيانات

1. اضغط على "Connect"
2. اختر "Connect your application"
3. انسخ Connection String
4. استبدل `<password>` بكلمة المرور

### 3. إعداد Network Access

1. اضغط على "Network Access"
2. أضف IP Address أو `0.0.0.0/0` للسماح من أي مكان

## إعداد Stripe

### 1. إنشاء حساب

1. اذهب إلى [Stripe](https://stripe.com)
2. أنشئ حساب
3. انتقل إلى Developers → API keys

### 2. الحصول على المفاتيح

- **Test Mode**: للمطورين
- **Live Mode**: للإنتاج

انسخ:
- Secret Key: `sk_test_...` أو `sk_live_...`
- Publishable Key: `pk_test_...` أو `pk_live_...`

### 3. إعداد Webhooks

1. Developers → Webhooks
2. أضف endpoint: `https://your-domain.com/api/payments/webhook`
3. اختر الأحداث: `checkout.session.completed`
4. انسخ Webhook Secret

## إعداد PayPal

### 1. إنشاء حساب

1. اذهب إلى [PayPal Developer](https://developer.paypal.com)
2. أنشئ حساب
3. أنشئ تطبيق جديد

### 2. الحصول على المفاتيح

- Client ID
- Client Secret

### 3. إعداد Webhooks

1. أضف Webhook URL
2. اختر الأحداث المطلوبة

## نصائح الأمان

1. **استخدم HTTPS دائماً**
2. **لا تشارك `.env`**
3. **استخدم مفاتيح الإنتاج في الإنتاج فقط**
4. **فعّل Rate Limiting**
5. **راقب السجلات**

## الصيانة

### تحديث التطبيق

```bash
git pull
npm install
pm2 restart soukplus
```

### النسخ الاحتياطي

```bash
# نسخ احتياطي لقاعدة البيانات
mongodump --uri="your-mongodb-uri" --out=backup

# استعادة
mongorestore --uri="your-mongodb-uri" backup
```

## الدعم

للمساعدة، راجع:
- [MongoDB Atlas Docs](https://docs.atlas.mongodb.com)
- [Stripe Docs](https://stripe.com/docs)
- [PayPal Docs](https://developer.paypal.com/docs)

