import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

/** Libraries every page needs: kept in one long-cached chunk so app-only redeploys don't re-download them. */
const VENDOR = /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack|motion|motion-dom|motion-utils|framer-motion|axios|sonner|lucide-react|clsx|tailwind-merge)[\\/]/;

export default defineConfig(({ command, mode }) => {
  // Without this the deployed site would silently call http://localhost:5000 — fail the build instead.
  if (command === 'build' && mode === 'production' && !loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL) {
    throw new Error('VITE_API_URL is not set. Add it in Vercel → Settings → Environment Variables (e.g. https://<service>.onrender.com/api).');
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: {
      rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'vendor', test: VENDOR }] } } },
      chunkSizeWarningLimit: 700, // the vendor chunk (React, router, motion…) is ~600 kB raw / ~190 kB gzip
    },
  };
});
