import crypto from 'node:crypto';
import fs from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function edumoraSwManifestPlugin(): Plugin {
  return {
    name: 'edumora-sw-manifest',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;
      const assetsDir = path.join(distDir, 'assets');
      const collected: string[] = [];
      if (fs.existsSync(assetsDir)) {
        const walk = (dir: string) => {
          for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (/\.(?:js|css|woff2?|png|svg|ico)$/i.test(entry.name)) {
              const rel = '/' + path.relative(distDir, full).replace(/\\/g, '/');
              if (!rel.startsWith('/api/') && !rel.startsWith('/school/')) collected.push(rel);
            }
          }
        };
        walk(assetsDir);
      }
      collected.sort();
      const hash = crypto.createHash('sha256').update(collected.join('\n')).digest('hex').slice(0, 12);
      const raw = fs.readFileSync(swPath, 'utf8');
      const patched = raw
        .replace('__EDUMORA_SHELL_CACHE__', `edumora-pwa-${hash}`)
        .replace('/* __EDUMORA_BUILD_ASSETS__ */ []', JSON.stringify(collected));
      fs.writeFileSync(swPath, patched, 'utf8');
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      edumoraSwManifestPlugin(),
    ],
    build: {
      sourcemap: false,
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) return 'vendor-react';
            if (id.includes('node_modules/xlsx')) return 'vendor-xlsx';
            if (id.includes('node_modules/qrcode') || id.includes('node_modules/jsqr')) return 'vendor-qr';
            if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
            return undefined;
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'xlsx',
        'qrcode',
        'jsqr',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

