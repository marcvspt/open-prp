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
    assert.equal(html.match(/<main\b/g)?.length, 1);
    assert.doesNotMatch(html, /rel="(?:canonical|alternate)"|http-equiv="refresh"|open-prp-auth|<astro-island\b|<script[^>]*src="https?:/i);
    assert.match(html, /<time datetime="\d{4}-\d{2}-\d{2}"/);
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    const titles = locale === "es"
      ? ["Información legal", "Términos y condiciones", "Aviso de privacidad", "Cookies y almacenamiento local"]
      : ["Legal information", "Terms and conditions", "Privacy notice", "Cookies and local storage"];
    const headings = Array.from(html.matchAll(/<h[12]\b[^>]*>([^<]+)<\/h[12]>/g), m => m[1].trim());
    assert.deepEqual(headings, titles);
    const sections = ["terms", "privacy", "cookies"];
    const blocks = [...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)];
    assert.deepEqual(blocks.map(m => m[1].match(/\bid="([^"]+)"/)?.[1]), sections);
    assert.deepEqual(blocks.map(m => m[2].match(/<h3\b/g)?.length), [5, 6, 3]);
    for (const [, attrs] of blocks) assert.match(attrs, /tabindex="-1"/);
    const subheads = Array.from(html.matchAll(/<h3\b[^>]*>([^<]+)<\/h3>/g), m => m[1].trim());
    assert.deepEqual(subheads, locale === "es" ? [
      "Objeto y alcance", "Condiciones de uso", "Contenidos y propiedad intelectual", "Disponibilidad y responsabilidad", "Cambios y contacto",
      "Responsable y contacto", "Datos, finalidades y bases jurídicas", "Destinatarios y transferencias", "Conservación", "Derechos y reclamaciones", "Decisiones automatizadas",
      "Qué utilizamos", "Inventario", "Cómo gestionar tus preferencias",
    ] : [
      "Purpose and scope", "Conditions of use", "Content and intellectual property", "Availability and responsibility", "Changes and contact",
      "Controller and contact", "Data, purposes and legal bases", "Recipients and transfers", "Retention", "Rights and complaints", "Automated decisions",
      "What we use", "Inventory", "Managing your preferences",
    ]);
    for (const fragment of [footer, html]) {
      const links = Array.from(fragment.matchAll(/<a\b[^>]*href="([^"]*\/legal\/#[^"]*)"[^>]*>\s*([^<]+)<\/a>/g), m => [m[1], m[2].trim()]);
      assert.deepEqual(links, sections.map((id, i) => ["/" + locale + "/legal/#" + id, titles[i + 1]]));
    }
    const other = locale === "es" ? "en" : "es";
    assert.ok(html.includes('href="/' + other + '/legal/"'));
    assert.ok(html.includes('href="/' + locale + '/"'));
    assert.deepEqual(Array.from(html.matchAll(/<dt\b[^>]*>[^<]*<code>([^<]+)<\/code>/g), m => m[1]),
      ["theme", "astro:scroll-positions:*", "history.state", "__session", "__client", "__client_uat", "__clerk_handshake", "__clerk_db_jwt"]);
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    for (const id of sections) {
      assert.ok(ids.includes(id));
      assert.ok(ids.includes(id + "-title"));
    }
  });

  test(`Portada en ${locale} con navegación accesible y metadatos localizados`, () => {
    const html = read(`${locale}/index.html`);
    assert.ok(html.includes(`<html lang="${locale}"`));
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.equal(html.match(/<main\b/g)?.length, 1);
    assert.doesNotMatch(html, /open-prp-auth|<astro-island\b/);
    const entries = [...html.matchAll(/<a\b[^>]*href="\/(?:es|en)\/app(?:\/login)?\/?"[^>]*>/g)];
    assert.ok(entries.length >= 3);
    for (const [link] of entries) assert.match(link, /data-astro-reload/);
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
