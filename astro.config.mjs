// @ts-check
import { defineConfig, envField } from 'astro/config';

import { getClerkLocalization } from '@/lib/i18n/clerk-localizations.ts';
import { DEFAULT_LOCALE } from '@/lib/i18n/locale.ts';

import react from '@astrojs/react';

import svgr from "vite-plugin-svgr";

import tailwindcss from "@tailwindcss/vite";

import clerk from "@clerk/astro";

import netlify from '@astrojs/netlify';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  output: "server",

  prefetch: false,

  adapter: netlify(),

  site: 'https://oprp.marcvspt.tech',

  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    routing: {
      prefixDefaultLocale: true,
      // src/pages/index.astro preserves the query string when redirecting.
      redirectToDefaultLocale: false,
      fallbackType: "redirect",
    },
  },

  integrations: [react(), sitemap({
    filter: (page) => /^\/(es|en)\/?$/.test(new URL(page).pathname),
  }), clerk({
    afterSignOutUrl: "/es/app/login",
    localization: getClerkLocalization(DEFAULT_LOCALE),
    prefetchUI: true,
  })],

  vite: {
    plugins: [tailwindcss(), svgr()],
  },

  env: {
    schema: {
      NODE_ENV: envField.enum({
        context: 'server',
        access: 'secret',
        values: ['development', 'test', 'production'],
        optional: false,
      }),
      RATE_LIMIT_POINTS: envField.number({
        context: 'server', access: 'secret', int: true, min: 1, default: 5,
      }),
      RATE_LIMIT_DURATION: envField.number({
        context: 'server', access: 'secret', int: true, min: 1, default: 60,
      }),
      TURSO_DB_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      TURSO_DB_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      PUBLIC_CLERK_PUBLISHABLE_KEY: envField.string({
        context: 'client',
        access: 'public',
        optional: false
      }),
      CLERK_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
    }
  },
});
