import { type Locator, expect, test } from "@playwright/test";

type FocusMetrics = {
  outlineWidth: string;
  outlineStyle: string;
  boxShadow: string;
  twRingShadow: string;
};

async function focusKeyboardVisible(locator: Locator): Promise<void> {
  await locator.evaluate((node) => {
    if (node instanceof HTMLElement) {
      node.focus(
        { focusVisible: true } as FocusOptions & { focusVisible?: boolean },
      );
    }
  });
}

async function blurElement(locator: Locator): Promise<void> {
  await locator.evaluate((node) => {
    if (node instanceof HTMLElement) {
      node.blur();
    }
  });
}

async function readFocusMetrics(locator: Locator): Promise<FocusMetrics> {
  return locator.evaluate((node) => {
    const cs = getComputedStyle(node);
    return {
      outlineWidth: cs.outlineWidth,
      outlineStyle: cs.outlineStyle,
      boxShadow: cs.boxShadow,
      twRingShadow: cs.getPropertyValue("--tw-ring-shadow").trim(),
    };
  });
}

function metricsKey(m: FocusMetrics): string {
  return `${m.outlineWidth}|${m.outlineStyle}|${m.boxShadow}|${m.twRingShadow}`;
}

function hasVisibleOutline(m: FocusMetrics): boolean {
  const width = Number.parseFloat(m.outlineWidth);
  return m.outlineStyle !== "none" && Number.isFinite(width) && width >= 1;
}

function hasVisibleRing(m: FocusMetrics): boolean {
  if (!m.twRingShadow || /^0 0 #0000/.test(m.twRingShadow)) {
    return false;
  }
  if (/0 0 0 calc\(0px \+ 0px\)/.test(m.twRingShadow)) {
    return false;
  }
  return (
    /calc\([^)]*[1-9]/.test(m.twRingShadow) || /0 0 0 [1-9]/.test(m.twRingShadow)
  );
}

async function expectCardFocusRing(card: Locator, link: Locator, label: string) {
  await blurElement(link);
  const unfocused = await readFocusMetrics(card);
  await focusKeyboardVisible(link);
  const focused = await readFocusMetrics(card);
  expect(metricsKey(focused), `${label} should show a focus style on card`).not.toBe(
    metricsKey(unfocused),
  );
  const indicators =
    (hasVisibleOutline(focused) ? 1 : 0) + (hasVisibleRing(focused) ? 1 : 0);
  expect(indicators, `${label} should have exactly one indicator on card`).toBe(1);
}

async function clickCardAt(
  page: import("@playwright/test").Page,
  card: Locator,
  position: { xFactor: number; yFactor: number },
) {
  const box = await card.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(
    box!.x + box!.width * position.xFactor,
    box!.y + box!.height * position.yFactor,
  );
}

async function expectCardNavigatesLikeTitle(
  page: import("@playwright/test").Page,
  card: Locator,
) {
  const link = card.locator("a.article-card-link");
  const href = await link.getAttribute("href");
  expect(href).toBeTruthy();

  const excerpt = card.locator(".line-clamp-3");
  await excerpt.scrollIntoViewIfNeeded();
  await expect(excerpt).toBeVisible();
  const excerptBox = await excerpt.boundingBox();
  expect(excerptBox).toBeTruthy();
  await page.mouse.click(
    excerptBox!.x + excerptBox!.width / 2,
    excerptBox!.y + excerptBox!.height / 2,
  );
  await page.waitForURL(`**${href}`);
  expect(page.url()).toContain(href ?? "");
}

const articleListPaths = ["/", "/articles/"] as const;

for (const path of articleListPaths) {
  test.describe(`article cards on ${path}`, () => {
    test("padding opens the same post URL as the title", async ({ page }) => {
      await page.goto(path);
      const card = page.locator(".article-card").first();
      await expect(card).toBeVisible();

      const link = card.locator("a.article-card-link");
      const href = await link.getAttribute("href");
      expect(href).toBeTruthy();

      await card.scrollIntoViewIfNeeded();
      await clickCardAt(page, card, { xFactor: 0.08, yFactor: 0.15 });
      await page.waitForURL(`**${href}`);
      expect(page.url()).toContain(href ?? "");
    });

    test("excerpt opens the same post URL as the title", async ({ page }) => {
      await page.goto(path);
      const card = page.locator(".article-card").first();
      await expectCardNavigatesLikeTitle(page, card);
    });

    test("hero image opens the post when the card has one", async ({ page }) => {
      await page.goto(path);
      const cardWithImage = page.locator(".article-card:has(figure img)");
      test.skip(
        (await cardWithImage.count()) === 0,
        "No published posts with frontmatter image in this build",
      );

      const card = cardWithImage.first();
      await card.scrollIntoViewIfNeeded();
      const link = card.locator("a.article-card-link");
      const href = await link.getAttribute("href");
      expect(href).toBeTruthy();

      await clickCardAt(page, card, { xFactor: 0.2, yFactor: 0.4 });
      await page.waitForURL(`**${href}`);
      expect(page.url()).toContain(href ?? "");
    });
  });
}

test("each card exposes one tab stop; Enter opens the post", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".article-card");
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < Math.min(count, 3); i++) {
    const card = cards.nth(i);
    const links = card.locator("a[href]");
    await expect(links).toHaveCount(1);
    const link = links.first();
    await expect(link).toHaveAttribute("href", /\/articles\//);
  }

  const card = cards.first();
  const link = card.locator("a.article-card-link");
  const href = await link.getAttribute("href");
  await focusKeyboardVisible(link);
  await expectCardFocusRing(card, link, "home article card");
  const focused = await readFocusMetrics(card);
  expect(hasVisibleRing(focused)).toBe(true);
  expect(hasVisibleOutline(focused)).toBe(false);

  await page.keyboard.press("Enter");
  await page.waitForURL(`**${href}`);
  expect(page.url()).toContain(href ?? "");
});