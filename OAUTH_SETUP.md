# إعداد OAuth (Google & Facebook)

## إعداد Google OAuth

### 1. إنشاء مشروع في Google Cloud Console

1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com)
2. أنشئ مشروع جديد أو اختر مشروع موجود
3. فعّل **Google+ API**:
   - اذهب إلى **APIs & Services** → **Library**
   - ابحث عن "Google+ API"
   - اضغط **Enable**

### 2. إنشاء OAuth 2.0 Credentials

1. اذهب إلى **APIs & Services** → **Credentials**
2. اضغط **Create Credentials** → **OAuth client ID**
3. إذا طُلب منك، أكمل **OAuth consent screen**:
   - اختر **External** (للاستخدام العام)
   - املأ المعلومات المطلوبة
   - أضف **Authorized domains**
4. في **Create OAuth client ID**:
   - **Application type**: Web application
   - **Name**: Souk Plus
   - **Authorized JavaScript origins**: 
     - `http://localhost:3000` (للتطوير)
     - `https://yourdomain.com` (للإنتاج)
   - **Authorized redirect URIs**:
     - `http://localhost:3000/api/auth/google/callback` (للتطوير)
     - `https://yourdomain.com/api/auth/google/callback` (للإنتاج)
5. اضغط **Create**
6. انسخ **Client ID** و **Client Secret**

### 3. إضافة في ملف `.env`

```env
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
# أو للإنتاج:
# GOOGLE_CALLBACK_URL=https://yourdomain.com/api/auth/google/callback
```

## إعداد Facebook OAuth

### 1. إنشاء تطبيق في Facebook

1. اذهب إلى [Facebook Developers](https://developers.facebook.com)
2. اضغط **My Apps** → **Create App**
3. اختر **Consumer** كـ App Type
4. املأ معلومات التطبيق:
   - **App Display Name**: Souk Plus
   - **App Contact Email**: your-email@example.com
5. اضغط **Create App**

### 2. إضافة Facebook Login

1. في لوحة التحكم، ابحث عن **Facebook Login**
2. اضغط **Set Up**
3. اختر **Web**
4. في **Settings** → **Basic**:
   - أضف **App Domains**: `yourdomain.com`
   - أضف **Site URL**: `https://yourdomain.com`
5. في **Settings** → **Facebook Login** → **Settings**:
   - أضف **Valid OAuth Redirect URIs**:
     - `http://localhost:3000/api/auth/facebook/callback` (للتطوير)
     - `https://yourdomain.com/api/auth/facebook/callback` (للإنتاج)
6. في **Settings** → **Basic**:
   - انسخ **App ID** و **App Secret**

### 3. إضافة في ملف `.env`

```env
FACEBOOK_APP_ID=your_facebook_app_id_here
FACEBOOK_APP_SECRET=your_facebook_app_secret_here
FACEBOOK_CALLBACK_URL=http://localhost:3000/api/auth/facebook/callback
# أو للإنتاج:
# FACEBOOK_CALLBACK_URL=https://yourdomain.com/api/auth/facebook/callback
```

## اختبار OAuth

### 1. تشغيل الخادم

```bash
npm run dev
```

### 2. اختبار Google

1. افتح `http://localhost:3000/login.html`
2. اضغط **تسجيل الدخول بـ Google**
3. سينقلك إلى Google للموافقة
4. بعد الموافقة، سيعود إلى الموقع مسجلاً دخولاً

### 3. اختبار Facebook

1. افتح `http://localhost:3000/login.html`
2. اضغط **تسجيل الدخول بـ Facebook**
3. سينقلك إلى Facebook للموافقة
4. بعد الموافقة، سيعود إلى الموقع مسجلاً دخولاً

## ملاحظات مهمة

1. **في الإنتاج**: غيّر جميع URLs من `localhost` إلى نطاقك الفعلي
2. **App Secret**: لا تشارك App Secret أبداً
3. **HTTPS**: في الإنتاج، يجب استخدام HTTPS
4. **Domains**: تأكد من إضافة جميع Domains المطلوبة

## استكشاف الأخطاء

### خطأ: "redirect_uri_mismatch"

- تأكد من أن Redirect URI في `.env` يطابق تماماً ما في Google/Facebook
- تأكد من استخدام `http://` أو `https://` بشكل صحيح

### خطأ: "invalid_client"

- تأكد من أن Client ID و Secret صحيحة
- تأكد من نسخها بدون مسافات إضافية

### خطأ: "access_denied"

- المستخدم رفض الموافقة
- أو التطبيق غير مفعّل في Facebook

## الأمان

1. **لا ترفع `.env`** إلى Git
2. استخدم **متغيرات البيئة** في الإنتاج
3. فعّل **HTTPS** في الإنتاج
4. راجع **OAuth consent screen** بانتظام

