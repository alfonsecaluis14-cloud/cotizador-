import { esAdmin, noAutorizado } from "@/lib/server/admin";
import type { LeadAdmin } from "@/lib/leads";
import { explicarError, supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await esAdmin())) return noAutorizado();
  try {
    const { data, error } = await supabaseAdmin()
      .from("leads")
      .select("id, creado_el, nombre, whatsapp, oficio, como_cotiza, veces, contactado, notas")
      .order("creado_el", { ascending: false })
      .limit(500);
    if (error) throw error;
    return Response.json({ leads: data as LeadAdmin[], hoja: !!process.env.GOOGLE_SHEET_WEBHOOK_URL });
  } catch (e) {
    console.error(e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}
