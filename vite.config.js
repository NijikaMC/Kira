import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import Icons from 'unplugin-icons/vite';

const licenseFiles = [
  { fileName: 'licenses/kira.txt', source: new URL('./LICENSE', import.meta.url) },
  { fileName: 'licenses/nijika-wasm.txt', source: new URL(import.meta.resolve('nijika-wasm/LICENSE')) },
];

export default defineConfig({
  base: './',
  optimizeDeps: { exclude: ['nijika-wasm'] },
  plugins: [vue(), Icons({ compiler: 'vue3', scale: 1 }), {
    name: 'license-notices',
    configureServer(server) {
      for (const { fileName, source } of licenseFiles) {
        const license = readFileSync(source);
        server.middlewares.use(`${server.config.base}${fileName}`, (_request, response) => {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.end(license);
        });
      }
    },
    generateBundle() {
      for (const { fileName, source } of licenseFiles) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(source) });
      }
    },
  }],
});
