// MapLibre parses map tiles in a Web Worker loaded from its own file.
// Bundlers (Turbopack) don't ship that file, so we copy it to public/
// after every install and point MapLibre at it (see fleet-map.tsx).
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("public/maplibre", { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  cpSync(`node_modules/maplibre-gl/dist/${f}`, `public/maplibre/${f}`);
}
console.log("Copied MapLibre worker to public/maplibre/");
