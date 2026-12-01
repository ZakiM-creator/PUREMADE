# PUREMADE

PUREMADE is a mobile app prototype for managing campus public relations design requests and the design team's internal work.

## Application

The Expo and React Native application is in the `mobile/` directory. It uses TypeScript, Expo Router, and NativeWind.

To run it locally:

```powershell
cd mobile
npm install
npx expo start
```

## Supabase

The Supabase configuration, migrations, and Edge Functions are in `mobile/supabase/`. Set the Supabase GitHub integration's working directory to `mobile` so it can find that folder.

For local app configuration, copy `mobile/.env.example` to `mobile/.env` and fill in the project URL and publishable key. Do not commit `.env` or any Supabase secret key.
