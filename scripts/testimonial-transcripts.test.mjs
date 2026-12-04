import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = read("src/app/testimonials/page.tsx");
const raw = read("src/content/testimonial-transcripts.json");
const transcripts = JSON.parse(raw);

test("both prepared recording transcripts preserve speech, speakers and provenance", () => {
  // Digest of the controller's prepared source, copied without editorial changes.
  assert.equal(createHash("sha256").update(raw).digest("hex"),
    "2b5e8295ae42cf1c8adfeddae6f532a40361bb2b5cfb9c96f4d43b0c691ebe92");
  assert.equal(transcripts.parts.length, 2);
  assert.match(transcripts.note, /Automated transcript.*\[inaudible\]/);
  for (const [index, part] of transcripts.parts.entries()) {
    assert.equal(part.src, `/videos/curt-testimonial-part-${index + 1}.mp4`);
    assert.equal(part.title, `Curt’s Testimonial — Part ${index + 1}`);
    assert.equal(part.paragraphs.length, index === 0 ? 18 : 10);
    assert.ok(part.paragraphs.reduce((total, p) => total + p.text.split(/\s+/).length, 0) > 500);
    assert.equal(new Set(part.paragraphs.map((p) => `${p.speaker}:${p.text}`)).size, part.paragraphs.length);
    for (const paragraph of part.paragraphs) {
      assert.ok(paragraph.speaker.trim());
      assert.ok(paragraph.text.trim());
    }
  }
  assert.match(transcripts.parts[1].paragraphs.at(-1).text, /\[Inaudible as recording ends\.\]/);
});

test("native per-part disclosures associate transcripts by video source and render plain text", () => {
  assert.match(page, /import transcripts from "@\/content\/testimonial-transcripts\.json"/);
  assert.match(page, /transcripts\.parts\.find\(\(part\) => part\.src === media\.src\)/);
  assert.match(page, /if \(!transcript\) throw new Error/);
  const disclosure = page.match(/<details\b[\s\S]*?<\/details>/)?.[0];
  assert.ok(disclosure);
  assert.match(disclosure, /id=\{`curt-part-\$\{index \+ 1\}-transcript`\}/);
  assert.match(disclosure, /<summary>Read transcript — Part \{index \+ 1\}<\/summary>/);
  assert.match(disclosure, /<p>\{transcripts\.note\}<\/p>/);
  assert.match(disclosure, /transcript\.paragraphs\.map\(\(\{ speaker, text \}\)/);
  assert.match(disclosure, /<strong>\{speaker\}:<\/strong> \{text\}/);
  assert.doesNotMatch(disclosure, /\b(?:open|role|aria-expanded|onClick)=|dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /["']use client["']/);
  assert.ok(page.indexOf(disclosure) > page.indexOf("(MP4)</a>"));
  assert.ok(page.indexOf(disclosure) < page.indexOf("</InteriorChapter>"));
});

test("original video controls, poster, label and both download paths stay wired", () => {
  assert.ok(page.includes('const media = siteConfig.testimonialVideos[index];'));
  assert.ok(page.includes('<video controls playsInline preload="metadata" width={640} height={360} aria-label={label} src={media.src} poster={media.poster}>'));
  assert.ok(page.includes('<a href={media.src}>Download {label}</a>'));
  assert.ok(page.includes('<a className={styles.download} href={media.src} download>Download {label} (MP4)</a>'));
  const config = read("src/site.config.ts");
  for (const part of [1, 2]) {
    assert.match(config, new RegExp(`src: "/videos/curt-testimonial-part-${part}\\.mp4",\\s+poster: "/videos/curt-testimonial-part-${part}\\.jpg"`));
  }
});
