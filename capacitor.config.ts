import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.xiao.plan',
  appName: '晓',
  webDir: 'dist',
  // Android 专属配置
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  // iOS 专属配置
  ios: {
    contentInset: 'automatic',
    scheme: 'xiao',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_xiao',
      iconColor: '#f97316',
      sound: 'default',
    },
    SplashScreen: {
      launchAutoHide: false,
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
      backgroundColor: '#c86b3a',
    },
  },
};

export default config;
