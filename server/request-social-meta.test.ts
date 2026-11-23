import assert from "node:assert/strict";
import test from "node:test";
import { applyRequestSocialMetadata } from "./request-social-meta";

test("social cards and canonical links use the incoming request host and route", () => {
  const html = [
    '<meta property="og:url" content="/" />',
    '<meta property="og:image" content="/bcb-farm-og.jpg" />',
    '<meta name="twitter:image" content="/bcb-farm-og.jpg" />',
    '<link rel="canonical" href="/" />',
  ].join("\n");

  const result = applyRequestSocialMetadata(
    html,
    "https://scotgold.example",
    "/about",
  );

  assert.match(result, /property="og:url" content="https:\/\/scotgold\.example\/about"/);
  assert.match(result, /property="og:image" content="https:\/\/scotgold\.example\/bcb-farm-og\.jpg"/);
  assert.match(result, /name="twitter:image" content="https:\/\/scotgold\.example\/bcb-farm-og\.jpg"/);
  assert.match(result, /rel="canonical" href="https:\/\/scotgold\.example\/about"/);
});

test("RobotPay keeps its existing social image during the platform rebrand", () => {
  const html = [
    '<meta name="description" content="New platform description" />',
    '<meta property="og:description" content="New platform description" />',
    '<meta name="twitter:description" content="New platform description" />',
    '<meta property="og:site_name" content="BCB Farm" />',
    '<meta property="og:image" content="/bcb-farm-og.jpg" />',
    '<meta name="twitter:image" content="/bcb-farm-og.jpg" />',
    '<meta property="og:image:alt" content="New platform logo" />',
    '<meta name="twitter:image:alt" content="New platform logo" />',
  ].join("\n");

  const result = applyRequestSocialMetadata(html, "https://example.test", "/robotpay");

  assert.match(result, /property="og:image" content="https:\/\/example\.test\/scotgold-og\.jpg"/);
  assert.match(result, /name="twitter:image" content="https:\/\/example\.test\/scotgold-og\.jpg"/);
  assert.match(result, /name="description" content="Scotgold Resources Ltd\. is a Scottish gold exploration company focused on the Cononish mine in the Scottish Highlands\."/);
  assert.match(result, /property="og:site_name" content="Scotgold Resources Ltd\."/);
  assert.match(result, /property="og:image:alt" content="Scotgold Resources Ltd\. — exploration aurifère en Écosse"/);
});
