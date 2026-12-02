import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { BuddyGeo } = require('../dist/nodes/BuddyGeo/BuddyGeo.node.js');
const { BuddyGeoApi } = require('../dist/credentials/BuddyGeoApi.credentials.js');

function makeContext(paramsByItem, httpHandler) {
  return {
    getInputData: () => paramsByItem.map(() => ({ json: {} })),
    getNodeParameter: (name, idx, fallback) =>
      paramsByItem[idx]?.[name] ?? fallback,
    getCredentials: async () => ({
      apiKey: 'bg_live_n8n_test',
      baseUrl: 'https://www.buddygeo.com',
    }),
    continueOnFail: () => false,
    helpers: {
      httpRequest: httpHandler,
    },
  };
}

test('BuddyGeoApi credential exposes X-API-Key auth and /v1/usage test', () => {
  const cred = new BuddyGeoApi();
  assert.equal(cred.name, 'buddyGeoApi');
  assert.equal(cred.authenticate.properties.headers['X-API-Key'], '={{$credentials.apiKey}}');
  assert.equal(cred.test.request.url, '/v1/usage');
});

test('BuddyGeo node executes cleanGeocode, search, isochrone, and usage operations', async () => {
  const calls = [];
  const node = new BuddyGeo();
  assert.equal(node.description.usableAsTool, true);

  const ctx = makeContext(
    [
      { operation: 'cleanGeocode', query: 'Attn Sarah, 290 bremnr blvd', country: 'ca' },
      { operation: 'search', query: '100 Queen St W', limit: 3, aiRepair: true },
      { operation: 'isochrone', lat: 43.6426, lon: -79.3871, minutesCsv: '10, 15', profile: 'drive' },
      { operation: 'usage' },
    ],
    async (opts) => {
      calls.push(opts);
      return { ok: true, url: opts.url };
    },
  );

  const [out] = await node.execute.call(ctx);
  assert.equal(out.length, 4);
  assert.equal(calls[0].url, 'https://www.buddygeo.com/v1/ai/clean-geocode');
  assert.equal(calls[0].headers['X-API-Key'], 'bg_live_n8n_test');
  assert.equal(calls[0].body.return_notes, true);
  assert.equal(calls[1].url, 'https://www.buddygeo.com/v1/search');
  assert.equal(calls[1].qs.ai_repair, 'true');
  assert.equal(calls[2].url, 'https://www.buddygeo.com/v1/isochrone');
  assert.deepEqual(calls[2].body.minutes, [10, 15]);
  assert.equal(calls[3].url, 'https://www.buddygeo.com/v1/usage');
});
