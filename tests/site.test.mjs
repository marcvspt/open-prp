import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const origin = "https://oprp.marcvspt.tech";
const locales = ["en", "es"];
const landing = (locale) => `${origin}/${locale}/`;
const read = (path) => readFileSync(`dist/${path}`, "utf8");
const locations = (path) =>
  Array.from(read(path).matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]).sort();

test("robots.txt anuncia un sitemap limitado a las dos portadas públicas", () => {
  assert.ok(read("robots.txt").split(/\r?\n/).includes(`Sitemap: ${origin}/sitemap-index.xml`));
  assert.deepEqual(locations("sitemap-index.xml"), [`${origin}/sitemap-0.xml`]);
  assert.deepEqual(locations("sitemap-0.xml"), locales.map(landing));
});

for (const locale of locales) {
  test(`Portada en ${locale} con navegación accesible y metadatos localizados`, () => {
    const html = read(`${locale}/index.html`);
    assert.ok(html.includes(`<html lang="${locale}"`));
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.match(html, /<a\b[^>]*href="#main-content"/);
    assert.match(html, /<main\b[^>]*id="main-content"/);
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? "";
    assert.match(footer, /<a\b[^>]*href="https:\/\/github\.com\/marcvspt\/open-prp\/blob\/master\/LICENSE"[^>]*>\s*GNU General Public License v3\.0/);
    assert.ok(html.includes(`rel="canonical" href="${landing(locale)}"`));
    for (const language of locales) {
      assert.ok(html.includes(`hreflang="${language}" href="${landing(language)}"`));
    }

    const image = `social-${locale}.png`;
    assert.ok(html.includes(`property="og:image" content="${origin}/${image}"`));
    assert.ok(statSync(`dist/${image}`).size > 0);
  });
}
