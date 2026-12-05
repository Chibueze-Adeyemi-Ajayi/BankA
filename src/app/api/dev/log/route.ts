import { connection } from "next/server";
import { readLog } from "@/lib/db";
import { devConsoleEnabled } from "@/lib/devAccess";

export async function GET() {
  await connection();                       // the log changes with every call, and the flag is read per request: never prerender or cache this
  if (!devConsoleEnabled()) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json({ entries: readLog() });
}
