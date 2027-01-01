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
      terminal: ".site-terminal", language: ".site-language-selector", theme: ".site-theme-button", selector: ".mode-toggle",
      panel: "#hero > .max-w-3xl", heading: "#hero h1", subtitle: "#hero p", about: "#hero button", world: "#hero a", footer: "#root > .absolute.bottom-0",
    };
    const boxes = Object.fromEntries(Object.entries(selectors).map(([name, selector]) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing ${name}: ${selector}`);
      const r = element.getBoundingClientRect();
      return [name, { left: r.left, right: r.right, top: r.top, bottom: r.bottom }];
    }));
    const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const pairs = [["terminal", "language"], ["terminal", "theme"], ["terminal", "heading"], ["terminal", "subtitle"], ["terminal", "about"], ["terminal", "world"], ["selector", "language"], ["selector", "theme"], ["selector", "terminal"], ["selector", "footer"], ["footer", "panel"], ["footer", "heading"], ["footer", "subtitle"], ["footer", "about"], ["footer", "world"]];
    return { boxes, overlaps: Object.fromEntries(pairs.map(([a, b]) => [`${a}/${b}`, overlap(boxes[a], boxes[b])])), overflow: Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector("#root").scrollWidth - document.querySelector("#root").clientWidth) };
  });
  console.log(`geometry ${label}: ${JSON.stringify(result)}`);
  for (const [pair, area] of Object.entries(result.overlaps)) expect(area, `${label} ${pair}`).toBe(0);
  expect(result.overflow, `${label} horizontal overflow`).toBeLessThanOrEqual(1);
  if (await page.locator("#root").evaluate(root => root.scrollTop) === 0) expect(result.boxes.selector.top).toBeGreaterThanOrEqual(-1);
  expect(result.boxes.selector.right).toBeLessThanOrEqual(page.viewportSize().width + 1);
}

async function floatingPopup(page, name, width) {
  const trigger = page.getByRole("button", { name: `Select ${name}` });
  const layout = () => page.locator(".site-terminal, #hero").evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().toJSON())
  );
  const before = await layout();
  await trigger.click();
  const panel = page.locator("body > .site-controls-dropdown-panel:visible");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS("position", "absolute");
  await expect.poll(() => panel.evaluate(element => getComputedStyle(element).opacity)).toBe('1');
  const menu = await panel.boundingBox();
  const button = await trigger.boundingBox();
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.x + menu.width).toBeLessThanOrEqual(width);
  expect(Math.abs(menu.y - (button.y + button.height))).toBeLessThanOrEqual(1);
  expect(menu.y + menu.height).toBeLessThanOrEqual(page.viewportSize().height);
  expect(await layout()).toEqual(before);
  await capture(page, `floating-${name}-${new URL(page.url()).port}`, width);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  expect(await layout()).toEqual(before);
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
    expect(await page.evaluate(() => [document.documentElement, document.body, document.querySelector('#root')].map(element => getComputedStyle(element).touchAction))).toEqual(['pan-y', 'pan-y', 'pan-y']);
    const actualStart = await page.locator('#root').evaluate(element => element.scrollTop);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 600 }] });
    for (const y of [550, 500, 450, 400, 350, 300]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.locator('#root').evaluate(element => element.scrollTop)).toBeGreaterThan(actualStart);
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
    const toolbar = document.querySelector(".site-toolbar");
    const toolbarRight = toolbar.getBoundingClientRect().right;
    const row = toolbar.parentElement;
    const controlsRight = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight);
    return { overlap, hits, selectorTop: selector.top, toolbarRight, controlsRight };
  });
  expect(result.overlap).toBe(0);
  expect(result.hits).toEqual([true, true]);
  expect(result.selectorTop).toBeLessThan(200);
  expect(result.toolbarRight).toBe(result.controlsRight);
}

async function controlsAppearance(page) {
  return page.evaluate(() => {
    const read = (selector, properties) => {
      const style = getComputedStyle(document.querySelector(selector));
      return properties.map(property => style[property]);
    };
    const surface = ["backgroundColor", "borderTopColor", "borderTopLeftRadius"];
    const label = ["color", "fontSize", "paddingInlineStart", "paddingInlineEnd"];
    return {
      language: read(".site-language-selector .p-dropdown", surface),
      languageLabel: read(".site-language-selector .p-dropdown-label", label),
      version: read(".mode-toggle .p-dropdown", surface),
      versionLabel: read(".mode-toggle .p-dropdown-label", label),
      terminalHeader: read(".site-terminal .p-accordion-header-link", [...surface, "color", "paddingTop", "paddingInlineStart"]),
      terminalEditor: read("#terminalEditor", ["backgroundColor", "color", "fontFamily", "fontSize"]),
    };
  });
}

async function settledRoundtrip(browser) {
  const { context, page, errors } = await pageFor(browser, 375);
  try {
    await page.goto(`${preview}/2d?variant=actual`);
    await expect(page.locator(path)).toHaveCount(1);
    await footerClearance(page);
    await page.goto(`${preview}/2d?variant=library`);
    const terminal = await openTerminal(page);
    const editor = page.locator("#terminalEditor");
    await editor.click();
    await page.keyboard.type("help");
    await page.keyboard.press("Enter");
    await expect(editor).toContainText("clears the console");
    const controls = page.locator(".site-language-selector .p-dropdown, .mode-toggle .p-dropdown, .site-theme-button, .site-terminal, #terminalEditor");
    const initialLayout = await controls.evaluateAll(elements => {
      window.sharedControls = elements;
      return elements.map(element => element.getBoundingClientRect().toJSON());
    });
    const currentLayout = () => controls.evaluateAll(elements =>
      elements.map(element => element.getBoundingClientRect().toJSON())
    );
    const appearance2d = await controlsAppearance(page);
    const selector = page.getByRole('button', { name: /select version/i });
    await selector.click();
    const menuBackground2d = await page.locator(".mode-toggle-dropdown-panel:visible").evaluate(panel => getComputedStyle(panel).backgroundColor);
    await page.getByRole('option', { name: '3D' }).click();
    await expect(page).toHaveURL(/force=3d/);
    await expect(page.locator('.mode-toggle .p-dropdown-label').first()).toHaveText('3D');
    await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toHaveCount(0);
    await expect(page.locator('canvas')).toBeVisible();
    await expect(terminal).toHaveAttribute("aria-expanded", "true");
    await expect(editor).toContainText("clears the console");
    expect(await controls.evaluateAll(elements => elements.every((element, index) => element === window.sharedControls[index]))).toBe(true);
    expect(await currentLayout()).toEqual(initialLayout);
    await page.evaluate(() => document.activeElement?.blur());
    await expect.poll(() => controlsAppearance(page)).toEqual(appearance2d);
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
    const menuBackground3d = await page.locator(".mode-toggle-dropdown-panel:visible").evaluate(panel => getComputedStyle(panel).backgroundColor);
    expect(menuBackground3d).toBe(menuBackground2d);
    await page.evaluate(() => { Math.random = () => 0.1; });
    await page.getByRole('option', { name: '2D' }).click();
    await expect(page).toHaveURL(/\/2d$/);
    await expect(page.locator('.mode-toggle .p-dropdown-label').first()).toHaveText('2D');
    await expect(page.locator('.mode-toggle-dropdown-panel:visible')).toHaveCount(0);
    await assertVariant(page, "actual");
    await expect(terminal).toHaveAttribute("aria-expanded", "true");
    await expect(editor).toContainText("clears the console");
    expect(await controls.evaluateAll(elements => elements.every((element, index) => element === window.sharedControls[index]))).toBe(true);
    expect(await currentLayout()).toEqual(initialLayout);
    await capture(page, 'roundtrip-random-actual', 375);
    expect(errors).toEqual([]);
  } finally { await context.close(); }
}

async function openTerminal(page) {
  const terminal = page.locator(".site-terminal .p-accordion-header-link");
  if ((await terminal.getAttribute("aria-expanded")) === "false") {
    await terminal.press("Enter");
  }
  await expect(page.locator("#terminalEditor")).toBeVisible();
  await expect.poll(() => terminal.evaluate(header => {
    const container = header.closest(".site-terminal");
    const body = container.querySelector(".site-terminal-body");
    return body && container.getBoundingClientRect().bottom >= body.getBoundingClientRect().bottom;
  })).toBe(true);
  return terminal;
}

async function controlChecks(browser, width) {
  const { context, page, errors } = await pageFor(browser, width);
  try {
    await page.goto(`${preview}/2d?variant=library`);
    await assertVariant(page, "library");
    await assertSelectorAlignment(page);
    const themeButton = page.getByRole("button", { name: "Switch color theme" });
    await themeButton.press("Space");
    await expect(themeButton).toHaveAttribute("aria-pressed", "true");
    await themeButton.press("Space");
    await expect(themeButton).toHaveAttribute("aria-pressed", "false");
    await page.evaluate(() => document.fonts.ready);
    const terminal = await openTerminal(page);
    await capture(page, "preview-library-open-selector-closed", width);
    await geometry(page, `${width} terminal open`);
    await floatingPopup(page, "version", width);
    await floatingPopup(page, "language", width);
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
    await floatingPopup(page, "version", width);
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

async function randomVariantChecks(browser) {
  for (const [random, variant, other] of [[0.1, "actual", "library"], [0.9, "library", "actual"]]) {
    const { context, page, errors } = await pageFor(browser, 375);
    try {
      await page.addInitScript(value => { Math.random = () => value; }, random);
      await page.goto(`${preview}/2d`);
      await assertVariant(page, variant);
      await page.evaluate(value => {
        Math.random = () => value;
        history.replaceState(null, "", "/2d?variant=invalid");
      }, 1 - random);
      await assertVariant(page, variant);
      await page.evaluate(value => history.pushState(null, "", "/2d?variant=" + value), other);
      await assertVariant(page, other);
      await page.goBack();
      await assertVariant(page, variant);
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  }
  console.log("Both random 2D variants, stable selection, and explicit overrides PASS");
}

async function assertSelectorAlignment(page) {
  const clipped = await page.locator(".site-controls-dropdown .p-dropdown-label").evaluateAll(labels =>
    labels.filter(label => label.scrollWidth > label.clientWidth).map(label => label.textContent)
  );
  expect(clipped).toEqual([]);
  const controls = await page.locator(".site-controls-dropdown, .site-theme-button").evaluateAll(elements => elements.map(element => {
    const { top, height, left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return { left, right, appearance: { top, height, background: style.backgroundColor, radius: style.borderRadius } };
  }));
  expect(controls).toHaveLength(3);
  for (let index = 1; index < controls.length; index++) {
    expect(controls[index].appearance).toEqual(controls[0].appearance);
    expect(controls[index].left).toBeGreaterThan(controls[index - 1].right);
  }
  const rightEdge = await page.locator(".site-toolbar").evaluate(element => element.getBoundingClientRect().right);
  expect(controls.at(-1).right).toBe(rightEdge);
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
    for (const variant of ["actual", "library"]) {
      await page.goto(`${preview}/2d?variant=${variant}`);
      await assertVariant(page, variant);
      await capture(page, `preview-${variant}`, width);
      await assertSelectorAlignment(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto(`${preview}/2d?variant=actual`);
    await assertVariant(page, "actual");
    await page.locator("#hero button").click();
    await expect.poll(() => page.locator("#about").evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(150);
    await page.locator("#hero a").click();
    await expect(page).toHaveURL(/force=3d/);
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
        await page.getByRole("button", { name: "Switch color theme" }).click();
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
    await page.goto(`${dev}/2d?variant=actual`);
    await assertVariant(page, "actual");
    await capture(page, "dev-actual", width);
    await page.evaluate(() => { window.__qaMarker = true; });
    const trigger = page.getByRole("button", { name: "Select version" });
    for (const variant of ["library", "actual"]) {
      await page.evaluate(value => history.pushState(null, "", "/2d?variant=" + value), variant);
      await expect(page).toHaveURL(new RegExp(`variant=${variant}`));
      await assertVariant(page, variant);
      await capture(page, `dev-switched-${variant}`, width);
      expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    }
    await page.goBack();
    await expect(page).toHaveURL(/variant=library/);
    await assertVariant(page, "library");
    await floatingPopup(page, "version", width);
    expect(await page.evaluate(() => window.__qaMarker)).toBe(true);
    if (width === 375) {
      await page.goto(`${dev}/2d?variant=library`);
      await page.evaluate(() => { window.__qaMarker = true; });
      expect(await page.locator('#root').evaluate(root => root.scrollTop)).toBe(0);
      await openTerminal(page);
      await trigger.click();
      const versionPanel = page.locator('.mode-toggle-dropdown-panel:visible');
      await expect(versionPanel).toBeVisible();
      await expect.poll(() => versionPanel.evaluate(panel => getComputedStyle(panel).opacity)).toBe("1");
      const before = (await versionPanel.boundingBox()).y;
      await page.mouse.move(180, 500);
      await page.mouse.wheel(0, 24);
      await expect.poll(() => page.locator('#root').evaluate(root => root.scrollTop)).toBeGreaterThan(0);
      await expect.poll(async () => (await versionPanel.boundingBox()).y).toBeLessThan(before);
      const button = await trigger.boundingBox();
      expect(Math.abs((await versionPanel.boundingBox()).y - (button.y + button.height))).toBeLessThanOrEqual(1);
      await page.keyboard.press('Escape');
      await expect(versionPanel).toBeHidden();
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
      return { selectorBottom: selector.bottom, projectTop: project.top, scrollTop: document.querySelector('#root').scrollTop, position: getComputedStyle(document.querySelector('.site-controls')).position, controlCount: controls.length, intersections, hits };
    });
    console.log(`project scroll ${width}: ${JSON.stringify(scrollGeometry)}`);
    expect(scrollGeometry.scrollTop).toBeGreaterThan(0);
    expect(scrollGeometry.position).toBe('relative');
    expect(scrollGeometry.selectorBottom).toBeLessThanOrEqual(scrollGeometry.projectTop);
    expect(scrollGeometry.selectorBottom).toBeLessThanOrEqual(0);
    expect(scrollGeometry.controlCount).toBe(1);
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
    await randomVariantChecks(browser);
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
