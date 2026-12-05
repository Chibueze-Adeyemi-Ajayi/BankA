import { resetAll } from "@/lib/db";

export async function POST() {
  resetAll();
  return Response.json({ ok: true });
}
