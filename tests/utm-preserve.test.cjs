// Run: node --test tests/utm-preserve.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('assets/utm-preserve.js', 'utf8');
function visit(search, saved, href) {
  const storage = { value: saved || null, getItem() { return this.value; }, setItem(k,v) { this.value=v; } };
  const link = { href: href || 'https://buy.stripe.com/example?client_reference_id=abc' };
  const document = { referrer:'', readyState:'complete', querySelectorAll(){return [link];}, addEventListener(){} };
  const location = { search, href:'https://story.chuckstable.com/'+search, hostname:'story.chuckstable.com' };
  const window = {};
  vm.runInNewContext(source, { window, document, location, sessionStorage:storage, URL, URLSearchParams });
  return { link:new URL(link.href), attribution:window.lscAttribution, saved:storage.value };
}
test('keeps first touch on later campaign visits', () => {
  const first=visit('?utm_source=google&utm_medium=cpc&utm_campaign=launch');
  const second=visit('?utm_source=facebook&utm_medium=social',first.saved);
  assert.equal(second.attribution.utm_source,'google');
  assert.equal(second.link.searchParams.get('utm_campaign'),'launch');
});
test('preserves Stripe checkout parameters', () => {
  const v=visit('?utm_source=newsletter',null,'https://buy.stripe.com/example?client_reference_id=abc');
  assert.equal(v.link.searchParams.get('client_reference_id'),'abc');
  assert.equal(v.link.searchParams.get('utm_source'),'newsletter');
});
test('preserves Amazon product and affiliate parameters', () => {
  const v=visit('?utm_source=google',null,'https://www.amazon.com/dp/BOOK?tag=example-20');
  assert.equal(v.link.pathname,'/dp/BOOK');
  assert.equal(v.link.searchParams.get('tag'),'example-20');
});
test('does not modify unrelated external destinations', () => {
  const v=visit('?utm_source=google',null,'https://example.org/?x=1');
  assert.equal(v.link.href,'https://example.org/?x=1');
});
