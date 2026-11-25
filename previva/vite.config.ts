import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' => todas las rutas de recursos son relativas (funciona en Firebase Hosting,
// en subcarpetas, en un servidor estático cualquiera y dentro de un paquete LMS futuro).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber'],
          react: ['react', 'react-dom', 'zustand'],
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as any);
