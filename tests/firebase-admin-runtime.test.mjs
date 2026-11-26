import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('..', import.meta.url));
function runWithoutRequireEsm(script) {
  const result = spawnSync(process.execPath, ['--no-experimental-require-module', '--input-type=commonjs', '-e', script], {
    cwd, encoding: 'utf8', timeout: 20_000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('real Firebase Admin Auth loads and rejects forged tokens without require(ESM) support', () => {
  runWithoutRequireEsm(`
    const assert = require('node:assert/strict');
    (async () => {
      const { initializeApp, deleteApp } = require('firebase-admin/app');
      const { getAuth } = require('firebase-admin/auth');
      const imported = await import('firebase-admin/auth');
      assert.equal(typeof imported.getAuth, 'function');
      const app = initializeApp({projectId: 'auth-runtime-regression'}, 'auth-runtime-regression');
      try {
        const auth = getAuth(app);
        assert.equal(typeof auth.createSessionCookie, 'function');
        assert.equal(typeof auth.verifySessionCookie, 'function');
        await assert.rejects(() => auth.verifyIdToken('not-a-valid-token', true),
          error => error.code === 'auth/argument-error' || error.code === 'auth/invalid-id-token');
      } finally { await deleteApp(app); }
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `);
});

test('real JWKS conversion produces an RSA key that verifies signatures and rejects tampering', () => {
  runWithoutRequireEsm(`
    const assert = require('node:assert/strict');
    const { generateKeyPairSync, sign, verify } = require('node:crypto');
    const jwksClient = require('jwks-rsa');
    (async () => {
      const {publicKey, privateKey} = generateKeyPairSync('rsa', {modulusLength: 2048});
      const client = jwksClient({jwksUri: 'https://example.test/unused', cache: false, rateLimit: false});
      // Supply a local public-key fixture; no external request or account is involved.
      client.getKeys = async () => [{...publicKey.export({format: 'jwk'}), kid: 'regression-key', use: 'sig', alg: 'RS256'}];
      const signingKey = await client.getSigningKey('regression-key');
      const payload = Buffer.from('Firebase Auth runtime regression');
      const signature = sign('RSA-SHA256', payload, privateKey);
      assert.equal(verify('RSA-SHA256', payload, signingKey.getPublicKey(), signature), true);
      assert.equal(verify('RSA-SHA256', Buffer.from('tampered'), signingKey.getPublicKey(), signature), false);
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `);
});
