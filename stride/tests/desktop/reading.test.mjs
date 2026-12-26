import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  normalizeReading, normalizeUrl, fallbackPreview, parseOpenGraph, parseOembed,
  sectionCounts, visibleLinks, extractSharedUrl,
} from "../../apps/desktop/src/utils/reading.js";

const require = createRequire(import.meta.url);
const linkPreview = require("../../apps/desktop/electron/linkPreview.cjs");

const data = normalizeReading({
  sections: [{ id: "a", name: "Programming" }, { id: "b", name: "English" }],
  links: [
    { id: "1", url: "https://github.com/x", sectionId: "a", title: "X", status: "toread", savedAt: 3 },
    { id: "2", url: "https://github.com/y", sectionId: "a", title: "Y", status: "done", savedAt: 2 },
    { id: "3", url: "https://example.com/z", sectionId: "b", title: "Z", status: "done", savedAt: 1 },
    { id: "4", url: "https://example.com/t", sectionId: "a", title: "T", status: "done", trashedAt: 9, savedAt: 4 },
  ],
});

test("done is per section, never mixed", () => {
  assert.deepEqual(sectionCounts(data, "a"), { toread: 1, done: 1, trash: 1 });
  assert.deepEqual(sectionCounts(data, "b"), { toread: 0, done: 1, trash: 0 });
  assert.deepEqual(visibleLinks(data, "a", "done", "").map((l) => l.id), ["2"]);
  assert.deepEqual(visibleLinks(data, "b", "done", "").map((l) => l.id), ["3"]);
  assert.deepEqual(visibleLinks(data, "a", "trash", "").map((l) => l.id), ["4"]);
});

test("a new section automatically has its own lists", () => {
  const d = normalizeReading({ sections: [...data.sections, { id: "c", name: "New" }], links: data.links });
  assert.deepEqual(sectionCounts(d, "c"), { toread: 0, done: 0, trash: 0 });
  assert.equal(visibleLinks(d, "c", "toread", "").length, 0);
});

test("search stays inside the section and view", () => {
  assert.equal(visibleLinks(data, "a", "toread", "github").length, 1);
  assert.equal(visibleLinks(data, "a", "toread", "example").length, 0);
});

test("url normalization", () => {
  assert.equal(normalizeUrl("github.com/facebook/react"), "https://github.com/facebook/react");
  assert.equal(normalizeUrl("not a url"), null);
  assert.equal(normalizeUrl("javascript:alert(1)"), null);
});

test("open graph parsing and junk rejection", () => {
  const html = `<html><head><meta property="og:title" content="Hello &amp; World">
    <meta property="og:description" content="A post"><meta property="og:image" content="/img.png">
    <meta property="og:site_name" content="Site"></head></html>`;
  const p = parseOpenGraph(html, "https://example.com/post");
  assert.equal(p.title, "Hello & World");
  assert.equal(p.image, "https://example.com/img.png");
  assert.equal(p.preview, "og");
  assert.equal(parseOpenGraph(`<title>Error</title>`, "https://facebook.com/meta"), null);
  assert.equal(parseOpenGraph(`<title>LinkedIn Login, Sign in | LinkedIn</title>`, "https://linkedin.com/posts/x"), null);
});

test("oembed parsing incl. X post text", () => {
  const yt = parseOembed(JSON.stringify({ title: "Video", author_name: "Chan", thumbnail_url: "https://i.ytimg.com/x.jpg", provider_name: "YouTube" }), "https://youtube.com/watch?v=1");
  assert.equal(yt.title, "Video"); assert.equal(yt.preview, "oembed");
  const x = parseOembed(JSON.stringify({ author_name: "Elon Musk", provider_name: "X", html: "<blockquote><p>the bird is freed</p>&mdash; Elon Musk</blockquote>" }), "https://x.com/elonmusk/status/1");
  assert.equal(x.title, "the bird is freed");
});

test("clean fallback: icon, domain, title from url", () => {
  const fb = fallbackPreview("https://www.linkedin.com/posts/someone_great-article-activity-7200000000000000000-abcd");
  assert.match(fb.image, /favicons\?domain=linkedin\.com/);
  assert.equal(fb.host, "linkedin.com");
  assert.ok(fb.title.length > 3 && !/7200/.test(fb.title));
  assert.equal(fallbackPreview("https://www.youtube.com/watch?v=abc").title, "YouTube video");
});

test("preview fetch guard blocks private hosts", () => {
  assert.equal(linkPreview.parseAllowed("http://127.0.0.1/admin"), null);
  assert.equal(linkPreview.parseAllowed("http://192.168.1.1/"), null);
  assert.equal(linkPreview.parseAllowed("https://localhost/x"), null);
  assert.ok(linkPreview.parseAllowed("https://github.com/facebook/react"));
  assert.match(linkPreview.oembedEndpointFor("https://x.com/a/status/1"), /publish\.twitter\.com/);
  assert.match(linkPreview.oembedEndpointFor("https://youtu.be/abc"), /youtube\.com\/oembed/);
});

test("shared text yields its link for the share target", () => {
  assert.equal(extractSharedUrl("Great article https://example.com/post?id=1."), "https://example.com/post?id=1");
  assert.equal(extractSharedUrl("https://youtu.be/abc"), "https://youtu.be/abc");
  assert.equal(extractSharedUrl("no link here"), null);
});

test("plain-string storage values are read, not flagged unreadable", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../../apps/desktop/src/hooks/useStorage.js", import.meta.url), "utf8");
  assert.match(src, /validateRef\.current\(rawText\)/);
  const manifest = fs.readFileSync(new URL("../../apps/desktop/android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
  assert.match(manifest, /android\.intent\.action\.SEND/);
  assert.match(manifest, /text\/plain/);
});
