# PUREMADE

PUREMADE adalah aplikasi mobile untuk mengelola permintaan desain publikasi kampus dan pekerjaan internal tim desain.

## Teknologi

- Expo dan React Native
- TypeScript
- Expo Router
- NativeWind
- Supabase

## Menjalankan aplikasi

Jalankan perintah dari direktori utama proyek ini:

```powershell
npm install
npx expo start
```

## Supabase

Konfigurasi Supabase berada di `supabase/`, sejajar dengan `package.json`. Gunakan direktori utama repo ini sebagai working directory pada integrasi GitHub Supabase.

Salin `.env.example` menjadi `.env`, lalu isi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` untuk konfigurasi lokal aplikasi. Jangan commit `.env` atau kunci Supabase rahasia seperti `service_role`.
