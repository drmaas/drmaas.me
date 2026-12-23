import { describe, expect, it } from "vitest";
import config from "src/config";
import { profileHeroSkills, profileSiteSummary } from "src/lib/profile";
import {
  buildStructuredData,
  serializeJsonLd,
  structuredDataScriptHtml,
} from "./structured-data";

const siteOrigin = "https://drmaas.me";

function personFromGraph(site: string) {
  const graph = buildStructuredData(site);
  const person = graph["@graph"].find((node) => node["@type"] === "Person");
  if (person?.["@type"] !== "Person") {
    throw new Error("expected Person node");
  }
  return person;
}

describe("buildStructuredData", () => {
  it("sets sameAs to config social URLs", () => {
    const expected = config.social.map((entry) => entry.link);
    expect(personFromGraph(siteOrigin).sameAs).toEqual(expected);
  });

  it("includes every profileHeroSkills entry in knowsAbout", () => {
    const knowsAbout = personFromGraph(siteOrigin).knowsAbout;
    for (const skill of profileHeroSkills) {
      expect(knowsAbout).toContain(skill);
    }
    expect(knowsAbout).toHaveLength(profileHeroSkills.length);
  });

  it("sets WebSite description from profileSiteSummary", () => {
    const graph = buildStructuredData(siteOrigin);
    const webSite = graph["@graph"].find((node) => node["@type"] === "WebSite");
    expect(webSite).toMatchObject({
      description: profileSiteSummary(),
    });
    expect(webSite?.description).not.toBe("My personal blog");
    expect(webSite?.description).not.toBe("My blog");
  });

  it("links WebSite publisher and author to Person @id", () => {
    const graph = buildStructuredData(siteOrigin);
    const person = personFromGraph(siteOrigin);
    const webSite = graph["@graph"].find((node) => node["@type"] === "WebSite");
    expect(webSite).toMatchObject({
      publisher: { "@id": person["@id"] },
      author: { "@id": person["@id"] },
    });
  });
});

describe("serializeJsonLd", () => {
  it("escapes script-breaking sequences including </script>", () => {
    const payload = { note: "</script><script>alert(1)</script>" };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
  });

  it("round-trips to the same object after parse", () => {
    const data = buildStructuredData(siteOrigin);
    const serialized = serializeJsonLd(data);
    expect(JSON.parse(serialized)).toEqual(data);
  });

  it("matches structuredDataScriptHtml output", () => {
    const data = buildStructuredData(siteOrigin);
    expect(structuredDataScriptHtml(siteOrigin)).toBe(serializeJsonLd(data));
  });
});