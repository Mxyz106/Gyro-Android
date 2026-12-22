
# Gyro-Android

> **Gym Bro.** — The Android mobile build of Gyro, your AI-powered fitness tracking companion.

[![Capacitor](https://img.shields.io/badge/Capacitor-8-05BDE6?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PWA](https://img.shields.io/badge/PWA-Yes-9cf?logo=google-chrome&logoColor=black)](https://vite-plugin-pwa.netlify.app/)
[![Android](https://img.shields.io/badge/Android-Gradle-3DDC84?logo=android&logoColor=white)](https://developer.android.com/)

## About

**Gyro-Android** is the native Android wrapper for the [Gyro](https://github.com/Mxyz106/Gyro) fitness web app. Built with **Capacitor 8**, it turns the React + Vite + Tailwind web app into a real Android APK you can install and run on your device.

It bundles the web frontend as a Progressive Web App (PWA) inside a native WebView, giving you a gym-tracking experience that feels like a native mobile app.

## Features

- **Native Android app** — Capacitor WebView wrapper
- **APK builds** — produce release APKs with Gradle
- **PWA support** — offline-capable, installable web app
- **Fitness tracking** — all Gyro workout features on mobile
- **Vite dev server** — fast development on port 3000
- **Tailwind CSS** — responsive mobile-first UI
- **TypeScript** — type-safe throughout

## Tech Stack

| Layer | Technology |
|-------|------------|
| Shell | Capacitor 8 (Android) |
| Frontend | React 19 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| PWA | vite-plugin-pwa |
| Language | TypeScript |

## Getting Started

### Prerequisites

- Node.js 18+
- Android Studio with the Android SDK
- Java JDK (for Gradle builds)

### Installation

```bash
git clone https://github.com/Mxyz106/Gyro-Android.git
cd Gyro-Android
npm install
```

### Development (Web)

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### Android Workflow

```bash
# Build web assets, sync to Capacitor Android, and prune unused files
npm run android:sync

# Open the Android project in Android Studio
npm run android:open

# Build a release APK
npm run android:apk
```

### Available Scripts

| Script | Description |
|--------|-------------|
| npm run dev | Start Vite dev server on port 3000 |
| npm run build | Build web assets for production |
| npm run preview | Preview the production build locally |
| npm run clean | Remove dist and server.js |
| npm run lint | Type-check with tsc --noEmit |
| npm run android:sync | Build + `npx cap sync android` + prune |
| npm run android:apk | Sync + assemble release APK via Gradle |
| npm run android:open | Open Android project in Android Studio |

## Project Structure

```
Gyro-Android/
├── android/              # Native Android (Gradle) project
├── capacitor.config.ts   # Capacitor configuration
├── index.html            # Entry HTML
├── package.json          # Dependencies & scripts
├── tsconfig.json         # TypeScript config
├── vite.config.ts        # Vite config
├── bun.lock              # Lockfile
├── favicon.ico
├── scripts/              # Build helper scripts
│   └── prune-android-web.mjs
├── public/               # Static assets
└── src/                  # React source code
```

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is all rights reserved. No license file is included.

---

Built with ❤️ by [Mxyz106](https://github.com/Mxyz106)
