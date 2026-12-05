import { cookies } from "next/headers";
import { endSession, startSession, userForToken, type User } from "./db";

const COOKIE = "banka_session";

export async function currentUser(): Promise<User | undefined> {
  return userForToken((await cookies()).get(COOKIE)?.value);
}

export async function signIn(userId: string): Promise<void> {
  (await cookies()).set(COOKIE, startSession(userId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  endSession(jar.get(COOKIE)?.value);
  jar.delete(COOKIE);
}

export const unauthorized = () => Response.json({ error: "Please sign in first." }, { status: 401 });
export const bad = (error: string, status = 400) => Response.json({ error }, { status });
