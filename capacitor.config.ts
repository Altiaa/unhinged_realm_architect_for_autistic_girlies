import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'zip.daisylogs.unhingedrealmarchitect',
  appName: 'Unhinged Realm Architect',
  webDir: 'dist',
  backgroundColor: '#2E2118',
  android: {
    allowMixedContent: false,
  },
};

export default config;
