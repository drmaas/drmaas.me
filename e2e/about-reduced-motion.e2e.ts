import { type Locator, expect, test } from "@playwright/test";

type ScaleMetrics = {
  scale: string;
  transform: string;
};

async function readScaleMetrics(locator: Locator): Promise<ScaleMetrics> {
  return locator.evaluate((node) => {
    const cs = getComputedStyle(node);
    return {
      scale: cs.scale,
      transform: cs.transform,
    };
  });
}

function scaleIsNeutral(scale: string): boolean {
  return scale === "none" || scale === "1";
}

function transformIsNeutral(transform: string): boolean {
  return (
    transform === "none" ||
    transform === "matrix(1, 0, 0, 1, 0, 0)" ||
    transform === "matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)"
  );
}

test.describe("about page social links", () => {
  const socialLink = (page: import("@playwright/test").Page) =>
    page.locator('section.max-w-2xl a[target="_blank"]').first();

  test("hover scale is neutral when prefers-reduced-motion is reduce", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about/");
    const link = socialLink(page);
    await link.hover();
    const hovered = await readScaleMetrics(link);
    expect(scaleIsNeutral(hovered.scale)).toBe(true);
    expect(transformIsNeutral(hovered.transform)).toBe(true);
  });

  test("hover scale is 1.25 with normal motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/about/");
    const link = socialLink(page);
    await link.hover();
    await expect
      .poll(async () => (await readScaleMetrics(link)).scale, {
        timeout: 2_000,
      })
      .toBe("1.25");
  });
});
