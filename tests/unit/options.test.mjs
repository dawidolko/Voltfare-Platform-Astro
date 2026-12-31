/*
 * Unit tests for the search inside the choice fields (src/lib/options.ts) and
 * the text folding behind it: accents and case do not matter, names that start
 * with the query come first, keywords count and the list stays short.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchOptions } from '../../src/lib/options.ts';
import { fold, reader } from '../../src/lib/strings.ts';

const cities = ['Nowa Sól', 'Łódź', 'Sól', 'Solec Kujawski'].map((label) => ({
  value: label,
  label,
}));

test('fold drops accents, the Polish l with a stroke, case and outer spaces', () => {
  assert.equal(fold('  ŁÓDŹ '), 'lodz');
  assert.equal(fold('Zażółć gęślą jaźń'), 'zazolc gesla jazn');
});

test('the search ignores accents and puts names that start with it first', () => {
  assert.deepEqual(
    searchOptions(cities, 'sol').map((item) => item.value),
    ['Sól', 'Solec Kujawski', 'Nowa Sól'],
  );
  assert.deepEqual(
    searchOptions(cities, 'lodz').map((item) => item.value),
    ['Łódź'],
  );
});

test('keywords match, an empty query keeps the order and the limit holds', () => {
  const germany = { value: 'DE', label: 'Niemcy', keywords: ['Germany', 'Deutschland'] };
  assert.deepEqual(searchOptions([germany], 'deutsch'), [germany]);
  assert.deepEqual(searchOptions(cities, ''), cities);
  assert.equal(searchOptions(cities, '', 2).length, 2);
  assert.equal(searchOptions(cities, 'xyz').length, 0);
});

test('reader fills placeholders and leaves unknown ones alone', () => {
  const s = reader({ a: '{x} of {y}' });
  assert.equal(s('a', { x: 1 }), '1 of {y}');
  assert.equal(s('missing'), 'missing');
});
