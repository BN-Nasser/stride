# My Life Pro

Professional task and progress tracker (React + Vite) with:
- Multi-level subtasks and auto-advance
- Courses, habits, stats, notes, graph view, settings
- Google Sign-In (Firebase)
- Responsive UI for laptop and mobile browsers

## 1) Run on Ubuntu and Windows

Requirements:
- Node.js 18+ (recommended 20+)
- npm

Install and run:

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL shown in terminal (usually `http://localhost:5173`).

Run as a desktop app (without opening browser):

```bash
npm install
npm run desktop
```

If you're on Linux and running VS Code from Snap (blank/black Electron window), use:

```bash
npm run desktop:linux
```

Desktop app during development (auto-start Vite + Electron):

```bash
npm run desktop:dev
```

Linux/Snap-safe dev mode:

```bash
npm run desktop:dev:linux
```

Build production:

```bash
npm run build
npm run preview
```

## 2) Google Sign-In setup (Firebase)

1. Create a Firebase project.
2. Enable `Authentication -> Sign-in method -> Google`.
3. Create `Firestore Database` in production or test mode.
4. Create a Web App in Firebase and copy config values.
5. Put values in `.env`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

6. In Firebase Auth -> Settings -> Authorized domains:
- add `localhost`
- add your LAN IP host when testing on mobile (example: `192.168.1.20`)

Recommended Firestore rules for per-user data isolation:

```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/apps/{appId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 3) Open on Mobile

From the same Wi-Fi network:
1. Start dev server with `npm run dev` (already runs with `--host`).
2. Find your laptop IP:

Ubuntu:
```bash
hostname -I
```

Windows (PowerShell):
```powershell
ipconfig
```

3. Open on phone browser:
- `http://YOUR_IP:5173`

## 5) Linux watcher limit fix (if dev server crashes with ENOSPC)

If you see `ENOSPC: System limit for number of file watchers reached`:

```bash
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
echo fs.inotify.max_user_instances=1024 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

## 4) Project structure

```text
src/
  App.jsx
  main.jsx
  auth/
    AuthGate.jsx
    firebase.js
    useGoogleAuth.js
  config/
    appData.js
  hooks/
    useStorage.js
  utils/
    subtasks.js
```

## 6) Production deploy (Firebase Hosting)

Install CLI and login:

```bash
npm install
npx firebase login
```

Set your project id in `.firebaserc`, then deploy:

```bash
npm run build
npm run deploy
```

## 7) Go-live checklist

- Confirm Google Auth consent screen is configured in Google Cloud Console.
- Add your production domain in Firebase Authorized Domains.
- Enable Firestore and publish `firestore.rules`.
- Create `.env` for production with real Firebase keys.
- Run smoke test on desktop and mobile using same account and verify sync state shows `Synced`.

## 8) STRIDE website on GitHub Pages

This repository now includes a professional landing site in `docs/` and an auto-deploy workflow:

- Site entry: `docs/index.html`
- Workflow: `.github/workflows/pages.yml`

### Enable Pages

1. Push branch `main` to GitHub.
2. In repository settings: `Settings -> Pages`
3. Source: `GitHub Actions`.
4. After workflow finishes, your site will be live at:
  - `https://<username>.github.io/<repo>/`

### Download buttons (Windows / Ubuntu / Android)

The landing page links to latest GitHub release assets with these exact names:

- `STRIDE-Setup.exe`
- `STRIDE-Ubuntu.deb`
- `STRIDE-Android.apk`

Upload them in `Releases` to make the download buttons work instantly.
