# أثر | Athar — كل خطوة تترك أثرًا

تطبيق ويب (PWA) لبناء العادات الإيمانية ومتابعتها. React + TypeScript + Vite.

## الوضعان
- **محلي (الافتراضي):** يعمل فورًا بدون أي إعداد. البيانات في `localStorage` على الجهاز فقط.
- **سحابي (Supabase):** حسابات حقيقية وبيانات محفوظة لكل مستخدم بسياسات RLS.

## تشغيل محلي
```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # فحص الأنواع
npm run build      # البناء
```

## تفعيل Supabase
1. أنشئ مشروعًا، ثم نفّذ `supabase/schema.sql` في SQL Editor (آمن لإعادة التشغيل).
2. من Project Settings ← API Keys انسخ **Project URL** و**Publishable key** (`sb_publishable_...`).
3. ضعهما في `public/config.json`:
   ```json
   { "supabaseUrl": "https://xxxx.supabase.co", "supabaseKey": "sb_publishable_..." }
   ```
4. في Authentication ← URL Configuration أضف رابط موقعك إلى Site URL وRedirect URLs.

> ⚠️ **لا تضع مفتاح `sb_secret_` أو `service_role` في أي ملف في المستودع أبدًا.** التطبيق يرفض البدء إن وجده في الإعداد. المفتاح العام وحده آمن للعلن، والأمان الفعلي في سياسات RLS.

## النشر (GitHub Pages)
Settings ← Pages ← Source: **GitHub Actions**. كل push على `main` يبني وينشر تلقائيًا.

## الهيكل
```
src/core      التاريخ، الراوتر (hash)، الإحصاءات، المظهر
src/data      واجهة Store + تنفيذ محلي وسحابي + DataContext
src/auth      بوابة الدخول وشاشة الحساب
src/features  البداية، اليوم، العادات، رحلتي، السجل، حسابي
src/ui        مكوّنات مشتركة
supabase      schema.sql
```
## مواقيت الصلاة
تُحسب فلكيًا على الجهاز (`src/core/prayer.ts`) بدون إنترنت ولا إرسال للموقع، ويُحفظ الموقع في `localStorage` فقط. طرق الحساب: المصرية، رابطة العالم الإسلامي، أم القرى، كراتشي، ISNA، مع مذهب العصر. قد تختلف دقائق قليلة عن التقويم الرسمي.

> بعد التحديث إلى هذا الإصدار أعد تشغيل `supabase/schema.sql` في الوضع السحابي (يضيف جدول `prayer_logs` وعمود `habits.category`).

## خارطة الطريق
المواسم الإيمانية، المحتوى الموثّق بمصادر، لوحة الإدارة، التذكيرات.
