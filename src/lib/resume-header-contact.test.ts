import fs from "node:fs";
import path from "node:path";
import { Window } from "happy-dom";
import { resumeContact } from "src/lib/profile";
import { describe, expect, it } from "vitest";

const distRoot = path.join(process.cwd(), "dist");
const distExists = fs.existsSync(distRoot);

function readResumePage(): string {
  const filePath = path.join(distRoot, "resume", "index.html");
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing build output at ${filePath}`);
  }
  return fs.readFileSync(filePath, "utf8");
}

function parseResumeDoc(html: string) {
  const window = new Window();
  const doc = window.document;
  doc.documentElement.innerHTML = html;
  return doc;
}

describe("resume header contact blocks (build output)", () => {
  it.skipIf(!distExists)(
    "compact row is md:hidden; labeled list is hidden below md",
    () => {
      const doc = parseResumeDoc(readResumePage());
      const labeledItems = doc.querySelectorAll(".resume-contact-label");
      expect(labeledItems.length).toBe(resumeContact.length);

      const labeledList = labeledItems[0]?.closest("ul");
      expect(labeledList).not.toBeNull();
      expect(labeledList?.className).toMatch(/\bhidden\b/);
      expect(labeledList?.className).toMatch(/\bmd:block\b/);

      const headerBanner = doc.querySelector(".border-b.border-base-content\\/10");
      expect(headerBanner).not.toBeNull();

      const mobileContactRow = headerBanner?.querySelector(".md\\:hidden");
      expect(mobileContactRow).not.toBeNull();
      expect(mobileContactRow?.className).toMatch(/\bmd:hidden\b/);

      const linksInMobileRow = mobileContactRow?.querySelectorAll("a[href]").length ?? 0;
      const linksWithHrefInContact = resumeContact.filter((c) => c.href).length;
      expect(linksInMobileRow).toBe(linksWithHrefInContact);
    },
  );

  it.skipIf(!distExists)("mobile contact row exposes every resumeContact entry", () => {
    const doc = parseResumeDoc(readResumePage());
    const headerBanner = doc.querySelector(".border-b.border-base-content\\/10");
    expect(headerBanner).not.toBeNull();

    const mobileContactRow = headerBanner?.querySelector(".md\\:hidden");
    expect(mobileContactRow).not.toBeNull();

    for (const item of resumeContact) {
      const text = mobileContactRow?.textContent ?? "";
      expect(text).toContain(item.value);
    }
  });
});