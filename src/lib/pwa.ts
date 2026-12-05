/** How BankA tells a visitor to put it on their home screen, which depends on the phone: Android can prompt, iOS cannot and must be told where to tap. */
export type Platform = "ios" | "android" | "other";

/** iPads report themselves as a Mac, so a Mac with a touch screen is an iPad. */
export function detectPlatform(userAgent: string, maxTouchPoints = 0): Platform {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

/** Safari itself, as opposed to Chrome, Firefox or Edge on iOS, or a browser built into another app (Facebook, Instagram, LinkedIn…). */
export function isIosSafari(userAgent: string): boolean {
  if (!/iPhone|iPad|iPod|Macintosh/i.test(userAgent)) return false;
  if (/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|LinkedInApp|Line\/|Twitter/i.test(userAgent)) return false;
  return /Safari\//i.test(userAgent);
}

/** A browser built into another app cannot add to the home screen at all. */
export function isInAppBrowser(userAgent: string): boolean {
  return /FBAN|FBAV|Instagram|LinkedInApp|Line\/|Twitter|MicroMessenger|; wv\)/i.test(userAgent);
}

export type InstallHelp =
  | { kind: "prompt" }                                   // the browser gave us an install prompt: one button
  | { kind: "ios-share"; browser: "safari" | "other" }   // Share, then Add to Home Screen
  | { kind: "android-menu" }                             // the browser menu, then Install app / Add to Home screen
  | { kind: "open-browser" }                             // inside another app's browser: open it in a real browser first
  | { kind: "none" };

/** What to show for this visitor. Nothing when the app is already installed (opened from the home screen). */
export function installHelp(input: { userAgent: string; maxTouchPoints?: number; standalone: boolean; canPrompt: boolean }): InstallHelp {
  if (input.standalone) return { kind: "none" };
  if (isInAppBrowser(input.userAgent)) return { kind: "open-browser" };
  if (input.canPrompt) return { kind: "prompt" };
  const platform = detectPlatform(input.userAgent, input.maxTouchPoints);
  if (platform === "ios") return { kind: "ios-share", browser: isIosSafari(input.userAgent) ? "safari" : "other" };
  if (platform === "android") return { kind: "android-menu" };
  return { kind: "none" };
}
