import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { findEnvProblems } from '../src/config/env.js';

const goodSecret = 'a'.repeat(64);
const uri = 'mongodb://127.0.0.1:27017/hisaab';

// Read the real placeholder from .env.example, so this test breaks if the two drift apart.
const example = fs.readFileSync(path.join(import.meta.dirname, '../.env.example'), 'utf8');
const placeholderSecret = example.match(/^JWT_SECRET=(.*)$/m)[1].trim();

test('good values give no problems', () => {
  assert.deepEqual(findEnvProblems({ mongodbUri: uri, jwtSecret: goodSecret }), []);
});

test('missing values are reported', () => {
  const problems = findEnvProblems({ mongodbUri: undefined, jwtSecret: undefined });
  assert.equal(problems.length, 2);
});

test('a short JWT_SECRET is rejected', () => {
  const problems = findEnvProblems({ mongodbUri: uri, jwtSecret: 'too-short' });
  assert.match(problems[0], /shorter than 32/);
});

test('the placeholder JWT_SECRET from .env.example is rejected', () => {
  assert.ok(placeholderSecret.length >= 32, 'the placeholder is long enough to pass the length check');
  const problems = findEnvProblems({ mongodbUri: uri, jwtSecret: placeholderSecret });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /example value/);
});
