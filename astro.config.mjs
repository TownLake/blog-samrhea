import { defineConfig, fontProviders } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import { bookDetails } from './src/markdown/book-details.ts';
import { dashes } from './src/markdown/dashes.ts';
import { images } from './src/markdown/images.ts';

export default defineConfig({
  site: 'https://blog.samrhea.com',
  integrations: [sitemap()],
  markdown: {
    processor: satteri({
      features: { smartPunctuation: { dashes: false } },
      // The theme is monochrome: global.css overrides the token colours Shiki writes.
      shikiConfig: { themes: { light: 'vitesse-light', dark: 'vitesse-dark' }, defaultColor: false },
      mdastPlugins: [dashes, bookDetails],
      hastPlugins: [images],
    }),
  },
  // Self-hosted: the files are downloaded at build time and served from /_astro/fonts/.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: [400, 500],
      styles: ['normal', 'italic'],
      subsets: ['latin', 'latin-ext'],
      display: 'swap',
      fallbacks: ['system-ui', '-apple-system', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      display: 'swap',
      fallbacks: ['ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
    },
  ],
  prefetch: {
    defaultStrategy: 'hover',
  },
});
