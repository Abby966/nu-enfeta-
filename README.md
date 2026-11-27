# ኑ እንፍታ (Nu Enfta)

Community platform for unraveling Begena hymn Qene with the Sem-na-Werq (ሰም እና ወርቅ) framework.
React + Vite + Tailwind + Supabase, ready to wrap with Capacitor.

## 1. Install and run in Demo Mode (no Supabase needed)

Run in PowerShell from the `begena` folder (requires Node.js 18+):

```powershell
cd begena
npm install
npm run dev
```

Open the printed URL (http://localhost:5173). With no `.env` values the app uses sample Qene data; sign-in is simulated and changes reset on refresh.

## 2. Connect Supabase

1. Create a project at https://supabase.com.
2. Dashboard → **SQL Editor** → **New query** → paste all of `supabase\schema.sql` → **Run**.
   (To print it for copying: `Get-Content .\supabase\schema.sql | Set-Clipboard`)
3. Dashboard → **Project Settings → API**: copy the Project URL and `anon` public key.
4. Create your env file and edit it:

```powershell
Copy-Item .env.example .env
notepad .env
```

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

5. Restart `npm run dev`. The "ናሙና ሁነታ" badge disappears when Supabase is active.
6. For Google sign-in: Dashboard → **Authentication → Providers → Google** (add your Google OAuth client ID/secret), and add your site URL under **Authentication → URL Configuration**. For quick testing you can turn off "Confirm email" under Providers → Email.

## 3. Wrap with Capacitor (Google Play)

```powershell
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init "Nu Enfta" com.nuenfta.app --web-dir=dist
npm run build
npx cap add android
npx cap sync
npx cap open android
```

In Android Studio: **Build → Generate Signed Bundle / APK** to produce the `.aab` for Play Console.
After each web change: `npm run build; npx cap sync`.

Notes: Google OAuth inside the Android WebView needs a deep-link redirect (e.g. `com.nuenfta.app://login`) added to Supabase's redirect URLs plus `@capacitor/app` to handle it. Email/password works with no extra setup.

## Structure

```
supabase/schema.sql   tables, triggers, RLS
src/lib/              supabase client, api (demo + live), auth, seed data
src/components/       Feed, QeneCard, PostQene, QeneDetail, Profile, AuthModal, BottomNav
```
