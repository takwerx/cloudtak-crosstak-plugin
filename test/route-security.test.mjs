// SPDX-License-Identifier: AGPL-3.0-or-later
// Every CrossTAK server route must declare `security` on CloudTAK 14.21.1 and newer (ops #2668).
//
// CloudTAK 14.21.1 removed the default route `security`. A route with none makes the API refuse
// to start ("GET /x must declare security when securityHandlers are set") and restart in a loop.
// CloudTAK before 14.10 has no `Auth.security`, gives each route the default itself, and must
// see no `security` from us.
//
// This loads the real server/plugin-crosstak.ts and runs its router against a strict stand-in for
// CloudTAK's route schema (it throws on a route with no `security`, as 14.21.1 does). Only the
// packages the route file imports are replaced with inert stubs; no database or network is used.
//
// Run:  node --test test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';

const routePath = fileURLToPath(new URL('../server/plugin-crosstak.ts', import.meta.url));
const source = readFileSync(routePath, 'utf8');

// Every import of the route file that Node cannot resolve here becomes an inert stub that
// exports the same names. `Auth` is the one live stub: tests switch it per CloudTAK version.
const stubbed = new Map();
for (const m of source.matchAll(/^import\s+(type\s+)?([^;]*?)\s+from\s+'([^']+)';/gm)) {
    if (m[1] || m[3].startsWith('node:')) continue;
    const names = stubbed.get(m[3]) || new Set();
    const clause = m[2];
    const named = clause.match(/\{([^}]*)\}/);
    if (named) {
        for (const part of named[1].split(',')) {
            const n = part.trim().split(/\s+as\s+/)[0];
            if (n && !part.trim().startsWith('type ')) names.add(n);
        }
    }
    const def = clause.replace(/\{[^}]*\}/, '').replace(/,/g, '').trim();
    if (def && !def.startsWith('* as')) names.add('default:' + def);
    stubbed.set(m[3], names);
}

const stubSource = (specifier, names) => {
    const lines = [
        'const make = () => new Proxy(function () {}, {',
        '    get: (t, k) => (k === "prototype" ? t.prototype : k === Symbol.toPrimitive ? () => "" : make()),',
        '    apply: () => make(),',
        '    construct: () => make(),',
        '});',
    ];
    if (specifier === '../../common/auth.js') {
        lines.push('export default new Proxy({}, { get: (t, k) => globalThis.__Auth[k] });');
        return lines.join('\n');
    }
    lines.push('export default make();');
    for (const n of names) if (!n.startsWith('default:')) lines.push(`export const ${n} = make();`);
    return lines.join('\n');
};

const modules = {};
for (const [specifier, names] of stubbed) {
    if (specifier === '@openaddresses/batch-error') {
        modules[specifier] = 'export default class Err extends Error { constructor(status, err, msg) { super(msg); this.status = status; } }';
    } else if (specifier === '@sinclair/typebox') {
        modules[specifier] = stubSource(specifier, new Set(['Type']));
    } else {
        modules[specifier] = stubSource(specifier, names);
    }
}

register('data:text/javascript,' + encodeURIComponent(`
const modules = ${JSON.stringify(modules)};
export async function resolve(specifier, context, nextResolve) {
    if (specifier in modules) return { url: 'stub:' + specifier, shortCircuit: true };
    return nextResolve(specifier, context);
}
export async function load(url, context, nextLoad) {
    if (url.startsWith('stub:')) return { format: 'module', source: modules[url.slice(5)], shortCircuit: true };
    return nextLoad(url, context);
}
`), import.meta.url);

globalThis.__Auth = {};
const { default: router } = await import(routePath);

// A route schema that behaves like CloudTAK 14.21.1: a route with no `security` is refused.
function strictSchema() {
    const routes = [];
    const schema = {};
    for (const verb of ['get', 'post', 'put', 'patch', 'delete']) {
        schema[verb] = async (path, opts) => {
            if (!opts.security) throw new Error(`${verb.toUpperCase()} ${path} must declare security when securityHandlers are set`);
            routes.push({ verb, path, security: opts.security });
        };
    }
    return { schema, routes };
}

// The old schema takes any route; we only record what each one declares.
function lenientSchema() {
    const routes = [];
    const schema = {};
    for (const verb of ['get', 'post', 'put', 'patch', 'delete']) {
        schema[verb] = async (path, opts) => { routes.push({ verb, path, security: opts.security }); };
    }
    return { schema, routes };
}

// A database that always fails: the router logs it and still registers every route.
const config = { pg: { execute: async () => { throw new Error('no database in this test'); } } };

test('CloudTAK 14.21.1 and newer: every route declares security (users only)', async () => {
    globalThis.__Auth = { security: (opts) => [{ bearerAuth: [] }] };
    const { schema, routes } = strictSchema();
    await router(schema, config);
    assert.ok(routes.length >= 18, `expected at least 18 routes, saw ${routes.length}`);
    for (const r of routes) assert.deepEqual(r.security, [{ bearerAuth: [] }], `${r.verb} ${r.path}`);
});

test('CloudTAK before 14.10 (no Auth.security): no route declares security and none throws', async () => {
    globalThis.__Auth = {};
    const { schema, routes } = lenientSchema();
    await router(schema, config);
    assert.ok(routes.length >= 18, `expected at least 18 routes, saw ${routes.length}`);
    for (const r of routes) assert.equal(r.security, undefined, `${r.verb} ${r.path}`);
});
