import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
  // The live host does not send `Vary: Origin`. With it, WebKit fetches every preloaded font a second time.
  preview: { cors: false },
});
