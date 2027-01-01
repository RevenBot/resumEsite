/**
 * qa-2d-astronaut.js
 *
 * Playwright QA script for the 2D astronaut scroll-path feature.
 * Verifies:
 * 1. Astronaut follows scroll and content resize, with a tangent at the endpoint.
 * 2. Astronaut transform stays constant with prefers-reduced-motion.
 * 3. Astronaut transform stays constant on minimal-tier device (low cores/memory, no WebGL).
 *
 * Run against the preview server:
 *   node scripts/qa-2d-astronaut.js
 *
 * Notes on Playwright headless: Chromium headless uses SwiftShader software WebGL by
 * default, which classifyTier() detects as 'minimal' tier (astronaut stays fixed at
 * midpoint). Test 1 therefore injects a full WebGL override to simulate a real GPU.
 */

import { chromium, expect } from "@playwright/test";

const BASE_URL = process.env.PREVIEW_URL || "http://localhost:5173";
const ASTRONAUT_SELECTOR = 'img[src="/img/homepage/astronaut.svg"]';

/** Full WebGL override — simulates a real GPU so tier !== 'minimal'. */
const WEBGL_REAL_GPU_INIT = () => {
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const gl = origGetContext.call(this, type, ...args);
    if (gl && (type === "webgl" || type === "webgl2")) {
      const origGetExtension = gl.getExtension.bind(gl);
      gl.getExtension = function (name) {
        if (name === "WEBGL_debug_renderer_info") {
          return { UNMASKED_VENDOR_WEBGL: 37442, UNMASKED_RENDERER_WEBGL: 37443 };
        }
        return origGetExtension(name);
      };
      const origGetParameter = gl.getParameter.bind(gl);
      gl.getParameter = function (param) {
        if (param === 37443) return "NVIDIA GeForce RTX 3080";
        if (param === 37442) return "NVIDIA Corporation";
        return origGetParameter(param);
      };
    }
    return gl;
  };
};

/** Stub prefers-reduced-motion to always return true. */
const REDUCED_MOTION_INIT = () => {
  Object.defineProperty(window, "matchMedia", {
    value: (query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      onchange: null,
    }),
    writable: true,
    configurable: true,
  });
};

/** Stub low-end device: 1 core, 1 GB memory, no WebGL. */
const MINIMAL_TIER_INIT = () => {
  Object.defineProperty(navigator, "hardwareConcurrency", {
    value: 1,
    configurable: true,
  });
  Object.defineProperty(navigator, "deviceMemory", {
    value: 1,
    configurable: true,
  });
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    if (type === "webgl" || type === "webgl2") return null;
    return origGetContext.call(this, type, ...args);
  };
};

/** Wait for the SPA to fully mount and settle. */
async function waitForMount(page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
}

/** Wait for the astronaut SVG image to appear. */
async function waitForAstronaut(page) {
  await page.waitForSelector(ASTRONAUT_SELECTOR, { timeout: 10000 });
}

/** Scroll via mouse wheel to the bottom of #root. */
async function scrollToBottom(page) {
  await page.mouse.move(640, 360);
  const maxScroll = await page.evaluate(() => {
    const r = document.getElementById("root");
    return r.scrollHeight - r.clientHeight;
  });
  const steps = Math.ceil(maxScroll / 500);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(400);
}

/** Read the CSS left/top/transform of the astronaut <img> element. */
async function getAstronautTransform(page) {
  return page.evaluate(() => {
    const img = document.querySelector('img[src="/img/homepage/astronaut.svg"]');
    if (!img) return null;
    const s = img.style;
    return { left: s.left, top: s.top, transform: s.transform };
  });
}

/** Deep-equality check for transform objects returned by getAstronautTransform. */
function transformEq(a, b) {
  if (a === null || b === null) return a === b;
  return a.left === b.left && a.top === b.top && a.transform === b.transform;
}

/** Create a fresh page with optional init script. */
async function freshPage(browser, initFn) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  if (initFn) await context.addInitScript(initFn);
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/2d?variant=actual`, { waitUntil: "load", timeout: 30000 });
  await waitForMount(page);
  await waitForAstronaut(page);
  return { page, context };
}

// ---------------------------------------------------------------------------
// Test 1: Normal scroll — transform must change from top to bottom
// ---------------------------------------------------------------------------
async function testNormalScroll(browser) {
  const { page, context } = await freshPage(browser, WEBGL_REAL_GPU_INIT);
  try {
    const transformTop = await getAstronautTransform(page);
    if (transformTop === null) {
      throw new Error("Astronaut image element not found on /2d page");
    }

    await page.locator("#root").evaluate(root => {
      root.style.overflowAnchor = "none";
      root.scrollTo({ top: (root.scrollHeight - root.clientHeight) / 2, behavior: "instant" });
    });
    await expect.poll(async () => (await getAstronautTransform(page)).top).not.toBe(transformTop.top);

    const root = page.locator("#root");
    const midScroll = await root.evaluate(element => element.scrollTop);
    await page.locator("#contact").evaluate(section => {
      section.style.minHeight = `${section.offsetHeight + 600}px`;
    });
    await expect.poll(() => page.locator(ASTRONAUT_SELECTOR).evaluate(img => {
      const root = document.getElementById("root");
      const path = img.parentElement.querySelector("path");
      const progress = root.scrollTop / (root.scrollHeight - root.clientHeight);
      if (progress >= 0.45) return null;
      const point = path.getPointAtLength(path.getTotalLength() * progress);
      const height = img.parentElement.clientHeight;
      return Math.abs(parseFloat(img.style.top) + img.offsetHeight / 2 - point.y * height / 3300);
    })).toBeLessThan(1);
    expect(await root.evaluate(element => element.scrollTop)).toBe(midScroll);

    await scrollToBottom(page);
    const transformBottom = await getAstronautTransform(page);
    const endpointAngle = await page.locator(ASTRONAUT_SELECTOR).evaluate(img => {
      const wrapper = img.parentElement;
      const path = wrapper.querySelector("path");
      const length = path.getTotalLength();
      const start = path.getPointAtLength(length - 1);
      const end = path.getPointAtLength(length);
      return Math.atan2((end.y - start.y) * wrapper.clientHeight / 3300,
        (end.x - start.x) * wrapper.clientWidth / 400) * 180 / Math.PI;
    });
    expect(Math.abs(endpointAngle)).toBeGreaterThan(1);
    expect(Number(transformBottom.transform.match(/rotate\(([-.\d]+)deg\)/)?.[1])).toBeCloseTo(endpointAngle, 1);

    if (transformEq(transformTop, transformBottom)) {
      throw new Error(
        `[Test 1 FAILED] Transform did not change after scroll.\n` +
          `  Top:    ${JSON.stringify(transformTop)}\n` +
          `  Bottom: ${JSON.stringify(transformBottom)}`
      );
    }

    console.log(`[Test 1 PASSED] Transform changed with scroll.\n  Top: ${JSON.stringify(transformTop)}\n  Bottom: ${JSON.stringify(transformBottom)}`);
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// Test 2: prefers-reduced-motion — transform must stay constant
// ---------------------------------------------------------------------------
async function testReducedMotion(browser) {
  const { page, context } = await freshPage(browser, REDUCED_MOTION_INIT);
  try {
    const transformTop = await getAstronautTransform(page);
    if (transformTop === null) {
      throw new Error("Astronaut image element not found on /2d page (reduced motion)");
    }

    await scrollToBottom(page);
    const transformBottom = await getAstronautTransform(page);

    if (!transformEq(transformTop, transformBottom)) {
      throw new Error(
        `[Test 2 FAILED] Transform changed despite prefers-reduced-motion.\n` +
          `  Top:    ${JSON.stringify(transformTop)}\n` +
          `  Bottom: ${JSON.stringify(transformBottom)}`
      );
    }

    console.log(`[Test 2 PASSED] Transform is constant with prefers-reduced-motion.\n  Value: ${JSON.stringify(transformTop)}`);
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// Test 3: Minimal-tier device — no WebGL, 1 core, 1 GB memory
//           The useDevicePerformance hook classifies this as MINIMAL,
//           so the astronaut must stay at the path midpoint regardless of scroll.
// ---------------------------------------------------------------------------
async function testMinimalTier(browser) {
  const { page, context } = await freshPage(browser, MINIMAL_TIER_INIT);
  try {
    const transformTop = await getAstronautTransform(page);
    if (transformTop === null) {
      throw new Error("Astronaut image element not found on /2d page (minimal tier)");
    }

    await scrollToBottom(page);
    const transformBottom = await getAstronautTransform(page);

    if (!transformEq(transformTop, transformBottom)) {
      throw new Error(
        `[Test 3 FAILED] Transform changed on minimal-tier device.\n` +
          `  Top:    ${JSON.stringify(transformTop)}\n` +
          `  Bottom: ${JSON.stringify(transformBottom)}`
      );
    }

    console.log(`[Test 3 PASSED] Transform is constant on minimal-tier device.\n  Value: ${JSON.stringify(transformTop)}`);
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// Main runner
// ---------------------------------------------------------------------------
(async () => {
  const browser = await chromium.launch();
  let exitCode = 0;

  const tests = [
    { name: "Normal scroll", fn: testNormalScroll },
    { name: "Reduced motion", fn: testReducedMotion },
    { name: "Minimal-tier device", fn: testMinimalTier },
  ];

  for (const test of tests) {
    try {
      await test.fn(browser);
    } catch (err) {
      console.error(`\n[ERROR] ${test.name}: ${err.message}\n`);
      exitCode = 1;
    }
  }

  await browser.close();

  if (exitCode === 0) {
    console.log("\n✓ All assertions passed.");
  } else {
    console.error("\n✗ One or more assertions failed.");
  }

  process.exit(exitCode);
})();
