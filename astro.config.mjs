// @ts-check
import { defineConfig, envField } from 'astro/config';
import { getEnv, validateEnvVariable } from 'astro/env/runtime';

import { getClerkLocalization } from '@/lib/i18n/clerk-localizations.ts';
import { DEFAULT_LOCALE } from '@/lib/i18n/locale.ts';

import react from '@astrojs/react';

import svgr from "vite-plugin-svgr";

import tailwindcss from "@tailwindcss/vite";

import clerk from "@clerk/astro";

import netlify from '@astrojs/netlify';

import sitemap from '@astrojs/sitemap';

const siteField = envField.string({ context: 'server', access: 'public', optional: true, url: true });
// Astro necesita site antes de que esté disponible astro:env/server.
const site = getEnv('SITE_URL')?.trim() || undefined;
if (!validateEnvVariable(site, siteField).ok) {
  throw new Error('SITE_URL debe ser una URL válida.');
}
if (site && (!/^https?:\/\//.test(site) || new URL(site).origin !== site.replace(/\/$/, ''))) {
  throw new Error('SITE_URL debe ser un origen HTTP o HTTPS sin rutas.');
}

export default defineConfig({
  output: "server",

  prefetch: false,

  adapter: netlify(),

  site,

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

  integrations: [react(), !!site && sitemap({
    filter: (page) => /^\/(es|en)\/?$/.test(new URL(page).pathname),
  }), clerk({
    afterSignOutUrl: "/es/app/login",
    localization: getClerkLocalization(DEFAULT_LOCALE),
    prefetchUI: true,
    telemetry: { disabled: true },
  })],

  vite: {
    plugins: [tailwindcss(), svgr()],
  },

  env: {
    schema: {
      SITE_URL: siteField,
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
