import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'node:path';

// Un solo sitio con cuatro vistas: /mesa/, /mesonero/, /caja/, /admin/
const apps = resolve(__dirname, 'apps');
export default defineConfig({
  root: apps,
  envDir: __dirname,
  plugins: [preact()],
  resolve: { alias: { '@shared': resolve(__dirname, 'shared') } },
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        inicio: resolve(apps, 'index.html'),
        mesa: resolve(apps, 'mesa/index.html'),
        mesonero: resolve(apps, 'mesonero/index.html'),
        caja: resolve(apps, 'caja/index.html'),
        admin: resolve(apps, 'admin/index.html'),
      },
    },
  },
});
