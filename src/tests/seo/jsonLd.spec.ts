import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { ANA_DOCES_CATALOG } from "../../data/productCatalog";

const SITE = "https://anadoces-menu.netlify.app/";
const htmlPath = resolve(__dirname, "../../../index.html");
const html = readFileSync(htmlPath, "utf8");
type JsonNode = Record<string, unknown>;

function ldJson(): JsonNode {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const scripts = Array.from(
    doc.querySelectorAll('script[type="application/ld+json"]')
  );
  expect(scripts).toHaveLength(1);
  return JSON.parse(scripts[0].textContent ?? "") as JsonNode;
}

const meta = (name: string): string | undefined => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (
    doc.querySelector(`meta[property="${name}"]`)?.getAttribute("content") ??
    doc.querySelector(`meta[name="${name}"]`)?.getAttribute("content") ??
    undefined
  );
};

describe("SEO structured data", () => {
  const data = ldJson();
  const graph = data["@graph"] as JsonNode[];
  const ofType = (type: string) => graph.filter(node => node["@type"] === type);

  test("has one valid schema.org graph with the expected node types", () => {
    expect(data["@context"]).toBe("https://schema.org");
    expect(Array.isArray(graph)).toBe(true);
    for (const type of [
      "Organization",
      "Bakery",
      "WebSite",
      "WebPage",
      "ImageObject",
      "Menu",
    ])
      expect(ofType(type)).toHaveLength(1);
  });

  test("describes the bakery with its real contact and address data", () => {
    const bakery = ofType("Bakery")[0];
    expect(bakery.name).toBe("Ana Doces");
    expect(bakery.url).toBe(SITE);
    expect(bakery.telephone).toBe("+5521983022926");
    expect(bakery.priceRange).toBe("$$");
    expect(bakery.servesCuisine).toContain("Confeitaria");
    const address = bakery.address as JsonNode;
    expect(address["@type"]).toBe("PostalAddress");
    expect(address.addressRegion).toBe("RJ");
    expect(address.addressCountry).toBe("BR");
    expect(bakery.sameAs).toContain("https://www.instagram.com/anadoces_rj/");
  });

  test("every @id reference resolves inside the graph", () => {
    const ids = new Set(graph.map(node => String(node["@id"])));
    const references: unknown[] = [];
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === "object") {
        const object = value as JsonNode;
        if (typeof object["@id"] === "string" && Object.keys(object).length === 1)
          references.push(object["@id"]);
        Object.values(object).forEach(collect);
      }
    };
    graph.forEach(collect);
    expect(references.length).toBeGreaterThan(0);
    references.forEach(ref => expect(ids.has(String(ref))).toBe(true));
  });

  test("points only at the new domain and leaves no stale domain in the page", () => {
    expect(html).not.toContain("anadocesapp.netlify.app");
    const urls: string[] = [];
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (typeof value === "string" && value.startsWith("https://"))
        urls.push(value);
      else if (value && typeof value === "object")
        Object.values(value as JsonNode).forEach(collect);
    };
    collect(data);
    expect(urls.length).toBeGreaterThan(0);
    urls
      .filter(url => url.includes("netlify.app"))
      .forEach(url => expect(url.startsWith(SITE)).toBe(true));

    const canonical = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector('link[rel="canonical"]')
      ?.getAttribute("href");
    expect(canonical).toBe(SITE);
    expect(meta("og:url")).toBe(SITE);
  });

  test("the primary image is a real asset with matching OG metadata", () => {
    const image = ofType("ImageObject").find(node =>
      String(node["@id"]).endsWith("#primaryimage")
    )!;
    const url = String(image.url);
    expect(url).toBe(`${SITE}img/brownie_generic.webp`);
    expect(image.width).toBe(859);
    expect(image.height).toBe(1195);
    expect(existsSync(resolve(__dirname, "../../../public/img/brownie_generic.webp"))).toBe(
      true
    );
    expect(meta("og:image")).toBe(url);
    expect(meta("twitter:image")).toBe(url);
    expect(meta("og:image:type")).toBe("image/webp");
    expect(meta("og:image:width")).toBe(String(image.width));
    expect(meta("og:image:height")).toBe(String(image.height));
    expect(meta("og:image:alt")).toMatch(/brownie/i);
  });

  test("social and crawler meta tags are complete and use the new domain", () => {
    expect(meta("og:locale")).toBe("pt_BR");
    expect(meta("og:see_also")).toBe("https://www.instagram.com/anadoces_rj/");
    expect(meta("og:image:secure_url")).toBe(meta("og:image"));
    expect(meta("twitter:image:alt")).toBe(meta("og:image:alt"));
    expect(meta("author")).toBe("Ana Doces");
    expect(meta("robots")).toContain("max-image-preview:large");
    expect(meta("googlebot")).toContain("index, follow");

    const doc = new DOMParser().parseFromString(html, "text/html");
    const alternates = Array.from(
      doc.querySelectorAll('link[rel="alternate"][hreflang]')
    ).map(link => ({
      lang: link.getAttribute("hreflang"),
      href: link.getAttribute("href"),
    }));
    expect(alternates).toEqual([
      { lang: "pt-BR", href: SITE },
      { lang: "x-default", href: SITE },
    ]);

    for (const element of Array.from(doc.querySelectorAll("*")))
      for (const attribute of Array.from(element.attributes))
        if (attribute.value.includes("netlify.app"))
          expect(attribute.value.startsWith(SITE)).toBe(true);
  });

  test("menu sections match products on the live cardápio", () => {
    const menu = ofType("Menu")[0];
    const sections = (menu.hasMenuSection as JsonNode[]).map(section =>
      String(section.name)
    );
    expect(sections.length).toBeGreaterThan(0);
    const liveNames = ANA_DOCES_CATALOG.map(product => String(product[0]));
    sections.forEach(section => expect(liveNames).toContain(section));
  });
});

// Netlify's `/* -> /index.html 200` rewrite answers any missing static path
// with the SPA shell, so a missing robots.txt/sitemap.xml "succeeds" as HTML
// and crawlers never see the real file. These guarded files must exist.
describe("SEO crawl files", () => {
  const robotsPath = resolve(__dirname, "../../../public/robots.txt");
  const sitemapPath = resolve(__dirname, "../../../public/sitemap.xml");

  test("robots.txt allows crawling and points at the sitemap", () => {
    expect(existsSync(robotsPath)).toBe(true);
    const robots = readFileSync(robotsPath, "utf8");
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
  });

  test("sitemap.xml lists only the canonical page on the current domain", () => {
    expect(existsSync(sitemapPath)).toBe(true);
    const sitemap = readFileSync(sitemapPath, "utf8");
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    // A sitemap still pointing at the retired domain would be a 404 farm.
    expect(sitemap).not.toContain("anadocesapp");
  });
});
