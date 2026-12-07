import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lines } from './vectors.mjs';

// vectors.txt は C# のテスト（Test-BalancedRadix.ps1）が読む。実装を変えたら node tests/vectors.mjs で書き出し直す
test('vectors.txt は JavaScript の実装の結果と同じ', () => {
  const file = readFileSync(new URL('vectors.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean);
  assert.deepEqual(file, lines());
});
