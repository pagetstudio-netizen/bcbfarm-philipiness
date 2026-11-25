import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_ANNOUNCEMENT_IMAGE_LENGTH,
  parseAnnouncementPosts,
  validateAnnouncementDraft,
} from "../shared/announcements";

test("announcement drafts preserve formatted paragraphs and safe image data", () => {
  const result = validateAnnouncementDraft({
    title: "  Mise à jour  ",
    body: "  Bonjour.\n\nUne deuxième information.  ",
    image: "data:image/png;base64,aGVsbG8=",
  });

  assert.deepEqual(result, {
    valid: true,
    draft: {
      title: "Mise à jour",
      body: "Bonjour.\n\nUne deuxième information.",
      image: "data:image/png;base64,aGVsbG8=",
    },
  });
});

test("announcement drafts reject empty copy, unsupported image formats, and oversized images", () => {
  assert.equal(validateAnnouncementDraft({ title: "", body: "Texte" }).valid, false);
  assert.equal(
    validateAnnouncementDraft({
      title: "Titre",
      body: "Texte",
      image: "data:image/svg+xml;base64,PHN2Zz4=",
    }).valid,
    false,
  );
  assert.equal(
    validateAnnouncementDraft({
      title: "Titre",
      body: "Texte",
      image: `data:image/png;base64,${"A".repeat(MAX_ANNOUNCEMENT_IMAGE_LENGTH)}`,
    }).valid,
    false,
  );
});

test("stored announcements reject corrupt collections instead of silently hiding them", () => {
  assert.throws(() => parseAnnouncementPosts("{"));
  assert.throws(() => parseAnnouncementPosts(JSON.stringify([{ id: "missing-fields" }])));
});
