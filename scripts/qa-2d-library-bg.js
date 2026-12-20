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
  page.on("response", response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
  return { context, page, errors };
}

async function capture(page, name, width) {
  if (evidence) await page.screenshot({ path: `${evidence}/${name}-${width}.png` });
}

async function geometry(page, label) {
  const result = await page.evaluate(() => {
    const selectors = {
      terminal: ".site-terminal", theme: ".site-theme-switcher", selector: ".mode-toggle",
      panel: "#hero > .max-w-3xl", heading: "#hero h1", subtitle: "#hero p", about: "#hero button", world: "#hero a", footer: "#root > .absolute.bottom-0",
    };
    const boxes = Object.fromEntries(Object.entries(selectors).map(([name, selector]) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing ${name}: ${selector}`);
      const r = element.getBoundingClientRect();
      return [name, { left: r.left, right: r.right, top: r.top, bottom: r.bottom }];
    }));
    const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const pairs = [["terminal", "theme"], ["terminal", "heading"], ["terminal", "subtitle"], ["terminal", "about"], ["terminal", "world"], ["selector", "theme"], ["selector", "terminal"], ["selector", "footer"], ["footer", "panel"], ["footer", "heading"], ["footer", "subtitle"], ["footer", "about"], ["footer", "world"]];
    return { boxes, overlaps: Object.fromEntries(pairs.map(([a, b]) => [`${a}/${b}`, overlap(boxes[a], boxes[b])])), overflow: Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector("#root").scrollWidth - document.querySelector("#root").clientWidth) };
  });
  console.log(`geometry ${label}: ${JSON.stringify(result)}`);
  for (const [pair, area] of Object.entries(result.overlaps)) expect(area, `${label} ${pair}`).toBe(0);
  expect(result.overflow, `${label} horizontal overflow`).toBeLessThanOrEqual(1);
  if (await page.locator("#root").evaluate(root => root.scrollTop) === 0) expect(result.boxes.selector.top).toBeGreaterThanOrEqual(-1);
  expect(result.boxes.selector.right).toBeLessThanOrEqual(page.viewportSize().width + 1);
}

async function localPopup(page, trigger, width) {
  const hero = page.locator("#hero > .max-w-3xl");
  const heroTop = () => hero.evaluate(element => element.getBoundingClientRect().top + document.querySelector('#root').scrollTop);
  const before = await heroTop();
  await trigger.click();
  const panel = page.locator(".mode-toggle--library .mode-toggle-dropdown-panel:visible");
  await expect(panel).toBeVisible();
  await expect.poll(() => panel.evaluate(element => getComputedStyle(element).opacity)).toBe('1');
  const details = await panel.evaluate(element => {
    const r = element.getBoundingClientRect();
    const intersects = other => {
      const b = other.getBoundingClientRect();
      return Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
    };
    return { position: getComputedStyle(element).position, left: r.left, right: r.right, top: r.top, bottom: r.bottom, overlaps: [...document.querySelectorAll('.site-terminal, .site-theme-switcher, #hero h1, #hero p, #hero button, #hero a, #projects h2, #projects h3, #projects p')].map(intersects) };
  });
  expect(details.position).toBe("static");
  expect(details.left).toBeGreaterThanOrEqual(0);
  expect(details.right).toBeLessThanOrEqual(width);
  expect(details.top).toBeGreaterThanOrEqual(0);
  expect(details.bottom).toBeLessThanOrEqual(720);
  expect(details.overlaps.every(area => area === 0)).toBe(true);
  expect(await heroTop()).toBeGreaterThan(before);
  const label = (await trigger.getAttribute('aria-label')).includes('variant') ? 'variant' : 'version';
  await capture(page, `local-${label}-${new URL(page.url()).port}`, width);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect.poll(async () => Math.abs(await heroTop() - before)).toBeLessThan(1);
}

async function touchCheck(browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 720 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  try {
    await page.goto(`${preview}/2d?variant=library`);
    await expect(page.locator(image)).toBeVisible();
    expect(await page.evaluate(() => [document.documentElement, document.body, document.querySelector('#root')].map(element => getComputedStyle(element).touchAction))).toEqual(['pan-y', 'pan-y', 'pan-y']);
    const cdp = await context.newCDPSession(page);
    const start = await page.locator('#root').evaluate(element => element.scrollTop);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 600 }] });
    for (const y of [550, 500, 450, 400, 350, 300]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.locator('#root').evaluate(element => element.scrollTop)).toBeGreaterThan(start);
    await page.goto(`${preview}/2d?variant=actual`);
    await expect(page.locator(path)).toHaveCount(1);
    expect(await page.evaluate(() => [document.documentElement, document.body, document.querySelector('#root')].map(element => getComputedStyle(element).touchAction))).toEqual(['none', 'none', 'none']);
  } finally { await context.close(); }
}

async function footerClearance(page) {
  const result = await page.evaluate(() => {
    const selector = document.querySelector('.mode-toggle').getBoundingClientRect();
    const footer = document.querySelector('#root > .absolute.bottom-0');
    const box = footer.getBoundingClientRect();
    const overlap = Math.max(0, Math.min(selector.right, box.right) - Math.max(selector.left, box.left)) * Math.max(0, Math.min(selector.bottom, box.bottom) - Math.max(selector.top, box.top));
    const hits = [...footer.querySelectorAll('a, a + div')].map(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    });
    return { overlap, hits, selectorTop: selector.top, selectorRight: selector.right };
  });
  expect(result.overlap).toBe(0);
  expect(result.hits).toEqual([true, true]);
  expect(result.selectorTop).toBeLessThan(200);
  expect(result.selectorRight).toBeGreaterThan(300);
}

async function settledRoundtrip(browser) {
  const { context, page, errors } = await pageFor(browser, 375);
  try {
    await page.goto(`${preview}/2d?variant=actual`);
    await expect(page.locator(path)).toHaveCount(1);
    await footerClearance(page);
    await page.goto(`${preview}/2d`);
    const selector = page.getByRole('button', { name: /select version/i });
    await selector.click();
    await page.getByRole('option', { name: '3D' }).click();
    await expect(page).toHaveURL(/force=3d/);
    await expect(page.locator('.mode-toggle .p-dropdown-label').first()).toHaveText('3D');
    await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toHaveCount(0);
    await expect(page.locator('canvas')).toBeVisible();
    expect(await page.evaluate(() => [document.documentElement, document.body, document.querySelector('#root')].map(element => getComputedStyle(element).touchAction))).toEqual(['none', 'none', 'none']);
    await expect.poll(async () => {
      const png = await page.screenshot({ clip: { x: 0, y: 320, width: 375, height: 300 } });
      return page.evaluate(async data => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width; canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const colors = new Set(); let lit = 0;
        for (let i = 0; i < pixels.length; i += 64) { if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 30) lit++; colors.add(`${pixels[i] >> 4},${pixels[i + 1] >> 4},${pixels[i + 2] >> 4}`); }
        return lit > 100 && colors.size > 10;
      }, png.toString('base64'));
    }, { timeout: 60000, intervals: [1000] }).toBe(true);
    await footerClearance(page);
    await capture(page, 'settled-3d', 375);
    await page.mouse.move(280, 350); await page.mouse.down(); await page.mouse.move(310, 380, { steps: 5 }); await page.mouse.up();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 280, y: 350 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 310, y: 380 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page).toHaveURL(/force=3d/);
    await selector.click();
    await page.getByRole('option', { name: '2D' }).click();
    await expect(page).toHaveURL(/\/2d$/);
    await expect(page.locator('.mode-toggle .p-dropdown-label').first()).toHaveText('2D');
    await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toHaveCount(0);
    await page.locator(image).evaluate(element => element.decode());
    await expect(page.locator(image)).toBeVisible();
    await capture(page, 'roundtrip-library', 375);
    expect(errors).toEqual([]);
  } finally { await context.close(); }
}

async function controlChecks(browser, width) {
  const { context, page, errors } = await pageFor(browser, width);
  try {
    await page.goto(`${preview}/2d`);
    await assertVariant(page, "library");
    await page.evaluate(() => document.fonts.ready);
    await capture(page, "preview-library-open-selector-closed", width);
    await geometry(page, `${width} terminal open`);
    await localPopup(page, page.getByRole("button", { name: /select version/i }), width);
    const terminal = page.locator(".site-terminal .p-accordion-header-link");
    await terminal.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#terminalEditor")).toBeHidden();
    await capture(page, "preview-library-collapsed", width);
    await geometry(page, `${width} terminal collapsed`);
    const clearance = await page.evaluate(() => {
      const footer = document.querySelector("#root > .absolute.bottom-0").getBoundingClientRect();
      return [...document.querySelectorAll("#hero button, #hero a")].map(element => {
        const rect = element.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        return { top: rect.top, bottom: rect.bottom, footerTop: footer.top, hit: element.contains(document.elementFromPoint(x, y)), scrollTop: document.querySelector("#root").scrollTop };
      });
    });
    console.log(`CTA clearance ${width}: ${JSON.stringify(clearance)}`);
    expect(clearance).toHaveLength(2);
    for (const action of clearance) {
      expect(action.scrollTop).toBe(0);
      expect(action.top).toBeGreaterThanOrEqual(0);
      expect(action.bottom).toBeLessThanOrEqual(action.footerTop);
      expect(action.hit).toBe(true);
    }
    await page.locator("#hero button").click({ trial: true });
    await page.locator("#hero a").click({ trial: true });
    expect(await page.locator("#root").evaluate(root => root.scrollTop)).toBe(0);
    const selector = page.getByRole("button", { name: /select version/i });
    await selector.click();
    await capture(page, "preview-library-collapsed-selector-open", width);
    await page.keyboard.press("Escape");
    await terminal.focus();
    await page.keyboard.press("Enter");
    const editor = page.locator("#terminalEditor");
    await expect(editor).toBeVisible();
    await editor.click();
    await page.keyboard.type("help");
    await page.keyboard.press("Enter");
    await expect(page.locator(".site-terminal")).toContainText("clears the console");
    expect(await selector.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    })).toBe(true);
    await selector.click();
    const panel = page.locator(".mode-toggle-dropdown-panel:visible");
    await expect(panel.getByRole("option", { name: "2D" })).toBeVisible();
    await expect(panel.getByRole("option", { name: "3D" })).toBeVisible();
    const rect = await panel.boundingBox();
    expect(rect.x).toBeGreaterThanOrEqual(-1);
    expect(rect.y).toBeGreaterThanOrEqual(-1);
    expect(rect.x + rect.width).toBeLessThanOrEqual(width + 1);
    expect(rect.y + rect.height).toBeLessThanOrEqual(721);
    await capture(page, "preview-library-selector-open", width);
    await page.keyboard.press("Escape");
    await page.locator("#root").evaluate(root => { root.scrollTop = root.scrollHeight; });
    await geometry(page, `${width} footer`);
    await capture(page, "preview-library-footer", width);
    await selector.click();
    await panel.getByRole("option", { name: "3D" }).click();
    await expect(page).toHaveURL(/force=3d/);
    await capture(page, "preview-force3d", width);
    await page.goto(`${preview}/2d?variant=library`);
    const about = page.locator("#hero button");
    await about.scrollIntoViewIfNeeded();
    await about.click();
    await expect.poll(() => page.locator("#about").evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(150);
    await page.goto(`${preview}/2d?variant=library`);
    const world = page.locator("#hero a");
    await world.scrollIntoViewIfNeeded();
    await world.click();
    await expect(page).toHaveURL(/force=3d/);
    expect(errors).toEqual([]);
  } finally { await context.close(); }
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
      await capture(page, `preview-${query ? query.slice(9) : "bare"}`, width);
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
    await capture(page, "dev-bare-actual", width);
    await page.evaluate(() => { window.__qaMarker = true; });
    const trigger = page.getByRole("button", { name: "Select 2D variant" });
    const selection = page.locator(".mode-toggle .p-dropdown-label").last();
    for (const [label, variant] of [["Library", "library"], ["Actual", "actual"]]) {
      await trigger.click();
      await page.getByRole("option", { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`variant=${variant}`));
      await expect(selection).toHaveText(label);
      await assertVariant(page, variant);
      await capture(page, `dev-switched-${variant}`, width);
      expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    }
    await page.goBack();
    await expect(page).toHaveURL(/variant=library/);
    await expect(selection).toHaveText("Library");
    await assertVariant(page, "library");
    await localPopup(page, page.getByRole("button", { name: /select version/i }), width);
    await localPopup(page, trigger, width);
    expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    if (width === 375) {
      await page.goto(`${dev}/2d?variant=library`);
      await page.evaluate(() => { window.__qaMarker = true; });
      expect(await page.locator('#root').evaluate(root => root.scrollTop)).toBe(0);
      await trigger.click();
      await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toBeVisible();
      await capture(page, 'dev-variant-natural-open', width);
      await page.mouse.move(180, 500);
      await page.mouse.wheel(0, 360);
      await expect.poll(() => page.locator('#root').evaluate(root => root.scrollTop)).toBeGreaterThan(0);
      await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toBeVisible();
      const clearance = await page.evaluate(() => {
        const footer = document.querySelector('#root > .absolute.bottom-0').getBoundingClientRect();
        return [...document.querySelectorAll('#hero > .max-w-3xl, #hero h1, #hero p, #hero button, #hero a')].map(element => {
          const r = element.getBoundingClientRect();
          const x = r.left + r.width / 2;
          const y = r.top + r.height / 2;
          return { name: element.tagName, top: r.top, bottom: r.bottom, footerTop: footer.top, hit: element.contains(document.elementFromPoint(x, y)) };
        });
      });
      console.log(`open variant hero clearance: ${JSON.stringify(clearance)}`);
      for (const item of clearance) {
        expect(item.top).toBeGreaterThanOrEqual(0);
        expect(item.bottom).toBeLessThanOrEqual(item.footerTop);
        expect(item.hit).toBe(true);
      }
      await page.locator('#hero button').click({ trial: true });
      await page.locator('#hero a').click({ trial: true });
      await capture(page, 'dev-variant-hero-reachable', width);
      await page.keyboard.press('Escape');
      await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toHaveCount(0);
      await capture(page, 'dev-variant-dismissed', width);
    }
    await page.locator('#projects').scrollIntoViewIfNeeded();
    const scrollGeometry = await page.evaluate(() => {
      const selector = document.querySelector('.mode-toggle').getBoundingClientRect();
      const project = document.querySelector('#projects').getBoundingClientRect();
      const controls = [...document.querySelectorAll('.mode-toggle .p-dropdown, .mode-toggle-dropdown-panel')];
      const text = [...document.querySelectorAll('#projects h2, #projects h3, #projects p')];
      const intersections = controls.flatMap(control => text.map(item => {
        const a = control.getBoundingClientRect(); const b = item.getBoundingClientRect();
        return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      }));
      const hits = text.flatMap(item => [...item.getClientRects()].filter(r => r.width && r.height && r.top >= 0 && r.bottom <= innerHeight).map(r => {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit?.closest('.mode-toggle, .mode-toggle-dropdown-panel');
      }));
      return { selectorBottom: selector.bottom, projectTop: project.top, scrollTop: document.querySelector('#root').scrollTop, position: getComputedStyle(document.querySelector('.mode-toggle')).position, controlCount: controls.length, intersections, hits };
    });
    console.log(`project scroll ${width}: ${JSON.stringify(scrollGeometry)}`);
    expect(scrollGeometry.scrollTop).toBeGreaterThan(0);
    expect(scrollGeometry.position).toBe('relative');
    expect(scrollGeometry.selectorBottom).toBeLessThanOrEqual(scrollGeometry.projectTop);
    expect(scrollGeometry.selectorBottom).toBeLessThanOrEqual(0);
    expect(scrollGeometry.controlCount).toBeGreaterThanOrEqual(2);
    expect(scrollGeometry.intersections.every(area => area === 0)).toBe(true);
    expect(scrollGeometry.hits.length).toBeGreaterThan(0);
    expect(scrollGeometry.hits.every(hit => !hit)).toBe(true);
    await capture(page, "dev-project-scroll", width);
    expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
    console.log(`dev ${width}: Library/Actual switch and Back without reload PASS`);
  } finally { await context.close(); }
}

const browser = await chromium.launch();
try {
  if (process.env.LIBRARY_GAPS_ONLY) {
    await devChecks(browser, 375);
  } else {
    await touchCheck(browser);
    await settledRoundtrip(browser);
    for (const width of [375, 768, 1280]) {
      await controlChecks(browser, width);
      if (!process.env.CONTROLS_ONLY && width !== 768) {
        await previewChecks(browser, width);
      }
      if (!process.env.CONTROLS_ONLY && dev) await devChecks(browser, width);
    }
  }
} finally { await browser.close(); }
