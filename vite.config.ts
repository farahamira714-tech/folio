import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative asset paths, so the build works from any folder or host
  base: './',
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        // keep the big libraries in their own cached files
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('framer-motion') || id.includes('html-to-image')) return 'year-issue';
          if (id.includes('react')) return 'react';
          return 'vendor';
        },
      },
    },
  },
});
