import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.gyro.coach',
  appName: 'Gyro',
  webDir: 'dist',
  backgroundColor: '#070b14',
  android: {
    allowMixedContent: false,
    backgroundColor: '#070b14',
    buildOptions: {
      releaseType: 'APK',
    },
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
