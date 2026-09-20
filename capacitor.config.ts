import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Neurovia Capacitor Mobile App Configuration
 * 
 * Supports both Live-Server Mode (loads production Netlify app with live updates)
 * and Local Development Mode (loads from local dev server e.g. http://172.19.4.252:3000).
 * 
 * To switch target URL, you can set CAPACITOR_SERVER_URL before syncing:
 *   CAPACITOR_SERVER_URL=https://neurovia.netlify.app npx cap copy
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://neurovia.netlify.app';

const config: CapacitorConfig = {
  appId: 'com.neurovia.app',
  appName: 'Neurovia',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: true,
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#0e4547',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0e4547',
    },
  },
};

export default config;
