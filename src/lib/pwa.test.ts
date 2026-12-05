import { describe, expect, it } from "vitest";
import { detectPlatform, installHelp, isInAppBrowser, isIosSafari } from "./pwa";

const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0.0.0 Mobile/15E148 Safari/604.1";
const IPHONE_INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
const ANDROID_WEBVIEW = "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36";
const MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

describe("platform detection", () => {
  it("tells iPhone, iPad (which says it is a Mac), Android and the rest apart", () => {
    expect(detectPlatform(IPHONE_SAFARI)).toBe("ios");
    expect(detectPlatform(IPAD, 5)).toBe("ios");                    // a Mac with a touch screen
    expect(detectPlatform(MAC_CHROME, 0)).toBe("other");            // a real Mac
    expect(detectPlatform(ANDROID_CHROME)).toBe("android");
  });

  it("knows Safari from other iOS browsers and from browsers inside other apps", () => {
    expect(isIosSafari(IPHONE_SAFARI)).toBe(true);
    expect(isIosSafari(IPHONE_CHROME)).toBe(false);
    expect(isIosSafari(IPHONE_INSTAGRAM)).toBe(false);
    expect(isInAppBrowser(IPHONE_INSTAGRAM)).toBe(true);
    expect(isInAppBrowser(ANDROID_WEBVIEW)).toBe(true);
    expect(isInAppBrowser(IPHONE_SAFARI)).toBe(false);
  });
});

describe("installHelp", () => {
  const base = { standalone: false, canPrompt: false };

  it("shows nothing once the app is open from the home screen", () => {
    expect(installHelp({ ...base, userAgent: IPHONE_SAFARI, standalone: true })).toEqual({ kind: "none" });
    expect(installHelp({ ...base, userAgent: ANDROID_CHROME, canPrompt: true, standalone: true })).toEqual({ kind: "none" });
  });

  it("offers the one-button prompt wherever the browser gave one", () => {
    expect(installHelp({ ...base, userAgent: ANDROID_CHROME, canPrompt: true })).toEqual({ kind: "prompt" });
    expect(installHelp({ ...base, userAgent: MAC_CHROME, canPrompt: true })).toEqual({ kind: "prompt" });
  });

  it("tells an iPhone where to tap, and says it differently outside Safari", () => {
    expect(installHelp({ ...base, userAgent: IPHONE_SAFARI })).toEqual({ kind: "ios-share", browser: "safari" });
    expect(installHelp({ ...base, userAgent: IPHONE_CHROME })).toEqual({ kind: "ios-share", browser: "other" });
    expect(installHelp({ ...base, userAgent: IPAD, maxTouchPoints: 5 })).toEqual({ kind: "ios-share", browser: "safari" });
  });

  it("points Android at the browser menu when there is no prompt, and an in-app browser at a real one", () => {
    expect(installHelp({ ...base, userAgent: ANDROID_CHROME })).toEqual({ kind: "android-menu" });
    expect(installHelp({ ...base, userAgent: IPHONE_INSTAGRAM })).toEqual({ kind: "open-browser" });
    expect(installHelp({ ...base, userAgent: ANDROID_WEBVIEW, canPrompt: true })).toEqual({ kind: "open-browser" });
  });

  it("says nothing on a desktop browser that offers no prompt", () => {
    expect(installHelp({ ...base, userAgent: MAC_CHROME })).toEqual({ kind: "none" });
  });
});
