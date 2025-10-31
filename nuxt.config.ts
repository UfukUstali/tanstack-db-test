import { fileURLToPath } from "node:url";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  modules: [
    "@nuxt/ui",
    "@vueuse/nuxt",
    // "nuxt-i18n-micro",
    "@vite-pwa/nuxt",
    "@nuxt/image",
    "@dxup/nuxt",
  ],
  ssr: false,
  nitro: {
    alias: {
      db: fileURLToPath(new URL("./server/db", import.meta.url)),
      vali: fileURLToPath(new URL("./shared/validators", import.meta.url)),
    },
    esbuild: {
      options: { target: "node22" },
    },
    typescript: {
      tsConfig: {
        compilerOptions: {
          noUncheckedIndexedAccess: true,
        },
      },
    },
  },
  alias: {
    db: fileURLToPath(new URL("./server/db", import.meta.url)),
    vali: fileURLToPath(new URL("./shared/validators", import.meta.url)),
  },
  css: ["~/assets/css/main.css"],
  icon: {
    serverBundle: {
      collections: ["heroicons", "mdi", "lucide"],
    },
  },
  pwa: {
    strategies: "injectManifest",
    srcDir: "sw",
    filename: "sw.ts",
    manifest: {
      name: "<PROJECT NAME>",
      short_name: "<PROJECT NAME>",
      lang: "de",
      theme_color: "#E15143",
      background_color: "#000000",
      orientation: "portrait-primary",
      icons: [
        {
          src: "pwa-64x64.png",
          sizes: "64x64",
          type: "image/png",
        },
        {
          src: "pwa-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "pwa-512x512.png",
          sizes: "512x512",
          type: "image/png",
        },
        {
          src: "maskable-icon-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,html,svg,ico}"],
    },
    injectManifest: {
      globPatterns: ["**/*.{js,css,html,svg,ico}"],
    },
    client: {
      periodicSyncForUpdates: 3600,
    },
    devOptions: {
      enabled: true,
      suppressWarnings: true,
      navigateFallback: "/",
      navigateFallbackAllowlist: [/^\/$/],
      type: "module",
    },
  },
});
