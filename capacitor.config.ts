import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Neurovia Capacitor Mobile App Configuration
 * 
 * Supports both Live-Server Mode (loads production Vercel app at neurovia-care.vercel.app)
 * and Local Development Mode (loads from local dev server e.g. http://localhost:3000).
 * 
 * To switch target URL, set CAPACITOR_SERVER_URL before syncing:
 *   CAPACITOR_SERVER_URL=https://neurovia-care.vercel.app npx cap copy
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://www.neurovia-care.in';

const config: CapacitorConfig = {
  appId: 'com.neurovia.app',
  appName: 'Neurovia',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: [
      'neurovia-care.in',
      'www.neurovia-care.in',
      'neurovia-care.vercel.app',
      'neurovia-amber2707.vercel.app',
      '*.razorpay.com',
      '*.supabase.co',
      '*.openstreetmap.org',
    ],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#FDFDFE',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FDFDFE',
    },
    NavigationBar: {
      color: '#FDFDFE',
    },
  },
};

export default config;
