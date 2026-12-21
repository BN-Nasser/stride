import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));


// Offline emoji graphics: serve in dev, emit into dist/twemoji on build (Twemoji, CC-BY 4.0, see About).
function twemojiAssets() {
  const dir = path.resolve(__dirname, "node_modules/@twemoji/svg");
  return {
    name: "stride-twemoji-assets",
    configureServer(server) {
      server.middlewares.use("/twemoji/", (req, res, next) => {
        const file = path.join(dir, path.basename((req.url || "").split("?")[0]));
        if (file.endsWith(".svg") && fs.existsSync(file)) { res.setHeader("Content-Type", "image/svg+xml"); res.end(fs.readFileSync(file)); } else next();
      });
    },
    generateBundle() {
      if (!fs.existsSync(dir)) return;
      const names = fs.readdirSync(dir).filter((n) => n.endsWith(".svg"));
      for (const name of names) {
        this.emitFile({ type: "asset", fileName: `twemoji/${name}`, source: fs.readFileSync(path.join(dir, name)) });
      }
      this.emitFile({ type: "asset", fileName: "twemoji/index.json", source: JSON.stringify(names) });
      const lic = path.resolve(__dirname, "THIRD_PARTY_LICENSES.md");
      if (fs.existsSync(lic)) this.emitFile({ type: "asset", fileName: "THIRD_PARTY_LICENSES.md", source: fs.readFileSync(lic) });
    },
  };
}

export default defineConfig({
  envDir: "../../",
  base: "./",
  resolve: {
    alias: {
      "@stride/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts"),
    },
  },
  plugins: [
    react(),
    twemojiAssets(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'STRIDE Productivity App',
        short_name: 'STRIDE',
        description: 'Professionally manage your tasks and notes',
        theme_color: '#0d1525',
        background_color: '#080b14',
        display: 'standalone',
        icons: [
          {
            src: 'icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff,woff2}'],
        globIgnores: ['twemoji/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/twemoji\/.*\.svg$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'twemoji-offline' }
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  build: {
    // Single stylesheet: chunk CSS was breaking startup when its preload failed.
    cssCodeSplit: false,
    reportCompressedSize: false,
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Default chunking for stability
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});

