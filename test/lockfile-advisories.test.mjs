// The plugin's lock file must not hold a build-time package at a version with a known advisory
// (ops #2202: cross-spawn, dompurify, minimatch and source-map-js, found by osv-scanner).
// Run: node --test test/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync(new URL('../plugin/package-lock.json', import.meta.url), 'utf8'));
const pkg = JSON.parse(readFileSync(new URL('../plugin/package.json', import.meta.url), 'utf8'));

// Lowest version that has every advisory fixed (osv-scanner, Mon Dec 14, 2026; minimatch: GHSA-p9q2-3w37-w9wr).
const MIN = {
    'cross-spawn': '7.1.1',
    'dompurify': '3.5.0',
    'minimatch': '11.0.25',
    'source-map-js': '1.2.2',
};

const cmp = (a, b) => {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
};

for (const [name, min] of Object.entries(MIN)) {
    test(`every ${name} in the lock file is ${min} or newer`, () => {
        const hits = Object.entries(lock.packages).filter(([path]) => path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`));
        assert.ok(hits.length > 0, `${name} is not in the lock file at all: drop it from this test`);
        for (const [path, entry] of hits) {
            assert.ok(cmp(entry.version, min) >= 0, `${path} is ${entry.version}, needs ${min} or newer`);
        }
    });
}

test('minimatch is held at the fixed major by an override (eslint still asks for ^10)', () => {
    assert.equal(pkg.overrides?.minimatch, '^11.0.25');
});

test('the lock file adds no runtime dependency', () => {
    assert.equal(pkg.dependencies, undefined);
    const runtime = Object.entries(lock.packages).filter(([path, e]) => path.startsWith('node_modules/') && !e.dev && !e.peer && !e.optional && !e.link);
    assert.deepEqual(runtime.map(([p]) => p), [], 'every package in the lock file is dev only (the CloudTAK link is a devDependency)');
});
