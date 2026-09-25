// One-time script: `npm run sim:routes`.
// Asks the free public OSRM router for the real road path from each depot
// to each destination and saves it to src/simulator/routes.json. The app
// never calls OSRM at runtime; the routes ship with the code.
import { writeFileSync } from "node:fs";
import { DEPOTS, DESTINATIONS } from "../src/simulator/places";

type Route = {
  branchId: string;
  destinationId: string;
  distanceM: number;
  durationS: number;
  coords: [number, number][]; // [lng, lat]
};

// Keep files small: drop points closer than ~40 m to the previous one.
function thin(coords: [number, number][]) {
  const out: [number, number][] = [coords[0]];
  for (const c of coords.slice(1)) {
    const p = out[out.length - 1];
    if (Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) > 0.0004) out.push(c);
  }
  const last = coords[coords.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out.map(([lng, lat]) => [+lng.toFixed(5), +lat.toFixed(5)] as [number, number]);
}

async function main() {
  const routes: Route[] = [];
  for (const [branchId, depot] of Object.entries(DEPOTS)) {
    for (const dest of DESTINATIONS[branchId]) {
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${depot.lng},${depot.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.code !== "Ok") throw new Error(`${dest.id}: ${json.code}`);
      const r = json.routes[0];
      routes.push({
        branchId,
        destinationId: dest.id,
        distanceM: Math.round(r.distance),
        durationS: Math.round(r.duration),
        coords: thin(r.geometry.coordinates),
      });
      console.log(`${dest.id}: ${(r.distance / 1000).toFixed(1)} km, ${Math.round(r.duration / 60)} min`);
      await new Promise((ok) => setTimeout(ok, 1200)); // be polite to the free server
    }
  }
  writeFileSync("src/simulator/routes.json", JSON.stringify(routes));
  console.log(`Saved ${routes.length} routes.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
