import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Couture de Lulu App',
        short_name: 'CLA',
        description: 'Calculer le coût en tissu de ses créations',
        lang: 'fr',
        display: 'standalone',
        background_color: '#f7f3ee',
        theme_color: '#f7f3ee',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
	  { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
	  { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
	  {
            src: 'maskable-icon-512x512.png',
	    sizes: '512x512',
	    type: 'image/png',
	    purpose: 'maskable',
	  },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      },
    }),
  ],
});
