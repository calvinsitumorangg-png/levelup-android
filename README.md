# Level Up Planner (Capacitor + Supabase)
1. Supabase: buat project, jalankan supabase/schema.sql di SQL Editor.
2. Supabase > Authentication > Providers: aktifkan Email. (Opsional: matikan "Confirm email" agar bisa login langsung setelah daftar.)
3. Supabase > Project Settings > API: salin Project URL dan anon/publishable key (JANGAN service_role).
4. GitHub: buat repo, upload isi folder ini ke branch main. Settings > Pages > Source: GitHub Actions.
5. Settings > Secrets and variables > Actions: tambah SUPABASE_URL dan SUPABASE_ANON_KEY.
6. Tab Actions: jalankan "Build APK dan deploy web". Hasil: APK di Artifacts, web di URL Pages.
