import { connection } from "next/server";
import { readLog } from "@/lib/db";

export async function GET() {
  await connection();                       // the log changes with every call: never prerender or cache it
  return Response.json({ entries: readLog() });
}
