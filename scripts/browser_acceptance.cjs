const { chromium } = require("playwright");
const fs = require("fs");
const BASE = "https://edcarsky.github.io/portfolio/";
const results = [];
const check = (name, ok, detail = "") => {
  console.log((ok ? "[PASS] " : "[FAIL] ") + name + (detail ? " " + detail : ""));
  results.push({ name, ok, detail });
};
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function test() {
  fs.mkdirSync("artifacts/browser", { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desktop.goto(BASE, { waitUntil: "domcontentloaded", timeout: 45000 });
    await desktop.locator(".deck-dot").first().waitFor({ timeout: 12000 });
    check("Desktop has five slide selectors", await desktop.locator(".deck-dot").count() === 5);
    const side = desktop.locator(".deck-side-arrow.next");
    check("Desktop right navigation arrow is visible", await side.isVisible());
    const status = desktop.locator(".deck-status");
    const first = (await status.textContent()).trim();
    await desktop.locator(".deck-dot").first().hover();
    await pause(6600);
    const afterHover = (await status.textContent()).trim();
    check("Slider pauses while hovering over number 1", afterHover === first, first + " -> " + afterHover);
    await side.click();
    const afterNext = (await status.textContent()).trim();
    check("Desktop next-page arrow changes slide", afterNext !== first, first + " -> " + afterNext);
    await desktop.locator(".deck-side-arrow.previous").click();
    check("Desktop previous-page arrow reverses slide", (await status.textContent()).trim() === first);
    const header = desktop.locator(".site-header");
    const headerBefore = await header.boundingBox();
    await desktop.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await pause(350);
    const headerAfter = await header.boundingBox();
    check("Header remains visible after scrolling", !!headerAfter && headerAfter.y >= -2 && headerAfter.y < 10, String(headerAfter?.y));
    const footerState = await desktop.locator("footer").evaluate(el => ({ position: getComputedStyle(el).position, bottom: el.getBoundingClientRect().bottom, viewport: window.innerHeight }));
    check("Footer stays pinned to viewport", ["fixed","sticky"].includes(footerState.position) && footerState.bottom <= footerState.viewport + 2, JSON.stringify(footerState));
    await desktop.screenshot({ path: "artifacts/browser/desktop.png", fullPage: false });
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await mobile.goto(BASE, { waitUntil: "domcontentloaded", timeout: 45000 });
    await mobile.locator(".deck-dot").first().waitFor({ timeout: 12000 });
    check("Mobile has five slide selectors", await mobile.locator(".deck-dot").count() === 5);
    check("Mobile side navigation does not obstruct the compact view", !(await mobile.locator(".deck-side-arrow.next").isVisible()));
    const overflow = await mobile.evaluate(() => ({ width: window.innerWidth, scroll: document.documentElement.scrollWidth }));
    check("Mobile page has no horizontal overflow", overflow.scroll <= overflow.width + 2, JSON.stringify(overflow));
    await mobile.screenshot({ path: "artifacts/browser/mobile.png", fullPage: false });
    await desktop.close();
    await mobile.close();
  } finally {
    await browser.close();
  }
}
test().catch(err => { console.error("[ERROR] Browser test failed:", err.message); process.exitCode = 1; }).finally(() => {
  const failed = results.filter(item => !item.ok);
  fs.writeFileSync("artifacts/browser/results.json", JSON.stringify(results, null, 2));
  console.log("[RESULT] " + results.length + " browser assertions; " + failed.length + " failed");
  if (failed.length) process.exitCode = 1;
});
