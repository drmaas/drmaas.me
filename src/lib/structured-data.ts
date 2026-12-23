import config from "src/config";
import {
  profileHeroSkills,
  profileSiteSummary,
  profileTagline,
} from "src/lib/profile";

const SCHEMA_CONTEXT = "https://schema.org";

export type StructuredDataGraph = {
  "@context": typeof SCHEMA_CONTEXT;
  "@graph": [PersonNode, WebSiteNode];
};

type PersonNode = {
  "@type": "Person";
  "@id": string;
  name: string;
  description: string;
  url: string;
  knowsAbout: string[];
  sameAs: string[];
};

type WebSiteNode = {
  "@type": "WebSite";
  "@id": string;
  name: string;
  url: string;
  description: string;
  publisher: { "@id": string };
  author: { "@id": string };
};

function normalizeSiteOrigin(siteOrigin: string): string {
  const url = new URL(siteOrigin);
  url.hash = "";
  url.search = "";
  const pathname = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  return `${url.origin}${pathname}`;
}

function personId(siteOrigin: string): string {
  return `${normalizeSiteOrigin(siteOrigin)}#person`;
}

function webSiteId(siteOrigin: string): string {
  return `${normalizeSiteOrigin(siteOrigin)}#website`;
}

/** Build schema.org `@graph` with linked Person and WebSite nodes. */
export function buildStructuredData(siteOrigin: string): StructuredDataGraph {
  const { metaData, social } = config;
  const siteUrl = normalizeSiteOrigin(siteOrigin);
  const personRef = personId(siteOrigin);

  const person: PersonNode = {
    "@type": "Person",
    "@id": personRef,
    name: metaData.fullName,
    description: profileTagline,
    url: siteUrl,
    knowsAbout: [...profileHeroSkills],
    sameAs: social.map((entry) => entry.link),
  };

  const webSite: WebSiteNode = {
    "@type": "WebSite",
    "@id": webSiteId(siteOrigin),
    name: metaData.fullName,
    url: siteUrl,
    description: profileSiteSummary(),
    publisher: { "@id": personRef },
    author: { "@id": personRef },
  };

  return {
    "@context": SCHEMA_CONTEXT,
    "@graph": [person, webSite],
  };
}

/** Serialize JSON-LD for safe embedding in a `<script>` tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function structuredDataScriptHtml(siteOrigin: string): string {
  return serializeJsonLd(buildStructuredData(siteOrigin));
}