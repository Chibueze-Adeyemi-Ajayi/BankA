import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

const pub = (p: string) => fileURLToPath(new URL(`../../public/${p}`, import.meta.url));

describe("the web app manifest", () => {
  const m = manifest();

  it("opens BankA as an app, in its own window, from its own address", () => {
    expect(m.name).toBe("BankA");
    expect(m.short_name).toBe("BankA");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
    expect(m.scope).toBe("/");
    expect(m.orientation).toBe("portrait");
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("names icons that exist, at the sizes it says, including a maskable one", async () => {
    const icons = m.icons ?? [];
    expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
    expect(icons.some((i) => i.sizes === "192x192" && i.purpose === "any")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512" && i.purpose === "any")).toBe(true);
    for (const i of icons) {
      const meta = await sharp(pub(i.src.replace(/^\//, ""))).metadata();
      expect(`${meta.width}x${meta.height}`, i.src).toBe(i.sizes);
      expect(meta.format).toBe("png");
    }
  });

  it("has a full-bleed maskable icon and an opaque iOS icon, so neither shows a hole or a white edge", async () => {
    const mask = await sharp(pub("icons/maskable-512.png")).stats();
    expect(mask.isOpaque).toBe(true);
    const apple = await sharp(pub("icons/apple-touch-icon.png")).stats();
    expect(apple.isOpaque).toBe(true);
    expect((await sharp(pub("icons/apple-touch-icon.png")).metadata()).width).toBe(180);
  });
});

describe("the service worker", () => {
  const sw = readFileSync(pub("sw.js"), "utf8");

  it("never serves money or KYC from a cache: it steps aside for everything under /api and for other origins", () => {
    expect(sw).toContain('url.pathname.startsWith("/api/")) return');
    expect(sw).toContain("url.origin !== self.location.origin) return");
    expect(sw).toContain('req.method !== "GET") return');
  });

  it("falls back to the offline page for a page that cannot load, and caches only built files and icons", () => {
    expect(sw).toContain('req.mode === "navigate"');
    expect(sw).toContain('caches.match("/offline.html")');
    expect(sw).toContain('"/_next/static/"');
    expect(sw).not.toMatch(/caches\.open\([^)]*\)\.then\([^)]*\/api/);
  });

  it("keeps the offline page it falls back to", () => {
    const offline = readFileSync(pub("offline.html"), "utf8");
    expect(offline).toContain("You are offline");
    expect(sw).toContain('"/offline.html"');
  });
});
