import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "ncdu-viz",
    entrypoint: "./src/worker/index.ts",
    compatibilityDate: "2026-06-18",
    observability: {
      enabled: true,
    },
    // Custom domain (requires the nickysemenza.com zone in this account).
    domains: ["ncdu-viz.nickysemenza.com"],
    assets: {
      notFoundHandling: "single-page-application",
      // API routes hit the Worker first; everything else is served from static assets (SPA).
      // `/v/*` is included so `/v/<slug>.txt` can return the plain-text report; the
      // Worker hands every other `/v/` request straight back to ASSETS.
      runWorkerFirst: ["/api/*", "/v/*"],
    },
    // Rendering a plain-text report streams and parses the whole scan, which is far
    // more CPU than the 30s default allows for a large one. Memory is fine: the
    // aggregate pass keeps only a depth-bounded stack (~8 MB for a 394 MB scan),
    // well under the 128 MB per-isolate cap.
    limits: {
      cpuMs: 120000,
    },
    env: {
      ASSETS: bindings.assets(),
      SCANS: bindings.r2({ name: "ncdu-viz-scans" }),
      // Workers AI (one binding per Worker). Used by POST /api/summary.
      AI: bindings.ai(),
      // Workers Rate Limiting (GA Sept 2025). namespace is an arbitrary, unique-per-account id.
      UPLOAD_LIMITER: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 10, period: 60 },
      }),
      SUMMARY_LIMITER: bindings.rateLimit({
        namespace: "1002",
        simple: { limit: 5, period: 60 },
      }),
    },
  },
});
