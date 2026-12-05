/*
 * Unit tests for the JSON-LD serialiser in src/lib/json-ld.ts: markup in a
 * data value cannot close the script tag, and the output parses back to the
 * same object.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serializeJsonLd } from '../../src/lib/json-ld.ts';

const crumbs = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: '</script><script>alert(1)</script> & <!-- \u2028 \u2029',
      item: 'https://voltfare.dawidolko.pl/cities/x/',
    },
  ],
};

test('a breadcrumb name cannot close the script tag', () => {
  const out = serializeJsonLd(crumbs);
  assert.ok(!/<\/script/i.test(out), out);
  assert.ok(!/[<>&\u2028\u2029]/.test(out), out);
});

test('the output parses back to the same object', () => {
  assert.deepEqual(JSON.parse(serializeJsonLd(crumbs)), crumbs);
});
