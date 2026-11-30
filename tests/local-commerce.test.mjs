import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cartSubtotal,
  cartError,
  couponResult,
  orderTotals,
  internalDestination,
  isSale,
} from "/tmp/aerovate-local-tests/lib/local-commerce.js";
import {
  parseSnapshot,
  validCoupon,
  validProduct,
} from "/tmp/aerovate-local-tests/lib/local-validation.js";
const product = {
  slug: "test-balls",
  name: "Sample balls",
  description: "A sample for tests.",
  category: "tennis",
  price: 1349,
  compareAtPrice: 2716,
  image:
    "https://static.wixstatic.com/media/a8dc7f_33d5257c70cd4431958614c25872999c~mv2.png",
  featured: true,
  popular: false,
  status: "active",
  addedAt: "2026-10-14T00:00:00.000Z",
  variants: [{ id: "pack", label: "Sample pack", stock: 3 }],
};
const coupon = {
  id: "sample",
  code: "COURT10",
  name: "Sample coupon",
  kind: "percent",
  amount: 10,
  minimum: 1000,
  startsAt: "2026-01-01",
  endsAt: "2099-12-31",
  enabled: true,
};
const state = {
  products: [product],
  cart: [{ slug: product.slug, variantId: "pack", quantity: 2 }],
  coupons: [coupon],
  couponCode: coupon.code,
  banner: {
    heading: "Sample banner",
    description: "Demo only",
    cta: "Explore",
    destination: "/products",
  },
  orders: [],
};
test("cart quantities and promotion totals use the same currency calculation", () => {
  assert.equal(cartSubtotal(state.cart, state.products), 2698);
  assert.deepEqual(orderTotals(state, "2026-10-14"), {
    subtotal: 2698,
    discount: 269.8,
    total: 2428.2,
    couponError: "",
  });
  assert.equal(isSale(product), true);
  assert.equal(isSale({ ...product, compareAtPrice: 100 }), false);
});
test("coupon rules reject minimum spend, expired, future, disabled and unknown codes", () => {
  assert.match(couponResult(coupon, 999, "2026-10-14").error, /minimum/);
  assert.match(
    couponResult({ ...coupon, endsAt: "2020-01-01" }, 2000, "2026-10-14").error,
    /expired/,
  );
  assert.match(
    couponResult({ ...coupon, startsAt: "2030-01-01" }, 2000, "2026-10-14")
      .error,
    /not active/,
  );
  assert.match(
    couponResult({ ...coupon, enabled: false }, 2000, "2026-10-14").error,
    /disabled/,
  );
  assert.match(couponResult(undefined, 2000, "2026-10-14").error, /not found/);
  assert.equal(
    couponResult(
      { ...coupon, kind: "fixed", amount: 5000, minimum: 0 },
      2000,
      "2026-10-14",
    ).discount,
    2000,
  );
});
test("changing product price or coupon rules recalculates totals immediately", () => {
  assert.equal(
    orderTotals(
      { ...state, products: [{ ...product, price: 1500 }] },
      "2026-10-14",
    ).total,
    2700,
  );
  assert.equal(
    orderTotals(
      { ...state, coupons: [{ ...coupon, enabled: false }] },
      "2026-10-14",
    ).discount,
    0,
  );
  assert.match(
    orderTotals({ ...state, coupons: [] }, "2026-10-14").couponError,
    /not found/,
  );
});
test("cart accepts active products without stock limits and rejects invalid variants, archives and quantities", () => {
  const line = state.cart[0];
  assert.equal(cartError(line, [product]), "");
  for (const quantity of [0, -1, 1.5, 100])
    assert.match(cartError({ ...line, quantity }, [product]), /Quantity/);
  assert.equal(cartError({ ...line, quantity: 99 }, [{...product,variants:[{...product.variants[0],stock:0}]}]), "");
  assert.match(
    cartError({ ...line, variantId: "missing" }, [product]),
    /variant/,
  );
  assert.match(
    cartError(line, [{ ...product, status: "archived" }]),
    /no longer available/,
  );
  assert.match(cartError(line, []), /no longer available/);
});
test("product and coupon forms enforce prices and real calendar dates", () => {
  assert.equal(validProduct(product), true);
  assert.equal(validProduct({ ...product, price: -5 }), false);
  assert.equal(validProduct({ ...product, compareAtPrice: 100 }), false);
  assert.equal(
    validProduct({
      ...product,
      variants: [{ id: "a", label: "", stock: -1 }],
    }),
    false,
  );
  assert.equal(validCoupon(coupon), true);
  assert.equal(validCoupon({ ...coupon, amount: 101 }), false);
  assert.equal(validCoupon({ ...coupon, startsAt: "2026-02-30" }), false);
});
test("persistence validates saved snapshots and rejects unsafe or malformed values", () => {
  assert.deepEqual(parseSnapshot(JSON.stringify({ version: 2, state })), state);
  assert.equal(parseSnapshot("not json"), null);
  assert.equal(parseSnapshot(JSON.stringify({ version: 1, state })), null);
  assert.equal(
    parseSnapshot(
      JSON.stringify({
        version: 2,
        state: { ...state, cart: [{ ...state.cart[0], quantity: -1 }] },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(
      JSON.stringify({
        version: 2,
        state: { ...state, products: [product, product] },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(
      JSON.stringify({
        version: 2,
        state: {
          ...state,
          banner: { ...state.banner, destination: "https://outside.example" },
        },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(
      JSON.stringify({
        version: 2,
        state: {
          ...state,
          products: [{ ...product, image: "javascript:alert(1)" }],
        },
      }),
    ),
    null,
  );
});
test("banner destinations allow only working local routes", () => {
  assert.equal(internalDestination("/products/test-balls", [product]), true);
  for (const path of [
    "https://example.com",
    "//example.com",
    "/missing",
    "javascript:alert(1)",
  ])
    assert.equal(internalDestination(path, [product]), false);
});

import { formatPrice } from "/tmp/aerovate-local-tests/lib/utils.js";
test("currency formatting preserves fractional coupon amounts and totals", () => {
  assert.equal(formatPrice(499.8), "₹499.80");
  assert.equal(formatPrice(4498.2), "₹4,498.20");
  assert.equal(formatPrice(1349), "₹1,349");
});

test("saved demo invoices preserve their line totals and unique identities", () => {
  const order = {
    id: "DEMO-TEST",
    customer: "Sample shopper",
    createdAt: "2026-10-14T00:00:00.000Z",
    status: "Processing",
    lines: [
      {
        name: product.name,
        variant: "Sample pack",
        quantity: 2,
        unitPrice: 1349,
      },
    ],
    subtotal: 2698,
    discount: 269.8,
    total: 2428.2,
    coupon: "COURT10",
  };
  const snapshot = (orders) =>
    JSON.stringify({ version: 2, state: { ...state, orders } });
  assert.notEqual(parseSnapshot(snapshot([order])), null);
  assert.equal(parseSnapshot(snapshot([order, order])), null);
  assert.equal(
    parseSnapshot(snapshot([{ ...order, subtotal: 3000, total: 2730.2 }])),
    null,
  );
});

test("custom images persist for products and banners while unsafe image references fail", () => {
  const image = "data:image/webp;base64,UklGRg==";
  const updated = { ...state, products: [{ ...product, image }], banner: { ...state.banner, image } };
  const restored = parseSnapshot(JSON.stringify({ version: 2, state: updated }));
  assert.equal(restored?.products[0].image, image);
  assert.equal(restored?.banner.image, image);
  assert.equal(validProduct({ ...product, image: "https://images.example.com/product.jpg" }), true);
  assert.equal(validProduct({ ...product, image: "data:image/svg+xml;base64,PHN2Zz4=" }), false);
  assert.equal(validProduct({ ...product, image: "data:image/webp;base64," + "A".repeat(300000) }), false);
  assert.equal(parseSnapshot(JSON.stringify({ version: 2, state: { ...state, banner: { ...state.banner, image: "javascript:alert(1)" } } })), null);
});

test("grip products persist and Overgrips is an allowed campaign destination", () => {
  const grip = { ...product, slug: "test-grip", name: "Sample overgrip", category: "overgrips" };
  assert.equal(validProduct(grip), true);
  assert.equal(validProduct({ ...grip, category: "../invalid" }), false);
  const snapshot = JSON.stringify({ version: 2, state: { ...state, products: [grip], cart: [], banner: { ...state.banner, destination: "/categories/overgrips" } } });
  const restored = parseSnapshot(snapshot);
  assert.equal(restored?.products[0].category, "overgrips");
  assert.equal(restored?.banner.destination, "/categories/overgrips");
  assert.equal(internalDestination("/categories/overgrips", [grip]), true);
  assert.equal(internalDestination("/categories/bags", [grip]), false);
});
