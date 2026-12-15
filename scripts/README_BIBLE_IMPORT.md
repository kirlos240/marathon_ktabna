# استيراد الكتاب المقدس الكامل إلى Supabase

هذا السكربت يقرأ ملفات `.doc` الموجودة في مجلد `bible data/` ويرفعها إلى جدولي `bible_books` و `bible_verses` في Supabase.

## المتطلبات
1. Python 3.10+
2. تثبيت المكتبات المطلوبة:
   ```bash
   pip install supabase python-dotenv pywin32
   ```
   *(ملاحظة: على Windows يستخدم `pywin32` برنامج Microsoft Word لقراءة ملفات `.doc` القديمة، أو يمكنك تثبيت LibreOffice `soffice` كبديل).*
3. التأكد من تشغيل ملف Migration المرحلة الخامسة أولاً في Supabase:
   `supabase/migrations/005_phase5_advanced_and_full_bible.sql`
4. إضافة متغيرات البيئة في `.env` (أو تمريرها في الطرفية):
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

## التشغيل
```bash
python scripts/import_local_bible.py
```
سيقوم السكربت برفع الأسفار (العهد القديم، الأسفار القانونية الثانية `__Deu`، والعهد الجديد) على دفعات بدون التأثير على المستودع (تمت إضافة `bible data/` إلى `.gitignore`).
