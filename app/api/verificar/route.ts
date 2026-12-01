import { procesarAcceso } from "@/lib/server/acceso";

export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return procesarAcceso(req, false);
}
