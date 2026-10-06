/**
 * qa-2d-library-bg.js
 *
 * Playwright QA script for the 2D homepage URL-driven variant switch.
 * Verifies:
 * 1. ?variant=actual  → renders the ScrollPathAstronaut (SVG scroll-path + astronaut img)
 *                        and does NOT render the library background img.
 * 2. ?variant=library → renders the LibraryBackground (library-bg.jpg img)
 *                        and does NOT render the scroll-path SVG.
 *
 * Run against the preview server:
 *   node scripts/qa-2d-library-bg.js
 */

import { chromium } from "@playwright/test";

const BASE_URL = process.env.PREVIEW_URL || "http://localhost:5173";

const SCROLL_PATH_D =
  "M 200,250" +
  " C 80,550 320,750 200,950" +
  " S 80,1350 200,1700" +
  " S 320,2050 200,2450" +
  " S 80,2800 200,3050";

/** Wait for the SPA to fully mount and settle. */
async function waitForMount(page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
}

/** Create a fresh page, navigate to the given URL, and wait for mount. */
async function freshPage(browser, url) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await waitForMount(page);
  return { page, context };
}

// ---------------------------------------------------------------------------
// Test 1: ?variant=actual → ScrollPathAstronaut, no library-bg.jpg
// ---------------------------------------------------------------------------
async function testVariantActual(browser) {
  const { page, context } = await freshPage(browser, `${BASE_URL}/2d?variant=actual`);

  try {
    // Assert scroll-path SVG path exists (unique to ScrollPathAstronaut)
    const scrollPathExists = await page.locator(`svg path[d="${SCROLL_PATH_D}"]`).count();
    if (scrollPathExists === 0) {
      throw new Error(
        `[Test 1 FAILED] ScrollPathAstronaut SVG path not found on /2d?variant=actual`
      );
    }

    // Assert library-bg.jpg is NOT present
    const libraryBgCount = await page.locator('img[src="/img/homepage/library-bg.jpg"]').count();
    if (libraryBgCount > 0) {
      throw new Error(
        `[Test 1 FAILED] img[src="/img/homepage/library-bg.jpg"] should NOT exist on /2d?variant=actual`
      );
    }

    console.log(
      `[Test 1 PASSED] /2d?variant=actual → ScrollPathAstronaut present, library-bg.jpg absent`
    );
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// Test 2: ?variant=library → LibraryBackground (library-bg.jpg), no scroll-path
// ---------------------------------------------------------------------------
async function testVariantLibrary(browser) {
  const { page, context } = await freshPage(browser, `${BASE_URL}/2d?variant=library`);

  try {
    // Assert library-bg.jpg exists (unique to LibraryBackground)
    const libraryBgCount = await page.locator('img[src="/img/homepage/library-bg.jpg"]').count();
    if (libraryBgCount === 0) {
      throw new Error(
        `[Test 2 FAILED] img[src="/img/homepage/library-bg.jpg"] not found on /2d?variant=library`
      );
    }

    // Assert scroll-path SVG path is NOT present
    const scrollPathExists = await page.locator(`svg path[d="${SCROLL_PATH_D}"]`).count();
    if (scrollPathExists > 0) {
      throw new Error(
        `[Test 2 FAILED] ScrollPathAstronaut SVG path should NOT exist on /2d?variant=library`
      );
    }

    console.log(
      `[Test 2 PASSED] /2d?variant=library → library-bg.jpg present, ScrollPathAstronaut absent`
    );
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
    { name: "?variant=actual  → ScrollPathAstronaut", fn: testVariantActual },
    { name: "?variant=library → LibraryBackground", fn: testVariantLibrary },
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
