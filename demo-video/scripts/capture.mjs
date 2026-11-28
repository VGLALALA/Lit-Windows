// Captures the running site as 1920x1080 stills for the video. Usage: BASE=https://lit-windows.vercel.app npm run capture
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const BASE = (process.env.BASE || "http://localhost:3108").replace(/\/$/, "");
const OUT = path.join(root, "public", "shots");
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
  args: ["--hide-scrollbars", "--force-color-profile=srgb"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);

async function shot(name, url, opts = {}) {
  await page.goto(BASE + url, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 400));
  const file = path.join(OUT, name + ".png");
  if (opts.selector) await (await page.$(opts.selector)).screenshot({ path: file });
  else await page.screenshot({ path: file, fullPage: !!opts.full });
  console.log("captured", name);
}

async function demoLogin(role) {
  await page.goto(BASE + "/login", { waitUntil: "networkidle0" });
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click(`button[data-demo="${role}"]`)]);
}

await shot("home", "/?at=saturday");
await shot("home-now", "/");
await shot("directory", "/directory?cat=food-drink");
await shot("search-miss", "/directory?q=bike+repair");
await shot("business", "/b/bannock-bakehouse", { full: true });
await shot("needs", "/needs", { full: true });
await shot("board", "/board");
await shot("post", "/board/post_001");
await shot("flyer", "/board/post_001/flyer", { full: true });
await shot("poster", "/b/bannock-bakehouse/poster", { full: true });
await shot("login", "/login");
await shot("privacy", "/privacy");

// The whole street in one wide image, to pan across.
await page.setViewport({ width: 5600, height: 1080, deviceScaleFactor: 2 });
await page.goto(BASE + "/?at=saturday", { waitUntil: "networkidle0" });
await page.addStyleTag({ content: "main{max-width:none!important} .street{display:inline-block} .street-scroll{overflow:visible!important}" });
await new Promise((r) => setTimeout(r, 300));
await (await page.$(".street")).screenshot({ path: path.join(OUT, "street-wide.png") });
console.log("captured street-wide");
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

// Share preview image.
const og = await fetch(BASE + "/board/post_001/opengraph-image");
fs.writeFileSync(path.join(OUT, "og.png"), Buffer.from(await og.arrayBuffer()));
console.log("captured og");

await demoLogin("owner");
await shot("me", "/me", { full: true });
await shot("edit", "/b/bannock-bakehouse/edit");
await demoLogin("admin");
await shot("admin", "/admin");

await browser.close();
fs.writeFileSync(path.join(root, "src", "site.json"), JSON.stringify({ base: BASE, capturedAt: new Date().toISOString() }, null, 2));
console.log("done:", BASE);
