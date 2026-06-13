# NyayGuru UI (React + Vite)

Frontend replicating the provided screenshot: navbar, banner with brand, big title, badges row, and a static chat widget.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal.

## Optional: Google Sign-In (Firebase)

Create a `.env` file in this directory with your Firebase config values:

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_app_id
```

Then restart the dev server. If these are not set, the Google button will show an alert and you can use email/password instead.

<!-- EmailJS integration removed as requested -->
