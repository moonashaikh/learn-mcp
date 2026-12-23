// import { defineConfig } from "cf/config";

// export default defineConfig({
//   worker: {
//     name: "learn-mcp-step-03",
//     entrypoint: "./src/index.ts",
//     compatibilityDate: "2026-12-22",
//     compatibilityFlags: [],
//     kvNamespaces: ["NOTES"],
//   },
// });


// import { defineConfig } from "cf/config";

// export default defineConfig({
//   worker: {
//     name: "learn-mcp-step-03",
//     entrypoint: "./src/index.ts",
//     compatibilityDate: "2026-12-22",
//     compatibilityFlags: ["nodejs_compat"],
//   },
// });


// cloudflare.config.ts
export default defineConfig({
  worker: {
    name: "learn-mcp-step-03",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-12-22",
    compatibilityFlags: ["nodejs_compat"],
    kvNamespaces: ["0db79523d2ad4ce69d4a5f37302769f6"],  // ← Add this line
  },
});