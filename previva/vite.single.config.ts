import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Compilación alternativa: un único archivo HTML autónomo (todo el JS y CSS incrustado)
// para pruebas. El modelo de la ciudad (public/models/city-kit.glb) se copia aparte y requiere servidor HTTP.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { outDir: 'dist-single', target: 'es2020', emptyOutDir: true, chunkSizeWarningLimit: 4000, assetsInlineLimit: 100_000_000 },
});
