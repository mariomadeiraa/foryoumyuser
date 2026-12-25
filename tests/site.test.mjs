import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { HtmlValidate } from "html-validate";
import { parse } from "node-html-parser";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = join(root, "site");
const SITE_URL = "https://mariomadeiraa.github.io/foryoumyuser/";

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const htmlFiles = walk(siteDir).filter((f) => f.endsWith(".html"));
const rel = (f) => relative(root, f).replaceAll("\\", "/");
const indexHtml = readFileSync(join(siteDir, "index.html"), "utf8");
const doc = parse(indexHtml);

test("site has html files", () => {
  assert.ok(htmlFiles.length > 0);
});

test("html-validate passes on every page", async () => {
  const validator = new HtmlValidate({
    extends: ["html-validate:recommended"],
    rules: { "no-inline-style": "off", "prefer-native-element": "off" },
  });
  for (const f of htmlFiles) {
    const report = await validator.validateFile(f);
    const msgs = report.results.flatMap((r) => r.messages.map((m) => `${rel(f)}:${m.line}:${m.column} ${m.ruleId} ${m.message}`));
    assert.deepEqual(msgs, [], msgs.join("\n"));
  }
});

test("internal links and assets resolve; no root-absolute or localhost URLs", () => {
  for (const f of htmlFiles) {
    const page = parse(readFileSync(f, "utf8"));
    const refs = [];
    for (const el of page.querySelectorAll("[href],[src],[srcset]")) {
      for (const attr of ["href", "src"]) {
        const v = el.getAttribute(attr);
        if (v !== undefined) refs.push({ el, v, attr });
      }
      const ss = el.getAttribute("srcset");
      if (ss) ss.split(",").forEach((s) => refs.push({ el, v: s.trim().split(/\s+/)[0], attr: "srcset" }));
    }
    for (const { el, v, attr } of refs) {
      const where = `${rel(f)} <${el.tagName.toLowerCase()} ${attr}="${v}">`;
      assert.notEqual(v.trim(), "", `empty ${attr}: ${where}`);
      assert.notEqual(v, "#", `href="#" is not allowed: ${where}`);
      assert.ok(!/^https?:\/\/localhost/.test(v), `localhost URL: ${where}`);
      assert.ok(!v.startsWith("/") || v.startsWith("//"), `root-absolute path breaks GitHub Pages: ${where}`);
      if (/^(https?:|mailto:|\/\/)/.test(v)) {
        // Only canonical/OG/Twitter URLs in <head> may point at our own site absolutely.
        continue;
      }
      if (v.startsWith("#")) {
        const id = v.slice(1);
        assert.ok(page.querySelector(`[id="${id}"]`), `missing anchor target: ${where}`);
        continue;
      }
      const target = resolve(dirname(f), v.split(/[?#]/)[0]);
      assert.ok(existsSync(target), `broken link/asset: ${where}`);
    }
    // meta content URLs for our own site must map to real files
    for (const m of page.querySelectorAll("meta[content]")) {
      const c = m.getAttribute("content");
      if (c.startsWith(SITE_URL) && c !== SITE_URL) {
        assert.ok(existsSync(join(siteDir, c.slice(SITE_URL.length))), `meta points to missing file: ${c}`);
      }
    }
  }
});

test("index.html: document basics", () => {
  assert.equal(doc.querySelector("html").getAttribute("lang"), "en");
  assert.equal(doc.querySelectorAll("h1").length, 1);
  assert.equal(doc.querySelector("title").text, "For You My User");
  assert.ok(doc.querySelector('meta[name="description"]').getAttribute("content").length > 0);
  assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute("href"), SITE_URL);
  assert.ok(doc.querySelector('link[rel="icon"][href$="favicon.svg"]'));
  assert.ok(doc.querySelector('link[rel="icon"][href$="favicon.ico"]'));
  assert.ok(doc.querySelector('link[rel="apple-touch-icon"]'));
  for (const p of ["og:title", "og:description", "og:image", "og:url", "og:image:alt"]) {
    assert.ok(doc.querySelector(`meta[property="${p}"]`), `missing ${p}`);
  }
  assert.equal(doc.querySelector('meta[property="og:image"]').getAttribute("content"), SITE_URL + "assets/img/og-image.png");
  assert.equal(doc.querySelector('meta[name="twitter:card"]').getAttribute("content"), "summary_large_image");
});

test("index.html: content contract", () => {
  assert.equal(doc.querySelectorAll("[data-bmc]").length, 1, "exactly one [data-bmc]");
  assert.ok(indexHtml.includes("<!-- CONFIG: Buy Me a Coffee URL"), "BMC config comment");
  const cards = doc.querySelectorAll("article.app-card");
  assert.deepEqual(cards.map((c) => c.querySelector("h3").text), ["Scale Story", "Kickstand", "Pawse"]);
  const links = cards.map((c) => c.querySelectorAll("a"));
  assert.equal(links[0].length, 1);
  assert.equal(links[0][0].getAttribute("href"), "https://play.google.com/store/apps/details?id=com.foryoumyuser.my_scale");
  assert.equal(links[1].length, 0, "Kickstand has no link");
  assert.equal(links[2].length, 0, "Pawse has no link");
  const mailtos = doc.querySelectorAll('a[href^="mailto:"]');
  assert.ok(mailtos.length >= 1);
  for (const a of mailtos) assert.equal(a.getAttribute("href"), "mailto:foryoumyuser@gmail.com");
  assert.ok(doc.querySelector(".email-link").text.includes("foryoumyuser@gmail.com"));
});

test("images have alt attributes and no third-party resources", () => {
  for (const img of doc.querySelectorAll("img")) assert.notEqual(img.getAttribute("alt"), undefined);
  for (const el of doc.querySelectorAll("link[href],script[src],img[src]")) {
    const v = el.getAttribute("href") ?? el.getAttribute("src");
    if (el.tagName === "LINK" && ["canonical"].includes(el.getAttribute("rel"))) continue;
    assert.ok(!/^https?:/.test(v), `third-party/absolute resource: ${v}`);
  }
  assert.equal(doc.querySelectorAll("script").length, 0, "no runtime JS");
});

test("required static files exist", () => {
  for (const f of [".nojekyll", "assets/css/style.css", "assets/img/logo.svg", "assets/img/favicon.svg", "assets/img/favicon.ico", "assets/img/avatar-512.png", "assets/img/og-image.png", "assets/fonts/fredoka-600.woff2", "assets/fonts/OFL-Fredoka.txt"]) {
    assert.ok(existsSync(join(siteDir, f)), f);
  }
});

test("CSS: relative url() targets exist and no hard-coded hex outside the token block", () => {
  const cssPath = join(siteDir, "assets/css/style.css");
  const css = readFileSync(cssPath, "utf8");
  for (const m of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    assert.ok(!m[1].startsWith("/"), `root-absolute url(): ${m[1]}`);
    assert.ok(existsSync(resolve(dirname(cssPath), m[1])), `missing css asset ${m[1]}`);
  }
  const components = css.slice(css.indexOf("Components (developer)"));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(components), "use tokens, not hex, in component CSS");
});

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("token contrast pairs meet WCAG AA (4.5:1)", () => {
  const css = readFileSync(join(siteDir, "assets/css/style.css"), "utf8");
  const t = Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
  const pairs = [
    ["text", "surface"], ["text-muted", "surface"], ["text-muted", "lavender-pale"],
    ["purple", "surface"], ["purple", "lavender-pale"], ["purple", "lavender-soft"],
    ["text-on-ink", "ink"], ["text-on-ink-muted", "ink"], ["lavender", "ink"], ["ink", "lavender"],
  ];
  for (const [fg, bg] of pairs) assert.ok(ratio(t[fg], t[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(t[fg], t[bg]).toFixed(2)}`);
  assert.ok(ratio("#FFFFFF", t.ink) >= 4.5);
});
