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
    const footerState = await desktop.locator("footer").evaluate(el => ({ position: getComputedStyle(el).position, bottom: el.getBoundingClientRect().bottom, viewport: window.innerHeight, parentTag: el.parentElement?.tagName, parentClass: el.parentElement?.className, directChild: el.matches("body>footer"), pinnedStyleLoaded: !!document.getElementById("pinned-footer-20261207") }));
    check("Footer stays pinned to viewport", ["fixed","sticky"].includes(footerState.position) && footerState.bottom <= footerState.viewport + 2, JSON.stringify(footerState));
    const section08 = desktop.locator("#join-team");
    const section08Structure = await section08.evaluate(el => ({
      columns: getComputedStyle(el.querySelector(".join-three-grid")).gridTemplateColumns.split(" ").filter(Boolean).length,
      cards: el.querySelectorAll(".join-three-left > .join-team-reminder, .join-three-left > .aa2027-board, .join-three-grid > .join-team-side-compact").length,
      links: el.querySelectorAll(".join-program-last-row a").length,
      rowOverflow: getComputedStyle(el.querySelector(".join-program-last-row")).overflowX
    }));
    check("Section 08 preserves three cards and three final program links", section08Structure.cards === 3 && section08Structure.links === 3, JSON.stringify(section08Structure));
    check("Section 08 program links have no internal scrollbar", section08Structure.rowOverflow !== "auto" && section08Structure.rowOverflow !== "scroll", JSON.stringify(section08Structure));
    await section08.screenshot({ path: "artifacts/browser/section-08-desktop.png" });
    const addRec = desktop.locator("#addRecommendationButton");
    check("Recommendation Add button exists below Explore details", await addRec.count() === 1);
    await addRec.click();
    const dialog = desktop.locator("#recommendationDialog");
    check("Recommendation popup opens on desktop", await dialog.isVisible());
    check("Four social-connection icon buttons rendered", await dialog.locator("[data-recommendation-provider]").count() === 4);
    check("Visitor Submit button remains locked without verified social account", await dialog.locator("#recommendationSubmit").isDisabled());
    check("Owner approval controls hidden for an anonymous visitor", await dialog.locator("#recommendationOwner").isHidden());
    await desktop.screenshot({ path: "artifacts/browser/recommendation-desktop.png", fullPage: false });
    await dialog.locator("#recommendationClose").click();
    check("Recommendation popup closes", await dialog.isHidden());
    await desktop.screenshot({ path: "artifacts/browser/desktop.png", fullPage: false });
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await mobile.goto(BASE, { waitUntil: "domcontentloaded", timeout: 45000 });
    await mobile.locator(".deck-dot").first().waitFor({ timeout: 12000 });
    check("Mobile has five slide selectors", await mobile.locator(".deck-dot").count() === 5);
    check("Mobile side navigation does not obstruct the compact view", !(await mobile.locator(".deck-side-arrow.next").isVisible()));
    const overflow = await mobile.evaluate(() => ({ width: window.innerWidth, scroll: document.documentElement.scrollWidth }));
    check("Mobile page has no horizontal overflow", overflow.scroll <= overflow.width + 2, JSON.stringify(overflow));
    const section08Mobile = await mobile.locator("#join-team .join-program-last-row").evaluate(el => ({
      overflow: getComputedStyle(el).overflowX,
      width: el.getBoundingClientRect().width,
      scrollWidth: el.scrollWidth,
      linkCount: el.querySelectorAll("a").length
    }));
    check("Section 08 mobile links wrap without internal scrolling", section08Mobile.linkCount === 3 && section08Mobile.overflow !== "auto" && section08Mobile.overflow !== "scroll" && section08Mobile.scrollWidth <= section08Mobile.width + 2, JSON.stringify(section08Mobile));
    await mobile.locator("#join-team").screenshot({ path: "artifacts/browser/section-08-mobile.png" });
    await mobile.locator("#addRecommendationButton").click();
    check("Recommendation popup opens on emulated 390px mobile", await mobile.locator("#recommendationDialog").isVisible());
    const popupSize = await mobile.locator(".recommendation-dialog-panel").evaluate(el => ({ left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, width: window.innerWidth }));
    check("Recommendation popup fits mobile viewport", popupSize.left >= -1 && popupSize.right <= popupSize.width + 1, JSON.stringify(popupSize));
    await mobile.screenshot({ path: "artifacts/browser/recommendation-mobile.png", fullPage: false });
    await mobile.locator("#recommendationClose").click();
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
