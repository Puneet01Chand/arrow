import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = fs.readFileSync(new URL('../src/components/storefront/page-motion.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;

function mount({ tops = [1000, 1000], pathname = '/', reduced = false, kind = '.category-card' } = {}) {
  const animations = [];
  const observers = [];
  let cleanup;
  class Target {
    constructor(top) { this.top = top; }
    matches(selector) { return selector.split(',').includes(kind); }
    closest() { return null; }
    contains() { return false; }
    getBoundingClientRect() { return { top: this.top, bottom: this.top + 300 }; }
    animate(frames, options) {
      animations.push({ frames, options });
      return { finished: Promise.resolve(), cancel() {} };
    }
  }
  const cards = tops.map(top => new Target(top));
  const parent = { children: cards, closest: () => null };
  cards.forEach(card => { card.parentElement = parent; });
  const root = { matches: () => false, querySelectorAll: selector => cards.filter(card=>card.matches(selector)), addEventListener() {}, removeEventListener() {}, contains: () => true };
  const preference = { matches: reduced, addEventListener() {}, removeEventListener() {} };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === 'react') return { useRef: () => ({ current: root }), useEffect: effect => { cleanup = effect(); } };
      if (name === 'react/jsx-runtime') return { jsx: () => null };
      if (name === 'next/navigation') return { usePathname: () => pathname };
      throw new Error(`Unexpected import: ${name}`);
    },
    window: { IntersectionObserver: true, innerHeight: 800, matchMedia: () => preference },
    document: { activeElement: null },
    Element: Target,
    Node: Target,
    IntersectionObserver: class {
      constructor(callback, options) { this.callback = callback; this.options = options; this.waiting = new Set(); observers.push(this); }
      observe(target) { this.waiting.add(target); }
      unobserve(target) { this.waiting.delete(target); }
      disconnect() { this.waiting.clear(); }
    },
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
  });
  exports.PageMotion({ children: null });
  return { animations, cards, observers, cleanup, enter(top) {
    const observer = observers[0];
    observer.callback([...observer.waiting].map(target => ({ target, isIntersecting: true, boundingClientRect: { top } })));
  } };
}

test('homepage reveals start below the viewport without hiding, movement, or staggered cards', () => {
  const page = mount();
  assert.equal(page.observers[0].options.rootMargin, '0px 0px 120px 0px');
  page.enter(850);
  assert.equal(page.animations.length, 2);
  for (const { frames, options } of page.animations) {
    assert.ok(frames.every(frame => frame.opacity >= 0.85));
    assert.ok(frames.every(frame => !('translate' in frame) && !('transform' in frame)));
    assert.equal(options.delay, 0);
    assert.equal(options.duration, 320);
  }
  page.enter(300);
  assert.equal(page.animations.length, 2, 'reveals do not replay when scrolling back');
  page.cleanup();
});

test('fast scrolling never starts an entrance on homepage content already visible', () => {
  const page = mount();
  page.enter(500);
  assert.equal(page.animations.length, 0);
  assert.equal(page.observers[0].waiting.size, 0);
  page.cleanup();
});

test('initially visible homepage content is not queued for an entrance', () => {
  const page = mount({ tops: [300] });
  assert.equal(page.observers[0].waiting.size, 0);
  assert.equal(page.animations.length, 0);
  page.cleanup();
});

test('reduced-motion users receive no scroll animation', () => {
  const page = mount({ reduced: true });
  assert.equal(page.observers.length, 0);
  assert.equal(page.animations.length, 0);
  page.cleanup();
});

test('checkout never starts page entrance animations or observers',()=>{
  const page=mount({pathname:'/checkout'});
  assert.equal(page.observers.length,0);
  assert.equal(page.animations.length,0);
});

test('product cards remain visible without scroll reveals on catalogue pages',()=>{
  const page=mount({pathname:'/products',kind:'.product-card'});
  assert.equal(page.observers[0].waiting.size,0);
  assert.equal(page.animations.length,0);
  page.cleanup();
});

test('other storefront routes keep their existing scroll motion', () => {
  const page = mount({ pathname: '/products' });
  page.enter(500);
  assert.equal(page.animations[0].options.duration, 900);
  assert.equal(page.animations[0].frames[0].translate, '0 40px');
  page.cleanup();
});
