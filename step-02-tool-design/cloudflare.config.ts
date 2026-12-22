// import { defineConfig } from "cf/config";

// export default defineConfig({
//   worker: {
//     name: "learn-mcp-step-02",
//     entrypoint: "./src/index.ts",
//     compatibilityDate: "2026-12-21",
//     compatibilityFlags: [],
//     kvNamespaces: ["NOTES"],
//   },
// });


import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-02",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-12-21",
    compatibilityFlags: ["nodejs_compat"],
  },
});
