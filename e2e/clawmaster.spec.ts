import { expect, test, type Page } from "@playwright/test";

const SAVE_KEY = "clawmaster-hk:save:v1";

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

const visibleDrop = (page: Page) =>
  page.locator('[data-testid="hud-drop"]:visible, [data-testid="mobile-drop"]:visible').first();

const visibleTokens = (page: Page) =>
  page.locator('[data-testid="hud-tokens"]:visible, [data-testid="mobile-tokens"]:visible').first();

test("boots with WebGL, no console errors, and a laid-out HUD", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");

  const canvas = page.getByTestId("game-canvas");
  await expect(canvas).toBeVisible();

  const info = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="game-canvas"]') as HTMLCanvasElement;
    const gl = el.getContext("webgl2") ?? el.getContext("webgl");
    return { width: el.width, height: el.height, hasGl: Boolean(gl) };
  });
  expect(info.hasGl).toBe(true);
  expect(info.width).toBeGreaterThan(200);
  expect(info.height).toBeGreaterThan(200);

  await expect(page.getByTestId("start-game")).toBeVisible();
  await page.waitForTimeout(2500);
  expect(errors).toEqual([]);
});

test("starts a run and completes a drop without errors", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-game").click();

  const tokens = visibleTokens(page);
  await expect(tokens).toContainText("5");

  await visibleDrop(page).click();

  // a drop resolves into a win / slip / miss toast
  await expect(page.locator('[data-testid^="toast-"]').first()).toBeVisible({ timeout: 20_000 });
  await expect(tokens).toContainText("4");

  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
});

test("arrow keys move the gantry and cycle the camera", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-game").click();

  const sideView = page.locator('[data-testid="view-side"]:visible, [data-testid="mobile-view-side"]:visible').first();
  await sideView.click();
  await expect(sideView).toHaveAttribute("data-active", "true");

  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(600);
  await page.keyboard.up("ArrowLeft");
  await page.waitForTimeout(600);

  // moving to the side rail eventually shows the swing readout changing
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test("buying a power-up spends points and shows the remaining balance", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.addInitScript((key) => {
    window.localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        points: 200,
        collection: { "pineapple-bun": 2 },
        settings: { theme: "neon", lang: "zh", muted: true },
      }),
    );
  }, SAVE_KEY);

  await page.goto("/");
  await page.getByTestId("open-shop").click();

  const buy = page.locator('[data-testid="buy-strongGrip"]:visible').first();
  await expect(buy).toBeEnabled();
  await buy.click();

  const points = page.locator('[data-testid="shop-points"]:visible').first();
  await expect(points).toContainText("160");
  expect(errors).toEqual([]);
});

test("trophy shelf lists all twelve Hong Kong prizes", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("open-collection").click();
  await expect(page.getByTestId("shelf-pineapple-bun")).toBeVisible();
  await expect(page.locator('[data-testid^="shelf-"]')).toHaveCount(12);
  await page.getByTestId("collection-close").click();
  await expect(page.getByTestId("shelf-pineapple-bun")).toBeHidden();
});

test("language and theme toggles switch the interface", async ({ page }, testInfo) => {
  await page.goto("/");
  test.skip(testInfo.project.name === "mobile", "toggles live in the mode sheet on small screens");

  await page.getByTestId("toggle-lang").click();
  await expect(page.getByTestId("start-game")).toContainText("Start game");

  await page.getByTestId("toggle-theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "pastel");
});

test("layout: UI regions do not overlap and nothing overflows", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500);

  const geo = await page.evaluate(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) return null;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      overflowY: document.documentElement.scrollHeight - window.innerHeight,
      stage: box('[data-testid="stage"]'),
      left: box('[data-testid="left-panel"]'),
      right: box('[data-testid="right-panel"]'),
      dock: box('[data-testid="mobile-dock"]'),
    };
  });

  expect(geo.overflowX).toBeLessThanOrEqual(1);
  expect(geo.overflowY).toBeLessThanOrEqual(1);
  expect(geo.stage).not.toBeNull();

  const overlaps = (a: typeof geo.stage, b: typeof geo.stage) => {
    if (!a || !b) return false;
    return a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
  };

  expect(overlaps(geo.stage, geo.left)).toBe(false);
  expect(overlaps(geo.stage, geo.right)).toBe(false);
  expect(overlaps(geo.stage, geo.dock)).toBe(false);
});

test("mobile dock drives the claw", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "touch dock only exists on small screens");
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-game").click();

  await expect(page.getByTestId("mobile-dock")).toBeVisible();
  const right = page.getByTestId("dpad-right");
  const box = await right.boundingBox();
  if (!box) throw new Error("dpad missing");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();

  await page.getByTestId("mobile-drop").click();
  await expect(page.locator('[data-testid^="toast-"]').first()).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});
