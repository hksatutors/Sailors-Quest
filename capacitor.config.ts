import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sailingadventure.sailorsquest',
  appName: "Sailors' Quest",
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
