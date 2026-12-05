import { resetAll } from "@/lib/db";
import { devConsoleEnabled } from "@/lib/devAccess";

export async function POST() {
  if (!devConsoleEnabled()) return Response.json({ error: "Not found." }, { status: 404 });
  resetAll();
  return Response.json({ ok: true });
}
