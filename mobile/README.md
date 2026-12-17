# Labour Union Management — Cross-Platform Mobile App (iOS & Android)

A native mobile application built with **React Native** and **Expo SDK 58** delivering 100% feature parity with the Labour Union Management web platform. Designed with high-density ergonomic UI/UX tailored for field coordinators, area administrators, customer support officers, and construction workers.

---

## 📱 Platforms Supported
- **iOS**: iPhone & iPad (iOS 14.0+)
- **Android**: Phones & Tablets (Android 8.0+ / API level 26+)
- **Web**: Instant browser testing & responsive preview via Expo Web

---

## 🚀 Key Features & Capabilities

### 1. Multi-Role Portals & Personas
- **Super Agent**: Executive dashboard, system-wide metrics, area admin oversight, weekly payroll audit finalization.
- **Area Admin**: Site supervision, agent management, worker onboarding, and area-level disbursements.
- **Field Agent**: Prominent QR barcode attendance scanner, on-site live photo attendance with 8-hour shift verification, worker onboarding with ₹25/worker incentive tracking, and live help desk messaging.
- **Worker**: Digital cryptographic ID card with QR code, daily shift tracker with wages earned, digital wallet with advance disbursement requests, insurance welfare policy coverage (₹2,00,000), leave applications, and support ticket submissions.
- **Customer Support**: Help desk grievance queue, field agent basket claiming, and real-time bidirectional support chat.

### 2. Native Hardware Integrations
- **Camera QR / Barcode Scanner**: Hardware camera scanning with torch toggle and instant attendance logging.
- **Front Camera Live Photo Verification**: On-site selfies during check-in and check-out to eliminate buddy punching.
- **Digital Worker Identity Card**: High-resolution QR code rendering with offline sharing via native Share dialog.
- **Persistent Secure Storage**: Session persistence, offline caching, and user preference storage via `@react-native-async-storage/async-storage`.
- **Real-Time WebSockets**: Live bidirectional chat and system announcements using `socket.io-client`.

---

## 🛠️ How to Run Locally

### Prerequisites
- Node.js (v18+)
- [Expo Go app](https://expo.dev/go) installed on your physical iOS or Android phone, OR Android Studio Emulator / iOS Simulator.

### 1. Install Dependencies
```bash
cd mobile
npm install
```

### 2. Start Expo Development Server
```bash
npm start
```
This will open Metro Bundler in your terminal and print a **QR code**.

### 3. Running on Physical Device
- **Android**: Open the **Expo Go** app and scan the terminal QR code.
- **iOS**: Open the native **Camera** app, point at the terminal QR code, and tap the prompt to open in Expo Go.

### 4. Running on Emulators
- **Android Emulator**: Press `a` in the terminal (or run `npm run android`).
- **iOS Simulator** (macOS only): Press `i` in the terminal (or run `npm run ios`).
- **Web Preview**: Press `w` in the terminal (or run `npm run web`).

---

## ⚙️ Backend API Configuration
The app automatically routes traffic based on environment:
- **Android Emulator**: Automatically loops back to `http://10.0.2.2:5000`.
- **iOS Simulator / Localhost**: Defaults to `http://localhost:5000`.
- **Production Server**: Pre-configured with `https://labour-union.onrender.com`.

You can also dynamically change or override the API host anytime in the app under **Settings > Backend Server Endpoint**.

---

## 🏗️ Building Native Standalone Binaries (EAS Build)

To build standalone `.apk` / `.aab` for Android Google Play and `.ipa` for iOS Apple App Store:

1. Install EAS CLI:
```bash
npm install -g eas-cli
```
2. Log in to Expo:
```bash
eas login
```
3. Configure build:
```bash
eas build:configure
```
4. Build Android APK:
```bash
eas build -p android --profile preview
```
5. Build iOS IPA:
```bash
eas build -p ios --profile preview
```
