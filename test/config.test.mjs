import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../src/config.mjs';
import { config, clone } from './fixtures.mjs';

test('the shipped profile.yml is valid', () => {
  assert.doesNotThrow(() => config());
});

test('a broken edit names the field that is wrong', () => {
  const cfg = clone(config());
  delete cfg.person.email;
  cfg.experience[1].start = 'last summer';
  cfg.availability.status = 'maybe';
  assert.throws(() => validate(cfg), (err) => {
    assert.match(err.message, /person\.email is required/);
    assert.match(err.message, /experience\[1\]: Not a date/);
    assert.match(err.message, /availability\.status/);
    return true;
  });
});

test('headline_accent must be the end of the headline', () => {
  const cfg = clone(config());
  cfg.person.headline_accent = 'nope';
  assert.throws(() => validate(cfg), /headline_accent/);
});

test('a highlight YAML read as a map is caught before it prints as [object Object]', () => {
  const cfg = structuredClone(config());
  cfg.experience[1].highlights = [{ 'Building the app in Flutter': 'mutual funds, SIPs' }];
  assert.throws(() => validate(cfg), /highlights\[0\] is not plain text/);
});
