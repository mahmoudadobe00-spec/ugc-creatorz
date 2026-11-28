# رفع UGC Creatorz أونلاين

الخطوات دي بتعملها مرة واحدة. كلها مجانية، ماعدا الدومين.

## 1. قاعدة البيانات (Supabase)

شغّل ملفات `supabase/migrations` بالترتيب في **SQL Editor** (كل ملف ينفع يتشغّل تاني من غير مشاكل):
`0001` → `0009`.

## 2. الإيميلات بالعربي (Resend)

Supabase المجاني بيبعت 2–3 إيميلات بس في الساعة، فلازم Resend:

1. اعمل حساب على resend.com، وضيف الدومين بتاعك (Domains → Add Domain) وحط سجلات الـ DNS اللي بيديهالك.
2. اعمل API Key من Resend.
3. في Supabase: **Authentication → Emails → SMTP Settings** → فعّل Custom SMTP:
   - Host: `smtp.resend.com` · Port: `465`
   - Username: `resend` · Password: الـ API Key
   - Sender email: مثلًا `no-reply@<دومينك>` · Sender name: `UGC Creatorz`
4. في **Authentication → Emails → Templates**، الصق:
   - **Confirm signup** ← `supabase/email-templates/confirm-signup.html`
   - **Reset password** ← `supabase/email-templates/reset-password.html`
   (العنوان المقترح مكتوب أول كل ملف).

## 3. الموقع (Netlify)

1. ارفع المشروع على GitHub (repo خاص).
2. على netlify.com: **Add new site → Import from Git** واختار الـ repo. Netlify بيعرف Next.js لوحده.
3. في **Site settings → Environment variables** ضيف:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = عنوان الموقع (مثلًا `https://ugccreatorz.com`)
4. **Domain management** → اربط الدومين.

## 4. ربط الموقع بـ Supabase

في Supabase: **Authentication → URL Configuration**:
- **Site URL**: عنوان الموقع.
- **Redirect URLs**: ضيف `https://<دومينك>/**` (وسيب `http://localhost:3000/**` للتجربة).

## 5. قبل الإطلاق

1. شغّل `supabase/seed/cleanup_test_data.sql` عشان تمسح الحسابات التجريبية.
2. اعمل حسابك بإيميلك، وخليه أدمن:
   ```sql
   update profiles set role = 'admin', verification = 'verified'
   where id = (select id from auth.users where email = 'إيميلك');
   ```
3. راجع صفحات `/terms` و `/privacy` مع محامي.
