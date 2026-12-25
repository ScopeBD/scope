import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://scopebd.tech',
  // Emits services.html, about.html, contact.html, work.html so existing indexed URLs keep working on GitHub Pages.
  build: { format: 'file' },
  redirects: {
    '/work': '/',
  },
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/work') && !page.includes('/404'),
      serialize(item) {
        const u = new URL(item.url);
        if (u.pathname !== '/' && !u.pathname.endsWith('.html')) {
          u.pathname = `${u.pathname.replace(/\/$/, '')}.html`;
          item.url = u.toString();
        }
        return item;
      },
    }),
  ],
});
