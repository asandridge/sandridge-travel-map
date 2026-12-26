import { buildMapGeometry } from "@/lib/geo";

// Written out once at build time as /map-geometry.json (the static export needs force-static).
export const dynamic = "force-static";

export async function GET() {
  return Response.json(buildMapGeometry());
}
