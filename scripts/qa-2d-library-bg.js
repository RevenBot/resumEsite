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

async function assertHeroContrast(page, state) {
  await page.locator("#hero .p-button-outlined").evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
  });
  const ratios = await page.evaluate(() => {
    const panel = document.querySelector("#hero > .max-w-3xl");
    const button = document.querySelector("#hero .p-button-outlined");
    const parse = color => {
      const values = color.match(/[\d.]+/g).map(Number);
      return [values[0], values[1], values[2], values[3] ?? 1];
    };
    const blend = (front, back) => front.slice(0, 3).map((value, i) => value * front[3] + back[i] * (1 - front[3]));
    const luminance = color => color.map(value => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (foreground, background) => {
      const a = luminance(blend(parse(foreground), background));
      const b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const panelColor = parse(getComputedStyle(panel).backgroundColor);
    const background = panelColor.slice(0, 3);
    const style = getComputedStyle(button);
    const buttonBackground = blend(parse(style.backgroundColor), background);
    return {
      panelAlpha: panelColor[3],
      heading: ratio(getComputedStyle(panel.querySelector("h1")).color, background),
      subtitle: ratio(getComputedStyle(panel.querySelector("p")).color, background),
      about: ratio(style.color, buttonBackground),
      border: ratio(style.borderTopColor, background),
      outline: ratio(style.outlineColor, background),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
    };
  });
  console.log(`hero contrast ${state}: ${JSON.stringify(ratios)}`);
  expect(ratios.panelAlpha).toBe(1);
  for (const key of ["heading", "subtitle", "about"]) expect(ratios[key], `${state} ${key}`).toBeGreaterThanOrEqual(4.5);
  expect(ratios.border, `${state} border`).toBeGreaterThanOrEqual(3);
  if (state.includes("focus")) {
    expect(ratios.outlineStyle).not.toBe("none");
    expect(ratios.outlineWidth).toBeGreaterThanOrEqual(2);
    expect(ratios.outline).toBeGreaterThanOrEqual(3);
  }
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
    await page.locator("#hero").scrollIntoViewIfNeeded();
    const clip = await page.evaluate(() => {
      const hero = document.querySelector("#hero");
      const box = hero.getBoundingClientRect();
      const exclusions = [...document.querySelectorAll(".site-terminal, #hero > .max-w-3xl, #hero button, #hero a, .mode-toggle")]
        .map(element => element.getBoundingClientRect());
      const size = 8;
      for (let y = Math.ceil(Math.max(box.top + 4, 16)); y + size <= Math.min(box.bottom - 4, innerHeight - 16); y += 4) {
        for (let x = Math.ceil(Math.max(box.left + 4, 16)); x + size <= Math.min(box.right - 4, innerWidth - 16); x += 4) {
          if (exclusions.some(rect => x < rect.right && x + size > rect.left && y < rect.bottom && y + size > rect.top)) continue;
          let clear = true;
          for (let dy = 0; dy < size && clear; dy++) {
            for (let dx = 0; dx < size; dx++) {
              if (document.elementFromPoint(x + dx + 0.5, y + dy + 0.5) !== hero) { clear = false; break; }
            }
          }
          if (clear) return { x, y, width: size, height: size, topElement: hero.id };
        }
      }
      return null;
    });
    expect(clip, "visible unobstructed hero patch").not.toBeNull();
    console.log(`hero pixel probe ${width}: ${JSON.stringify(clip)}`);
    expect(clip.topElement).toBe("hero");
    delete clip.topElement;
    const visible = await page.screenshot({ clip });
    await img.evaluate(element => { element.style.visibility = "hidden"; });
    const hidden = await page.screenshot({ clip });
    expect(visible.equals(hidden), "library must contribute visible hero-edge pixels").toBe(false);
    await img.evaluate(element => { element.style.visibility = ""; });
    const cta = page.locator("#hero .p-button-outlined");
    for (const theme of ["dark", "light"]) {
      await page.mouse.move(0, 0);
      await assertHeroContrast(page, `${theme} default`);
      await cta.hover();
      await assertHeroContrast(page, `${theme} hover`);
      await page.mouse.down();
      await assertHeroContrast(page, `${theme} active`);
      await page.mouse.up();
      await page.keyboard.press("Tab");
      await cta.focus();
      await assertHeroContrast(page, `${theme} focus`);
      if (theme === "dark") {
        const previousPanel = await page.locator("#hero > .max-w-3xl").evaluate(element => getComputedStyle(element).backgroundColor);
        await page.locator(".site-theme-switcher .pi-moon").click();
        await expect(page.locator("#theme-link")).toHaveAttribute("href", /lara-light-purple/);
        await expect.poll(() => page.locator("#hero > .max-w-3xl").evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(previousPanel);
      }
    }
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
