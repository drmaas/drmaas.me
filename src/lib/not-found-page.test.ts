import fs from "node:fs";
import path from "node:path";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { profileNotFoundMetaDescription } from "./profile";

const distRoot = path.join(process.cwd(), "dist");
const distExists = fs.existsSync(distRoot);

function metaDescriptionFromHtml(html: string): string | null {
  const window = new Window();
  const doc = window.document;
  doc.documentElement.innerHTML = html;
  return doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? null;
}

describe("404 page (build output)", () => {
  it.skipIf(!distExists)(
    "uses profile-based meta description, not the BaseLayout default",
    () => {
      const html = fs.readFileSync(path.join(distRoot, "404.html"), "utf8");
      const description = metaDescriptionFromHtml(html);
      expect(description).toBe(profileNotFoundMetaDescription());
      expect(description).not.toBe("My blog");
    },
  );

  it.skipIf(!distExists)("includes recovery navigation links", () => {
    const html = fs.readFileSync(path.join(distRoot, "404.html"), "utf8");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/explore/"');
    expect(html).toContain('href="/resume/"');
    expect(html).toContain('href="/articles/"');
  });

  it.skipIf(!distExists)("sets robots noindex", () => {
    const html = fs.readFileSync(path.join(distRoot, "404.html"), "utf8");
    expect(html).toMatch(/<meta name="robots" content="noindex"/);
  });
});