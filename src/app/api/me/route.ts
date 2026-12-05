import { currentUser } from "@/lib/session";
import { devConsoleEnabled } from "@/lib/devAccess";
import { jiloMissing } from "@/lib/jilo";
import { snapshot } from "@/lib/view";

export async function GET() {
  const user = await currentUser();
  // Signed out is not an error for the screen: it still needs to know whether Jilo is set up.
  if (!user) return Response.json({ signedIn: false, config: { missing: jiloMissing(), ready: jiloMissing().length === 0, devConsole: devConsoleEnabled() } });
  return Response.json({ signedIn: true, ...snapshot(user) });
}
