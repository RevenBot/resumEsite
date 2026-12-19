import { chromium, expect } from "@playwright/test";

const preview = process.env.PREVIEW_URL || "http://localhost:5173";
const dev = process.env.DEV_URL;
const image = ".library-background__library";
const scrollPath = "M 200,250 C 80,550 320,750 200,950 S 80,1350 200,1700 S 320,2050 200,2450 S 80,2800 200,3050";
const path = `svg path[d="${scrollPath}"]`;
const evidence = process.env.EVIDENCE_DIR;

async function pageFor(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 720 }, reducedMotion: "reduce", locale: "en" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  return { context, page, errors };
}

async function assertVariant(page, variant) {
  await expect(page.locator(image)).toHaveCount(variant === "library" ? 1 : 0);
  await expect(page.locator(path)).toHaveCount(variant === "actual" ? 1 : 0);
}

async function previewChecks(browser, width) {
  const { context, page, errors } = await pageFor(browser, width);
  try {
    for (const [query, variant] of [["?variant=actual", "actual"], ["?variant=library", "library"], ["", "library"], ["?variant=invalid", "library"]]) {
      await page.goto(`${preview}/2d${query}`);
      await assertVariant(page, variant);
      await expect(page.getByRole("button", { name: "Select 2D variant" })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto(`${preview}/2d?variant=library`);
    const img = page.locator(image);
    const dimensions = await img.evaluate(async element => {
      await element.decode();
      const rect = element.getBoundingClientRect();
      return { naturalWidth: element.naturalWidth, naturalHeight: element.naturalHeight, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    expect(dimensions.naturalWidth).toBeGreaterThan(0);
    expect(dimensions.naturalHeight).toBeGreaterThan(0);
    expect(dimensions.x).toBeLessThanOrEqual(0);
    expect(dimensions.y).toBeLessThanOrEqual(0);
    expect(dimensions.width).toBeGreaterThanOrEqual(width);
    expect(dimensions.height).toBeGreaterThanOrEqual(720);
    await page.evaluate(() => document.fonts.ready);
    if (evidence) await page.screenshot({ path: `${evidence}/library-${width}.png` });
    const clip = { x: width - 25, y: 400, width: 20, height: 20 };
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x + 10, y + 10)?.id, clip)).toBe("hero");
    const visible = await page.screenshot({ clip });
    await img.evaluate(element => { element.style.visibility = "hidden"; });
    const hidden = await page.screenshot({ clip });
    expect(visible.equals(hidden), "library must contribute visible hero-edge pixels").toBe(false);
    await img.evaluate(element => { element.style.visibility = ""; });
    const about = page.locator("#about");
    await page.locator("#hero button").click();
    await expect.poll(() => about.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(150);
    expect(errors).toEqual([]);
    console.log(`preview ${width}: variants, decoded cover image, visible pixels, CTA and console PASS`);
  } finally { await context.close(); }
}

async function devChecks(browser, width) {
  const { context, page, errors } = await pageFor(browser, width);
  try {
    await page.goto(`${dev}/2d`);
    await assertVariant(page, "actual");
    await page.evaluate(() => { window.__qaMarker = true; });
    const trigger = page.getByRole("button", { name: "Select 2D variant" });
    const selection = page.locator(".mode-toggle .p-dropdown-label").last();
    for (const [label, variant] of [["Library", "library"], ["Actual", "actual"]]) {
      await trigger.click();
      await page.getByRole("option", { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`variant=${variant}`));
      await expect(selection).toHaveText(label);
      await assertVariant(page, variant);
      expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    }
    await page.goBack();
    await expect(page).toHaveURL(/variant=library/);
    await expect(selection).toHaveText("Library");
    await assertVariant(page, "library");
    expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
    console.log(`dev ${width}: Library/Actual switch and Back without reload PASS`);
  } finally { await context.close(); }
}

const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    await previewChecks(browser, width);
    if (dev) await devChecks(browser, width);
  }
} finally { await browser.close(); }
