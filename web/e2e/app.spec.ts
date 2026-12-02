import { expect, test, type Page } from "@playwright/test";

const SUPABASE = "http://127.0.0.1:54521";
const ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const SHOTS = "e2e/screenshots";

/** Phone OTP sign-in through the real UI. A fresh browser is a new device, so it may have to take the account over. */
async function signIn(page: Page, national: string) {
  await page.goto("/auth");
  await page.getByLabel("Утасны дугаар").fill(national);
  // GoTrue allows one code per number per minute; a rerun right after another waits the cooldown out.
  await expect(async () => {
    if (!page.url().includes("/auth/otp")) await page.getByRole("button", { name: "Код авах" }).click();
    await expect(page).toHaveURL(/\/auth\/otp/, { timeout: 3000 });
  }).toPass({ timeout: 75_000, intervals: [5000] });
  await page.getByLabel("6 оронтой код").fill("123456");
  await expect(page).toHaveURL(/\/(home|auth\/device)/, { timeout: 20_000 });
  if (page.url().includes("/auth/device")) {
    await expect(page.getByText("Өөр төхөөрөмж дээр нэвтэрсэн байна")).toBeVisible();
    await page.getByRole("button", { name: "Энэ төхөөрөмж дээр үзэх" }).click();
  }
  await expect(page).toHaveURL(/\/home/, { timeout: 20_000 });
}

/** The home section names the backend serves, in order. */
async function homeSectionNames(page: Page): Promise<string[]> {
  const res = await page.request.get(
    `${SUPABASE}/rest/v1/home_sections?select=name,home_section_titles(titles(id))&order=position.asc`,
    { headers: { apikey: ANON } },
  );
  const rows = (await res.json()) as { name: string; home_section_titles: { titles: unknown }[] }[];
  return rows.filter((r) => r.home_section_titles.some((t) => t.titles)).map((r) => r.name);
}

/** The intro plays over every cold load; wait it out before looking at the page. */
async function afterSplash(page: Page) {
  await expect(page.getByTestId("splash")).toHaveCount(0, { timeout: 15_000 });
}

async function settleImages(page: Page) {
  await afterSplash(page);
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page
    .waitForFunction(
      () =>
        [...document.images]
          .filter((i) => {
            const r = i.getBoundingClientRect();
            return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
          })
          .every((i) => i.complete),
      null,
      { timeout: 8000 },
    )
    .catch(() => undefined);
  await page.waitForTimeout(900);
}

test("member signs in, sees backend rails, opens a title and plays it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, "88000002");

  const sections = await homeSectionNames(page);
  expect(sections.length).toBeGreaterThan(1);
  // The first section feeds the hero; every other one is a rail with its backend name.
  for (const name of sections.slice(1)) {
    await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
  }
  const firstRail = page.getByRole("region", { name: sections[1]!, exact: true });
  await expect(firstRail.locator("a[href^='/title/']").first()).toBeVisible();
  await settleImages(page);
  await page.screenshot({ path: `${SHOTS}/home-1440x900.png` });

  // The hover card: a rest on a poster expands it into the floating panel with Үзэх.
  await firstRail.locator("a[href^='/title/'] .aspect-\\[3\\/4\\]").first().hover();
  const card = page.getByRole("dialog");
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: "Үзэх" })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/hover-card-1440x900.png` });
  await page.mouse.move(5, 5);
  await expect(card).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Үндсэн" })).toBeVisible();
  await settleImages(page);
  await page.screenshot({ path: `${SHOTS}/home-390x844.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();

  // Open a title from the hero, then press Үзэх on its watch page.
  const heroTitle = page.locator('section[aria-roledescription=carousel] div[aria-hidden="false"] h2 a');
  await expect(heroTitle).toBeVisible();
  await heroTitle.click();
  await expect(page).toHaveURL(/\/title\//);
  await page.getByRole("button", { name: /^(Үзэх|Үргэлжлүүлэх)$/ }).click();

  const resume = page.getByRole("dialog", { name: "Үргэлжлүүлэх үү?" });
  if (await resume.isVisible({ timeout: 4000 }).catch(() => false)) await resume.getByRole("button", { name: "Эхнээс нь" }).click();

  const video = page.getByTestId("player-video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
  const t0 = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(t0 + 1);
  const state = await video.evaluate((v: HTMLVideoElement) => ({ readyState: v.readyState, currentTime: v.currentTime }));
  console.log(`playback: readyState=${state.readyState} currentTime=${state.currentTime.toFixed(2)}s`);
  await page.mouse.move(400, 400);
  await page.screenshot({ path: `${SHOTS}/player-1440x900.png` });
});

test("paywall shows a QPay invoice with a QR and polls for payment", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, "88001234");
  await page.goto("/paywall");
  await afterSplash(page);
  await expect(page.getByRole("heading", { name: "Эрх авах" })).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/paywall-1440x900.png` });

  const checked = page.waitForRequest((r) => r.url().endsWith("/functions/v1/check-payment"), { timeout: 15_000 });
  await page.getByRole("button", { name: "Төлөх" }).click();
  await expect(page.getByRole("heading", { name: "Төлбөр" })).toBeVisible({ timeout: 20_000 });
  const qr = page.getByTestId("qpay-qr").getByRole("img", { name: "QPay QR код" });
  await expect(qr).toBeVisible();
  expect(await qr.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await checked;
  console.log("paywall: QPay QR rendered and check-payment polled");
  await page.screenshot({ path: `${SHOTS}/invoice-1440x900.png` });
});

/** Geometry measured on reelshort.com at 1456×901 (e2e/parity.spec.ts compares live); kept here as fixed numbers. */
test("layout keeps the reference geometry: nav, hero, rails, hover card on scroll, watch page, 404", async ({ page }) => {
  await page.setViewportSize({ width: 1456, height: 901 });
  await signIn(page, "88000002");
  await settleImages(page);
  const rect = (sel: string, i = 0) => page.locator(sel).nth(i).evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  const near = (actual: number, expected: number, tol = 2) => expect(Math.abs(actual - expected), `${actual} ≈ ${expected}`).toBeLessThanOrEqual(tol);

  // Top bar: 80px, 2vw outer inset, pill nav 13px/600 links, 16px icons, h-8 avatar cluster.
  near((await rect("header")).height, 80);
  near(await page.locator("header > div").first().evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft)), 1456 * 0.02, 0.5);
  expect(await page.locator("[data-pp=nav-link]").first().evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).fontWeight])).toEqual(["13px", "600"]);
  near((await rect("[data-pp=nav-icon]")).width, 32, 0);
  near((await rect("[data-pp=nav-avatar]")).height, 32, 0);

  // Hero: 54vw capped at 725px under the bar, Үзэх at left-24 (96px), content at bottom 15%.
  const hero = await rect("section[aria-roledescription=carousel]");
  near(hero.y, -8);
  near(hero.height, 725, 4);
  const play = await rect('section[aria-roledescription=carousel] div[aria-hidden="false"] button');
  near(play.x, 96, 4);
  near(play.height, 44);
  // Dot indicators positioned at bottom-12 (48px) right-24 inside the hero.
  const dots = await rect("section[aria-roledescription=carousel] [role=tablist]");
  expect(dots.right).toBeLessThan(hero.right);

  // Rails: posters (89.25vw / 5) - 1.25vw wide with 1.25vw gaps, starting 6vw in; 24px title, 24px to the posters.
  // Skip the Top10Rail (index 0) — use the first standard PosterRail (index 1).
  const stdRail = page.locator("[data-pp=rail]").nth(1);
  const p0Rect = await stdRail.locator("[data-pp=poster]").first().evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  const p1Rect = await stdRail.locator("[data-pp=poster]").nth(1).evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  near(p0Rect.x, 1456 * 0.06);
  near(p0Rect.width, (1456 * 0.8925) / 5 - 1456 * 0.0125);
  near(p1Rect.x - p0Rect.right, 1456 * 0.0125);
  near(p0Rect.y - (await stdRail.locator("[data-pp=rail-title]").evaluate((e) => e.getBoundingClientRect().bottom)), 24);

  // The page arrow is a 56px ring centred 70px from the edge, shown on rail hover only when the rail can page.
  await page.mouse.move(p0Rect.x + 600, p0Rect.y + 100);
  const rail = stdRail;
  const arrow = rail.locator("[data-pp=rail-arrow-next]");
  const overflows = await arrow.evaluate((e) => { const sc = e.parentElement!.firstElementChild as HTMLElement; return sc.scrollWidth > sc.clientWidth + 4; });
  await expect.poll(() => arrow.evaluate((e) => getComputedStyle(e).opacity)).toBe(overflows ? "1" : "0");
  const a = await arrow.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  near(a.width, 56, 0);
  near(1456 - (a.x + a.width / 2), 70);

  // Hover card: grows out of the second poster to poster + 32px wide, 16px left of it.
  await stdRail.locator("[data-pp=poster]").nth(1).scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const p1Fresh = await stdRail.locator("[data-pp=poster]").nth(1).evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  await page.mouse.move(p1Fresh.x + p1Fresh.width / 2, p1Fresh.y + 120);
  const backdrop = page.locator("[data-pp=hc-backdrop]");
  await expect.poll(() => backdrop.evaluate((e) => getComputedStyle(e).opacity), { timeout: 2000 }).toBe("1");
  await page.waitForTimeout(350);
  const c0 = await backdrop.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  near(c0.width, p1Fresh.width + 32);
  near(c0.x - p1Fresh.x, -16);
  near((await rect("[data-pp=hc-art]")).width, p1Fresh.width + 16);

  // Wheel-scrolling with the card open carries it with the page, still open, exactly like its poster.
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0);
  await page.waitForTimeout(150);
  const dy = (await page.evaluate(() => scrollY)) - y0;
  const c1 = await backdrop.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
  near(c1.y - c0.y, -dy, 1);
  expect(await backdrop.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  // Once the pointer is off it, it closes.
  await page.mouse.move(5, 300);
  await expect(page.getByRole("dialog")).toBeHidden();

  // Watch page: the 9:16 player fills the height under the bar, centred left of a 480px panel; 64px back ring at (30, 110).
  const href = await page.locator('section[aria-roledescription=carousel] div[aria-hidden="false"] h2 a').getAttribute("href");
  await page.goto(href!);
  await afterSplash(page);
  const player = await rect("[data-pp=watch-player]");
  near(player.y, 80);
  near(player.height, 901 - 80);
  near(player.width, ((901 - 80) * 9) / 16);
  near(player.x, (1456 - 480 - player.width) / 2);
  const panel = await rect("[data-pp=watch-panel]");
  near(panel.x, 1456 - 480);
  near(panel.width, 480);
  const backBtn = await rect("[data-pp=watch-back]");
  expect([Math.round(backBtn.x), Math.round(backBtn.y), Math.round(backBtn.width)]).toEqual([30, 110, 64]);
  near((await rect("[data-pp=tile]")).height, 46);

  // 404: 200px illustration 46px under the bar, an 828×56 search pill, then genres and suggestions.
  await page.goto("/no-such-page-anywhere");
  const image = await rect("[data-pp=nf-image]");
  near(image.y, 126);
  near(image.width, 200);
  const search = await rect("[data-pp=nf-search]");
  near(search.width, 828);
  near(search.height, 56);
  await expect(page.getByRole("heading", { name: "Танд таалагдаж магадгүй" })).toBeVisible();
});

test("a visitor browses without an account, and signs in from the player to watch", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/home");
  await afterSplash(page);
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator("[data-pp=poster]").first()).toBeVisible();
  // Account pages still ask first.
  await page.goto("/me");
  await expect(page).toHaveURL(/\/auth$/);
  await page.getByRole("button", { name: "Хаах" }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.locator('section[aria-roledescription=carousel] div[aria-hidden="false"] button').click();
  const dialog = page.getByRole("dialog", { name: "Нэвтрэх" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Үзэхийн тулд нэвтэрнэ үү" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/signin-dialog-1440x900.png` });

  await dialog.getByLabel("Утасны дугаар").fill("88001234");
  const code = dialog.getByLabel("6 оронтой код");
  await expect(async () => {
    if (!(await code.count())) await dialog.getByRole("button", { name: "Код авах" }).click();
    await expect(code).toHaveCount(1, { timeout: 3000 });
  }).toPass({ timeout: 75_000, intervals: [5000] });
  await code.fill("123456");
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  if (page.url().includes("/auth/device")) await page.getByRole("button", { name: "Энэ төхөөрөмж дээр үзэх" }).click();
  await expect(page).toHaveURL(/\/title\//, { timeout: 20_000 });

  const resume = page.getByRole("dialog", { name: "Үргэлжлүүлэх үү?" });
  if (await resume.isVisible({ timeout: 3000 }).catch(() => false)) await resume.getByRole("button", { name: "Эхнээс нь" }).click();
  const video = page.getByTestId("player-video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
  console.log("visitor: signed in from the player and the episode started");
});
