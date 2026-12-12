import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createApp } from '../src/server.mjs';

const tenant = '11111111-1111-4111-8111-111111111111';
const env = { ENTRA_TENANT_ID: tenant, ENTRA_AUDIENCE: 'api://forms', ENTRA_ALLOWED_USER_IDS: tenant, MCP_RESOURCE_URL: 'https://forms-mcp.example.com/mcp', FORMS_INTAKE_KEY: 'test-intake', SITES_ACCESS_TOKEN: 'test-site' };
const calls = [];
const fetcher = async (url, options) => {
  calls.push({ url, options });
  return new Response(JSON.stringify({ reference: 'SWF-TEST', duplicate: false }), { status: 201 });
};
const verifyToken = async token => {
  if (token === 'other') return { payload: { tid: tenant, oid: '22222222-2222-4222-8222-222222222222', exp: 4102444800, scp: 'Forms.Submit' } };
  if (token !== 'valid') throw new Error('invalid');
  return { payload: { tid: tenant, oid: tenant, exp: 4102444800, scp: 'Forms.Submit' } };
};
const server = createApp({ env, fetcher, verifyToken }).listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
after(() => new Promise(resolve => server.close(resolve)));
const base = `http://127.0.0.1:${server.address().port}`;

test('unauthenticated MCP requests cannot reach intake', async () => {
  const response = await fetch(base + '/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 401);
  assert.match(response.headers.get('www-authenticate'), /oauth-protected-resource\/mcp/);
  assert.equal(calls.length, 0);
});

test('a valid token for another user cannot access MCP', async () => {
  const response = await fetch(base + '/mcp', { method: 'POST', headers: { Authorization: 'Bearer other', 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 403);
  assert.equal(calls.length, 0);
});

test('MCP limits repeated requests before authentication', async () => {
  const limited = createApp({ env, fetcher, verifyToken }).listen(0, '127.0.0.1');
  await new Promise(resolve => limited.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${limited.address().port}/mcp`;
    let response;
    for (let i = 0; i < 61; i++) response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 429);
  } finally { await new Promise(resolve => limited.close(resolve)); }
});

test('OAuth resource metadata describes the configured public endpoint', async () => {
  const response = await fetch(base + '/.well-known/oauth-protected-resource/mcp');
  assert.equal(response.status, 200);
  const metadata = await response.json();
  assert.equal(metadata.resource, env.MCP_RESOURCE_URL);
  assert.deepEqual(metadata.authorization_servers, [`https://login.microsoftonline.com/${tenant}/v2.0`]);
});

test('a consented enquiry reaches only the configured Forms intake', async () => {
  const client = new Client({ name: 'test', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(base + '/mcp'), { requestInit: { headers: { Authorization: 'Bearer valid' } } });
  await client.connect(transport);
  const result = await client.callTool({ name: 'submit_form_enquiry', arguments: {
    form_type: 'Other enquiry', requester_name: 'Example', email: 'person@example.com',
    subject: 'Example enquiry', consent_to_contact: true, idempotency_key: 'test-key-123456789'
  } });
  assert.equal(result.isError, undefined);
  assert.match(result.content[0].text, /SWF-TEST/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://forms.skunkworks.africa/api/intake');
  assert.equal(calls[0].options.headers['Idempotency-Key'], 'test-key-123456789');
  await client.close();
});

test('missing consent is rejected before contacting Forms', async () => {
  const client = new Client({ name: 'test', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(base + '/mcp'), { requestInit: { headers: { Authorization: 'Bearer valid' } } });
  await client.connect(transport);
  const result = await client.callTool({ name: 'submit_form_enquiry', arguments: {
    form_type: 'Other enquiry', requester_name: 'Example', email: 'person@example.com',
    subject: 'Example enquiry', consent_to_contact: false, idempotency_key: 'test-key-123456789'
  } });
  assert.equal(result.isError, true);
  assert.equal(calls.length, 1);
  await client.close();
});

test('public intake remains closed unless explicitly configured', async () => {
  const response = await fetch(base + '/api/public/enquiries', { method: 'POST', headers: { Origin: 'https://www.skunkworks.africa', 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 503);
});

test('public intake checks origin, challenge and consent before forwarding', async () => {
  const requests = [];
  const relayFetch = async (url, options) => {
    requests.push({ url, options });
    if (url.includes('siteverify')) return new Response(JSON.stringify({ success: true, hostname: 'www.skunkworks.africa', action: 'forms_intake' }));
    return new Response(JSON.stringify({ reference: 'SWF-RELAY', duplicate: false }), { status: 201 });
  };
  const relay = createApp({ env: { ...env, PUBLIC_INTAKE_ENABLED: 'true', TURNSTILE_SECRET: 'test', PUBLIC_FORM_TYPES: 'Other enquiry' }, fetcher: relayFetch }).listen(0, '127.0.0.1');
  await new Promise(resolve => relay.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${relay.address().port}/api/public/enquiries`;
    const body = { form_type: 'Other enquiry', requester_name: 'Example', email: 'person@example.com', subject: 'Example', consent_to_contact: true, idempotency_key: 'relay-key-12345678', turnstile_token: 'challenge-token' };
    const send = (origin, payload) => fetch(url, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    assert.equal((await send('https://evil.example', body)).status, 403);
    assert.equal((await send('https://www.skunkworks.africa', { ...body, consent_to_contact: false })).status, 400);
    assert.equal(requests.length, 0);
    const response = await send('https://www.skunkworks.africa', body);
    assert.equal(response.status, 201);
    assert.equal((await response.json()).reference, 'SWF-RELAY');
    assert.equal(requests.length, 2);
    assert.equal(requests[1].options.headers['Idempotency-Key'], body.idempotency_key);
    assert.equal(JSON.parse(requests[1].options.body).turnstile_token, undefined);
  } finally { await new Promise(resolve => relay.close(resolve)); }
});
