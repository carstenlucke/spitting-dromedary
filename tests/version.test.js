'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/version.js');

test('Versionsnummer: folgt Semantic Versioning', () => {
  assert.match(globalThis.KK.VERSION, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
});
