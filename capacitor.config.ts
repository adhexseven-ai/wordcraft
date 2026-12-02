import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ai.storyteller.wordcraft',
  appName: 'WordCraft',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
