import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { guidesDev } from './vite-plugin-guides';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), guidesDev()],
  server: { port: 5173 },
  // pages live at nested addresses (/guides/…), so assets are linked from the site root
  base: '/',
  // the build-time renderer bundles its libraries so `node` can run it anywhere (Vercel included)
  ssr: isSsrBuild ? { noExternal: true } : undefined,
  build: isSsrBuild
    ? { copyPublicDir: false }
    : {
        rollupOptions: {
          output: {
            // keep the big libraries in their own cached files
            manualChunks(id: string) {
              if (!id.includes('node_modules')) return undefined;
              if (id.includes('framer-motion') || id.includes('html-to-image')) return 'year-issue';
              if (id.includes('react')) return 'react';
              return 'vendor';
            },
          },
        },
      },
}));
