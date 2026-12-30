import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const origin = process.env.SITE_URL?.trim().replace(/\/$/, "");
const locales = ["en", "es"];
const landing = (locale) => `${origin}/${locale}/`;
const read = (path) => readFileSync(`dist/${path}`, "utf8");
const locations = (path) =>
  Array.from(read(path).matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]).sort();

test("robots.txt y el sitemap respetan SITE_URL", () => {
  if (!origin) {
    assert.doesNotMatch(read("robots.txt"), /Sitemap:/i);
    assert.ok(!existsSync("dist/sitemap-index.xml"));
    assert.ok(!existsSync("dist/sitemap-0.xml"));
    return;
  }
  assert.ok(read("robots.txt").split(/\r?\n/).includes(`Sitemap: ${origin}/sitemap-index.xml`));
  assert.deepEqual(locations("sitemap-index.xml"), [`${origin}/sitemap-0.xml`]);
  assert.deepEqual(locations("sitemap-0.xml"), locales.map(landing));
});

for (const locale of locales) {
  test(`Avisos públicos en ${locale} enlazados desde la portada`, () => {
    const html = read(`${locale}/legal/index.html`);
    const footer = read(`${locale}/index.html`).match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? "";
    assert.ok(html.includes(`<html lang="${locale}"`));
    assert.match(html, /name="robots" content="noindex"/);
    assert.match(html, /<address\b/);
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    for (const id of ["terms", "privacy", "cookies"]) {
      assert.ok(footer.includes(`href="/${locale}/legal/#${id}"`), id);
      assert.ok(html.includes(`id="${id}"`), id);
    }
  });

  test(`Portada en ${locale} con navegación accesible y metadatos localizados`, () => {
    const html = read(`${locale}/index.html`);
    assert.ok(html.includes(`<html lang="${locale}"`));
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.equal(html.match(/<main\b/g)?.length, 1);
    assert.ok(!html.includes("ClerkLocaleBridge"), "La portada no necesita la isla de Clerk");
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
    assert.equal(new Set(ids).size, ids.length, "Hay identificadores duplicados");
    for (const [, anchor] of html.matchAll(/<a\b[^>]*\shref="#([^"]+)"/g)) {
      assert.ok(ids.includes(anchor), `Falta el destino #${anchor}`);
    }
    assert.match(html, /<a\b[^>]*href="#main-content"/);
    assert.match(html, /<main\b[^>]*id="main-content"/);
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? "";
    assert.match(footer, /<a\b[^>]*href="https:\/\/github\.com\/marcvspt\/open-prp\/blob\/master\/LICENSE"[^>]*>\s*GNU General Public License v3\.0/);
    if (!origin) {
      assert.match(html, /name="robots" content="noindex"/);
      assert.doesNotMatch(html, /rel="(?:canonical|sitemap)"|hreflang=|property="og:|name="twitter:|application\/ld\+json/);
      return;
    }
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    assert.ok(html.includes('rel="sitemap" href="/sitemap-index.xml"'));
    const json = html.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(json, "Faltan datos estructurados");
    const graph = JSON.parse(json)["@graph"];
    for (const type of ["WebSite", "WebApplication"]) {
      assert.ok(graph.some(entry => entry["@type"] === type && entry.url === landing(locale)), type);
    }
    assert.ok(html.includes(`rel="canonical" href="${landing(locale)}"`));
    for (const language of locales) {
      assert.ok(html.includes(`hreflang="${language}" href="${landing(language)}"`));
    }

    const image = `social-${locale}.png`;
    assert.ok(html.includes(`property="og:image" content="${origin}/${image}"`));
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
    assert.match(html, /name="twitter:image:alt" content="[^"]+"/);
    const png = readFileSync(`dist/${image}`);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  });
}
