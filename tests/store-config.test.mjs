import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { firebaseDatabaseUrlMatches } = require("/tmp/aerovate-local-tests/lib/firebase-database-url.js");
const { validImageReference, validProduct } = require("/tmp/aerovate-local-tests/lib/local-validation.js");
const { isImageKitUrl, isLocalImage } = require("/tmp/aerovate-local-tests/lib/image-hosts.js");
const { products } = require("/tmp/aerovate-local-tests/data/products.js");

test("service-account credentials only go to this project's own Realtime Database", () => {
  for (const url of [
    "https://aerovate-store-default-rtdb.firebaseio.com",
    "https://aerovate-store-default-rtdb.firebaseio.com/",
    "https://aerovate-store-default-rtdb.asia-southeast1.firebasedatabase.app",
  ]) assert.equal(firebaseDatabaseUrlMatches("aerovate-store", url), true, url);
  for (const url of [
    "https://skywarriors-default-rtdb.firebaseio.com",
    "http://aerovate-store-default-rtdb.firebaseio.com",
    "https://aerovate-store-default-rtdb.firebaseio.com.evil.example",
    "https://aerovate-store.example.com",
    "https://aerovate-store-default-rtdb.firebaseio.com:8443",
    "https://user:pass@aerovate-store-default-rtdb.firebaseio.com",
    "https://aerovate-store-default-rtdb.firebaseio.com/path",
    "not a url",
  ]) assert.equal(firebaseDatabaseUrlMatches("aerovate-store", url), false, url);
});

test("bundled artwork paths are valid image references; traversal and other paths are not", () => {
  for (const path of ["/catalogue/ar-no-3-studio.webp", "/banners/hero-ar-no-9.webp", "/brand/aerovate-badge.png"]) {
    assert.equal(isLocalImage(path), true, path);
    assert.equal(validImageReference(path), true, path);
  }
  for (const path of ["/catalogue/../secret.webp", "//evil.example/x.webp", "/api/products.webp", "/catalogue/x.html", "catalogue/x.webp", "/catalogue/X.webp"]) {
    assert.equal(validImageReference(path), false, path);
  }
});

test("ImageKit URLs are accepted only over https from ik.imagekit.io", () => {
  assert.equal(isImageKitUrl("https://ik.imagekit.io/aerovatestore/aerovate/products/a.webp"), true);
  assert.equal(isImageKitUrl("http://ik.imagekit.io/aerovatestore/a.webp"), false);
  assert.equal(isImageKitUrl("https://ik.imagekit.io.evil.example/a.webp"), false);
  assert.equal(isImageKitUrl("https://ik.imagekit.io/"), false);
});

test("the starter catalogue is valid, uses bundled artwork and has unique addresses", () => {
  assert.ok(products.length >= 8);
  assert.equal(new Set(products.map((product) => product.slug)).size, products.length);
  for (const product of products) {
    assert.equal(validProduct(product), true, product.slug);
    assert.equal(isLocalImage(product.image), true, product.slug);
    assert.equal(product.compareAtPrice, undefined, `${product.slug} must not show an invented sale price`);
  }
});
