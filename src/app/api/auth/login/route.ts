import { checkPassword, findByEmail } from "@/lib/db";
import { bad, signIn } from "@/lib/session";
import { snapshot } from "@/lib/view";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const user = typeof b?.email === "string" ? findByEmail(b.email.trim()) : undefined;
  if (!user || typeof b?.password !== "string" || !checkPassword(b.password, user.passwordHash)) return bad("That email or password is not right.", 401);
  await signIn(user.id);
  return Response.json(snapshot(user));
}
