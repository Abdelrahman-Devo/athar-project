# أثر | Athar — كل خطوة تترك أثرًا

React + TypeScript + Vite + Tailwind + Supabase، مع PWA قابل للتثبيت.

## التشغيل محليًا
1. `npm install`
2. أنشئ مشروعًا في https://supabase.com ثم نفّذ `supabase/schema.sql` في SQL Editor.
3. انسخ `.env.example` إلى `.env` وضع `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` (المفتاح العام anon فقط، لا تضع service_role أبدًا).
4. في Supabase → Authentication → URL Configuration أضف رابط موقعك (و `http://localhost:5173`) إلى Redirect URLs.
5. `npm run dev`

## أول مدير
سجّل حسابًا من التطبيق، ثم نفّذ في SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
```

## النشر (Vercel أو Netlify أو Cloudflare Pages)
- Build: `npm run build` — Output: `dist`
- أضف المتغيرين في إعدادات المنصة.
- أضف إعادة توجيه SPA: كل المسارات إلى `/index.html`.
- HTTPS مطلوب للتثبيت (توفره هذه المنصات تلقائيًا).

## التثبيت على Android
افتح الرابط في Chrome ← القائمة ⋮ ← «تثبيت التطبيق» / «Add to Home screen».

## استكشاف الأخطاء
- **تظهر صفحة «إعداد Supabase مطلوب»:** المتغيران `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` غير مضافين في منصة النشر. أضفهما ثم أعد النشر (Redeploy)، فهما يُدمجان وقت البناء.
- **404 عند فتح /login مباشرة:** تأكد من وجود إعادة توجيه SPA (الملفات `vercel.json` و `public/_redirects` مضافة).
- **التسجيل لا يعمل:** تأكد من تنفيذ `supabase/schema.sql` ومن إضافة رابط موقعك في Authentication → URL Configuration.
