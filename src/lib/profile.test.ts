import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  metaDescriptionMaxLength,
  profileAbout,
  profileAboutMetaDescription,
  profileHeroSkills,
  profileHomeMetaDescription,
  profileIntro,
  profileTagline,
  profileMetaKeywords,
  profileNotFoundMetaDescription,
  profileSiteSummary,
  trimToMetaDescription,
} from "./profile";

const distRoot = path.join(process.cwd(), "dist");
const distExists = fs.existsSync(distRoot);

describe("profile copy consistency", () => {
  it("resume about starts with shared hero intro", () => {
    expect(profileAbout.startsWith(profileIntro)).toBe(true);
  });

  it("resume about extends hero intro without duplicating it", () => {
    expect(profileAbout.length).toBeGreaterThan(profileIntro.length);
  });
});

describe("trimToMetaDescription", () => {
  it("returns short text unchanged", () => {
    expect(trimToMetaDescription("Hello world")).toBe("Hello world");
  });

  it("truncates at a word boundary without exceeding max length", () => {
    const long =
      "word ".repeat(50).trim() +
      " extra tokens that should not appear in the snippet";
    expect(trimToMetaDescription(long).length).toBeLessThanOrEqual(
      metaDescriptionMaxLength,
    );
    expect(trimToMetaDescription(long).endsWith(" ")).toBe(false);
  });

  it("home meta description uses hero intro and stays within limit", () => {
    const description = profileHomeMetaDescription();
    expect(description).not.toBe("My blog");
    expect(description.startsWith(profileIntro.slice(0, 20))).toBe(true);
    expect(description.length).toBeLessThanOrEqual(metaDescriptionMaxLength);
  });

  it("not-found meta description is profile-based and stays within limit", () => {
    const description = profileNotFoundMetaDescription();
    expect(description).not.toBe("My blog");
    expect(description.startsWith("Page not found.")).toBe(true);
    expect(description.length).toBeLessThanOrEqual(metaDescriptionMaxLength);
  });
});

describe("profileSiteSummary", () => {
  it("uses shared about copy instead of legacy placeholders", () => {
    const summary = profileSiteSummary();
    expect(summary).toBe(profileAbout);
    expect(summary).not.toBe("My personal blog");
    expect(summary).not.toBe("My blog");
  });
});

describe("profileMetaKeywords", () => {
  it("includes every profileHeroSkills entry", () => {
    const keywords = profileMetaKeywords();
    for (const skill of profileHeroSkills) {
      expect(keywords).toContain(skill);
    }
  });

  it.skipIf(!distExists)(
    "built home HTML keywords meta includes every profileHeroSkills value",
    () => {
      const html = fs.readFileSync(path.join(distRoot, "index.html"), "utf8");
      const match = html.match(
        /<meta name="keywords" content="([^"]*)"/,
      );
      expect(match).not.toBeNull();
      const content = match?.[1] ?? "";
      for (const skill of profileHeroSkills) {
        expect(content).toContain(skill);
      }
      expect(content).not.toContain("LangChain");
    },
  );
});

describe("profileAboutMetaDescription", () => {
  it("uses shared about copy and stays within limit", () => {
    const description = profileAboutMetaDescription();
    const homeDescription = profileHomeMetaDescription();
    expect(description).not.toBe("My blog");
    expect(description).not.toBe(homeDescription);
    expect(description.startsWith(profileTagline.slice(0, 12))).toBe(true);
    expect(description.length).toBeLessThanOrEqual(metaDescriptionMaxLength);
  });

  it.skipIf(!distExists)(
    "built about HTML meta descriptions match profileAboutMetaDescription",
    () => {
      const expected = profileAboutMetaDescription();
      const homeExpected = profileHomeMetaDescription();
      const homeHtml = fs.readFileSync(
        path.join(distRoot, "index.html"),
        "utf8",
      );
      const html = fs.readFileSync(
        path.join(distRoot, "about", "index.html"),
        "utf8",
      );
      for (const skill of profileHeroSkills) {
        expect(html).toContain(skill);
      }

      const homeDescMatch = homeHtml.match(
        /<meta name="description" content="([^"]*)"/,
      );
      expect(homeDescMatch?.[1]).toBe(homeExpected);
      expect(expected).not.toBe(homeExpected);

      const descriptionMatch = html.match(
        /<meta name="description" content="([^"]*)"/,
      );
      const ogMatch = html.match(
        /<meta property="og:description" content="([^"]*)"/,
      );
      const twitterMatch = html.match(
        /<meta name="twitter:description" content="([^"]*)"/,
      );
      expect(descriptionMatch?.[1]).toBe(expected);
      expect(ogMatch?.[1]).toBe(expected);
      expect(twitterMatch?.[1]).toBe(expected);
      expect(descriptionMatch?.[1]).not.toBe(homeDescMatch?.[1]);
    },
  );
});
