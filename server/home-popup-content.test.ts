import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_HOME_POPUP_IMAGE_PATH } from "@shared/home-popup-content";
import { validateHomePopupContent } from "./home-popup-content.ts";

test("home popup accepts plain text and supported embedded images", () => {
  assert.deepEqual(
    validateHomePopupContent("  Texte personnalisé  ", "data:image/png;base64,aGVsbG8="),
    { valid: true, message: "Texte personnalisé", image: "data:image/png;base64,aGVsbG8=" },
  );
  assert.deepEqual(
    validateHomePopupContent("", ""),
    { valid: true, message: "", image: "" },
  );
  assert.deepEqual(
    validateHomePopupContent("", DEFAULT_HOME_POPUP_IMAGE_PATH),
    { valid: true, message: "", image: DEFAULT_HOME_POPUP_IMAGE_PATH },
  );
});

test("home popup rejects oversized copy, unsupported image types, and non-image data", () => {
  assert.equal(
    validateHomePopupContent("x".repeat(3001), "").valid,
    false,
  );
  assert.equal(
    validateHomePopupContent("", "data:image/svg+xml;base64,PHN2Zz4=").valid,
    false,
  );
  assert.equal(
    validateHomePopupContent("", "https://example.com/image.png").valid,
    false,
  );
  assert.equal(
    validateHomePopupContent("", "/bcb-farm-home/other-image.jpg").valid,
    false,
  );
});
