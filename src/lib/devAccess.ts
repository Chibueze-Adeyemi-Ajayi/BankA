/**
 * The Jilo console and the "reset demo" button read every call BankA makes to Jilo and can wipe all accounts, and the routes behind
 * them have no sign-in. They are on in development and off in production unless BANKA_DEV_CONSOLE=true, so a public deployment does
 * not show anyone's verification calls or let a stranger reset the demo.
 */
export function devConsoleEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== "production" || env.BANKA_DEV_CONSOLE === "true";
}
