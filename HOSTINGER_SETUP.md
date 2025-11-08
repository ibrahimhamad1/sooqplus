# إعداد Hostinger - دليل كامل

## قواعد البيانات المدعومة في Hostinger

Hostinger يدعم:
1. **MySQL/MariaDB** ✅ (الأكثر شيوعاً)
2. **PostgreSQL** ✅ (في بعض الخطط)
3. **MongoDB** ⚠️ (غير مدعوم مباشرة، استخدم MongoDB Atlas)

## الإعداد على Hostinger

### 1. إعداد MySQL (الموصى به)

#### أ. إنشاء قاعدة البيانات

1. سجل الدخول إلى **hPanel**
2. اذهب إلى **Databases** → **MySQL Databases**
3. أنشئ قاعدة بيانات جديدة:
   - اسم قاعدة البيانات: `soukplus`
   - اسم المستخدم: `soukplus_user`
   - كلمة المرور: (اختر كلمة مرور قوية)
4. احفظ المعلومات

#### ب. استيراد Schema

1. اذهب إلى **phpMyAdmin**
2. اختر قاعدة البيانات `soukplus`
3. انسخ محتوى ملف `database/mysql-schema.sql`
4. الصق في تبويب **SQL** واضغط **Go**

#### ج. إعداد ملف البيئة

في ملف `.env`:
```env
USE_MYSQL=true
MYSQL_HOST=localhost
MYSQL_USER=soukplus_user
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=soukplus
MYSQL_PORT=3306
```

### 2. استخدام PHP API (موصى به لـ Hostinger)

Hostinger يدعم PHP بشكل ممتاز. استخدم API PHP الموجود في `api/php/`

#### أ. رفع الملفات

1. ارفع مجلد `api/php/` إلى `public_html/api/php/`
2. ارفع ملفات Node.js إلى `public_html/` (إذا كنت تستخدم Node.js)

#### ب. إعداد PHP

في `api/php/config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'soukplus_user');
define('DB_PASS', 'your_password');
define('DB_NAME', 'soukplus');
```

#### ج. إعداد .htaccess

أنشئ ملف `.htaccess` في `public_html/`:
```apache
RewriteEngine On
RewriteBase /

# Redirect API calls to PHP
RewriteRule ^api/php/(.*)$ api/php/index.php [L,QSA]

# Node.js (if using)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^api/(.*)$ http://localhost:3000/api/$1 [P,L]
```

### 3. استخدام Node.js على Hostinger

Hostinger يدعم Node.js في بعض الخطط:

#### أ. إعداد Node.js

1. في **hPanel** → **Advanced** → **Node.js**
2. اختر إصدار Node.js (18 أو أحدث)
3. حدد مجلد التطبيق
4. حدد ملف البدء: `server.js`
5. اضغط **Create**

#### ب. متغيرات البيئة

في إعدادات Node.js في hPanel:
```
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret
USE_MYSQL=true
MYSQL_HOST=localhost
...
```

### 4. استخدام MongoDB Atlas (بديل)

بما أن Hostinger لا يدعم MongoDB مباشرة:

1. أنشئ حساب على [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. أنشئ Cluster مجاني
3. احصل على Connection String
4. أضف في `.env`:
```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/soukplus
USE_MYSQL=false
```

### 5. استخدام Firebase (اختياري)

1. أنشئ مشروع في [Firebase Console](https://console.firebase.google.com)
2. احصل على Service Account JSON
3. أضف في `.env`:
```env
USE_FIREBASE=true
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
```

## إعداد OAuth (Google & Facebook)

### Google OAuth

1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com)
2. أنشئ مشروع جديد
3. فعّل Google+ API
4. أنشئ OAuth 2.0 Credentials
5. أضف Redirect URI: `https://yourdomain.com/api/auth/google/callback`
6. انسخ Client ID و Secret

### Facebook OAuth

1. اذهب إلى [Facebook Developers](https://developers.facebook.com)
2. أنشئ تطبيق جديد
3. أضف Facebook Login
4. أضف Redirect URI: `https://yourdomain.com/api/auth/facebook/callback`
5. انسخ App ID و Secret

## إعداد البريد الإلكتروني

في Hostinger، يمكنك استخدام:

### خيار 1: SMTP Hostinger

```env
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=587
SMTP_USER=your-email@yourdomain.com
SMTP_PASS=your-email-password
```

### خيار 2: Gmail

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## هيكل الملفات الموصى به

```
public_html/
├── api/
│   └── php/          # PHP API
│       ├── index.php
│       ├── config.php
│       ├── database.php
│       ├── auth.php
│       └── ...
├── uploads/          # الملفات المرفوعة
├── index.html
├── admin.html
├── ...
└── .htaccess
```

## نصائح الأداء

1. **استخدم MySQL** - أسرع على Hostinger
2. **فعّل Caching** - استخدم Redis أو Memcached
3. **ضغط الملفات** - فعّل Gzip
4. **CDN** - استخدم Cloudflare
5. **تحسين الصور** - استخدم WebP

## الدعم

- [Hostinger Support](https://www.hostinger.com/support)
- [Hostinger Docs](https://support.hostinger.com)

