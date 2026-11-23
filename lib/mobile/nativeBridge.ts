import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Detects whether the current session is running inside a native
 * iOS or Android Capacitor wrapper vs a web browser.
 */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Returns the current platform ('ios', 'android', or 'web').
 */
export function getAppPlatform(): 'ios' | 'android' | 'web' {
  return Capacitor.getPlatform() as 'ios' | 'android' | 'web';
}

/**
 * Trigger subtle physical tactile feedback on mobile devices.
 * Gracefully does nothing in standard desktop browsers.
 */
export async function triggerHaptic(
  type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'light'
): Promise<void> {
  if (!isNativeApp()) {
    // Web fallback using navigator.vibrate if available
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        if (type === 'success') navigator.vibrate([40, 60, 40]);
        else if (type === 'error') navigator.vibrate([80, 40, 80]);
        else navigator.vibrate(25);
      } catch {
        // Ignore vibration errors
      }
    }
    return;
  }

  try {
    switch (type) {
      case 'light':
        await Haptics.impact({ style: ImpactStyle.Light });
        break;
      case 'medium':
        await Haptics.impact({ style: ImpactStyle.Medium });
        break;
      case 'heavy':
        await Haptics.impact({ style: ImpactStyle.Heavy });
        break;
      case 'success':
        await Haptics.notification({ type: NotificationType.Success });
        break;
      case 'warning':
        await Haptics.notification({ type: NotificationType.Warning });
        break;
      case 'error':
        await Haptics.notification({ type: NotificationType.Error });
        break;
    }
  } catch (err) {
    console.debug('[NativeBridge] Haptic error ignored:', err);
  }
}

/**
 * Configure native mobile status bar and hide splash screen once hydrated.
 */
export async function initializeNativeMobileUI(): Promise<void> {
  if (!isNativeApp()) return;

  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#FDFDFE' });
  } catch (err) {
    console.debug('[NativeBridge] StatusBar setup error:', err);
  }

  try {
    await SplashScreen.hide();
  } catch (err) {
    console.debug('[NativeBridge] SplashScreen hide error:', err);
  }
}
