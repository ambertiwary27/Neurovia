# 📱 Neurovia Mobile App Guide (Android & iOS)

Neurovia is now configured as a cross-platform native mobile application using **Capacitor.js**.

---

## 📂 Generated Native Projects

* **Android Project:** [`android/`](file:///Users/amberkumartiwary/Desktop/neurovia/android) (Open with Android Studio)
* **iOS Project:** [`ios/App/App.xcodeproj`](file:///Users/amberkumartiwary/Desktop/neurovia/ios/App/App.xcodeproj) (Open with Xcode on macOS)
* **Mobile Configuration:** [`capacitor.config.ts`](file:///Users/amberkumartiwary/Desktop/neurovia/capacitor.config.ts)

---

## ⚡ Quick NPM Commands

| Command | Action |
|---|---|
| `npm run mobile:sync` | Syncs web assets, icons, and plugins into Android and iOS projects |
| `npm run mobile:android` | Opens the native Android project in **Android Studio** |
| `npm run mobile:ios` | Opens the native iOS project in **Xcode** |
| `npm run mobile:run` | Launches the app on a connected Android phone or emulator with live-reload |

---

## 🤖 How to Build & Run on Android

### Prerequisites
1. Download and install **[Android Studio](https://developer.android.com/studio)**.
2. During setup, make sure **Android SDK** and **Android Virtual Device (Emulator)** are checked.

### Step-by-Step
1. Open the project in Android Studio:
   ```bash
   npm run mobile:android
   ```
2. Wait for Android Studio to index and download Gradle dependencies (takes ~2 minutes the first time).
3. **Run on an Emulator:** Click the green **▶️ Run** button in the top toolbar to launch in the emulator.
4. **Run on your Physical Phone:**
   - Enable **Developer Options** and **USB Debugging** on your Android phone.
   - Plug your phone into your Mac via USB.
   - Select your phone from the device dropdown in Android Studio and click **▶️ Run**.

### How to Generate a Shareable `.apk` file for your Friends:
1. In Android Studio, go to the top menu: **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**.
2. Once complete, click the **"locate"** notification in the bottom right corner.
3. Your installable file will be ready at:
   `android/app/build/outputs/apk/debug/app-debug.apk`
4. Send this `.apk` file to your friend via WhatsApp, Telegram, or Google Drive. They can tap to install it directly on their phone!

---

## 🍎 How to Build & Run on iOS (iPhone / iPad)

### Prerequisites
1. Install **Xcode** from the Mac App Store.

### Step-by-Step
1. Open the project in Xcode:
   ```bash
   npm run mobile:ios
   ```
2. In Xcode, choose your target device at the top (e.g. **iPhone 16 Pro** simulator).
3. Press **Cmd + R** (or click the **▶️ Play** button) to build and run.

---

## 🌐 Switching Between Local Dev & Live Netlify

In [`capacitor.config.ts`](file:///Users/amberkumartiwary/Desktop/neurovia/capacitor.config.ts), the `server.url` determines where the app loads from:

### 1. Live Production Mode (Default)
```ts
server: {
  url: 'https://neurovia.netlify.app', // Replace with your live Netlify domain
  cleartext: true,
}
```
* **Benefit:** When you push code to GitHub and Netlify deploys, the mobile app updates **instantly over-the-air** on your phone without needing a new app build!

### 2. Local Development Mode (Live Hot Reload over Wi-Fi)
```ts
server: {
  url: 'http://172.19.4.252:3000', // Your Mac's local Wi-Fi IP address
  cleartext: true,
}
```
* Start your server: `npm run dev`
* Run on phone: Changes you save in VS Code will reload live on your phone!

Whenever you change `capacitor.config.ts`, run:
```bash
npm run mobile:sync
```
