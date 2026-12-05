import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Change REPO_NAME to match your GitHub repository name before deploying to GitHub Pages.
 * Example: if your repo URL is https://github.com/username/kyat-keeper, keep 'kyat-keeper'.
 */
export const REPO_NAME = 'kyat-keeper';

export default defineConfig(({ mode }) => {
  const base = mode === 'production' ? `/${REPO_NAME}/` : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      // Phase 5 will configure VitePWA here with full precaching, manifest, and update prompt.
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
              return 'vendor';
            }
            if (id.includes('node_modules/dexie')) {
              return 'dexie';
            }
            if (id.includes('node_modules/recharts')) {
              return 'charts';
            }
          },
        },
      },
    },
  };
});
