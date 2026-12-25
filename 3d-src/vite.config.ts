import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Rutas absolutas para que funcione con y sin barra final. Si lo sirves en la raíz de un dominio, usa '/'
  base: command === 'build' ? '/3d/' : '/',
  build: { outDir: '../3d', emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, rollupOptions: { output: { entryFileNames: 'assets/app.js', assetFileNames: 'assets/[name][extname]' } } } }))
