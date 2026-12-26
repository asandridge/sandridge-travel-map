import { buildMapGeometry } from "@/lib/geo";

// No request data is read, so (with cacheComponents) this is prerendered once at build time
// and served as a static, compressible JSON file.
export async function GET() {
  return Response.json(buildMapGeometry());
}
