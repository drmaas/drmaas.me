import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function parseWranglerJsonc(text: string): {
  assets?: { not_found_handling?: string };
} {
  const withoutBlockComments = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const withoutLineComments = withoutBlockComments.replace(
    /^\s*\/\/.*$/gm,
    "",
  );
  return JSON.parse(withoutLineComments) as {
    assets?: { not_found_handling?: string };
  };
}

describe("wrangler.jsonc site assets", () => {
  it("serves dist/404.html for unknown paths", () => {
    const wranglerPath = join(process.cwd(), "wrangler.jsonc");
    const wrangler = parseWranglerJsonc(readFileSync(wranglerPath, "utf8"));
    expect(wrangler.assets?.not_found_handling).toBe("404-page");
  });
});