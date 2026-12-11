import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const apiRoot = dirname(fileURLToPath(import.meta.url));

function parseWranglerJsonc(text: string): {
  durable_objects?: { bindings?: { name: string }[] };
} {
  const withoutBlockComments = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const withoutLineComments = withoutBlockComments.replace(
    /^\s*\/\/.*$/gm,
    "",
  );
  return JSON.parse(withoutLineComments) as {
    durable_objects?: { bindings?: { name: string }[] };
  };
}

describe("worker-configuration.d.ts bindings sync", () => {
  it("declares every Durable Object binding from wrangler.jsonc", () => {
    const wranglerPath = join(apiRoot, "wrangler.jsonc");
    const typesPath = join(apiRoot, "worker-configuration.d.ts");

    const wrangler = parseWranglerJsonc(readFileSync(wranglerPath, "utf8"));
    const bindingNames =
      wrangler.durable_objects?.bindings?.map((b) => b.name) ?? [];

    expect(bindingNames.length).toBeGreaterThan(0);

    const typesSource = readFileSync(typesPath, "utf8");
    const envBindingSection = typesSource.split("// Begin runtime types")[0];

    for (const name of bindingNames) {
      expect(envBindingSection).toMatch(new RegExp(`\\b${name}\\s*:`));
    }
  });
});