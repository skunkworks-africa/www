import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('./online-intake.js', import.meta.url), 'utf8');

function setup(enabled = true) {
  const calls = [];
  const handlers = {};
  let nextId = 0;
  let subject = 'Example notes';
  let responseOk = false;
  const elements = {
    '#cloud-assessment-form': { reportValidity: () => true },
    '#submit-online': { hidden: true, disabled: false, addEventListener: (_event, fn) => { handlers.send = fn; } },
    '#online-verification': { hidden: true },
    '#online-notice': { hidden: true },
    '#online-status': { textContent: '' },
    '#assessment-summary': { textContent: '' },
    '#preview-assessment': { click: () => { elements['#assessment-summary'].textContent = 'Generated: today\n' + subject; } }
  };
  const document = {
    querySelector: key => elements[key],
    createElement: () => ({}),
    head: { append: script => { script.onload(); } }
  };
  const window = {
    CLOUD_ASSESSMENT_INTAKE: { enabled, apiOrigin: 'https://forms.example.azurecontainerapps.io', turnstileSiteKey: 'public-site-key' },
    turnstile: { render: () => 'widget', getResponse: () => 'valid-token', reset: () => {} }
  };
  class FormDataMock {
    get(key) { return { contactName: 'Test User', email: 'test@example.com', company: 'Example', consent: 'on' }[key] ?? null; }
  }
  vm.runInNewContext(source, {
    window, document, URL, FormData: FormDataMock, AbortSignal,
    crypto: { randomUUID: () => `unique-test-key-${++nextId}` },
    fetch: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return { ok: responseOk, json: async () => responseOk ? { reference: 'SWF-TEST' } : {} };
    }
  });
  return { calls, elements, handlers, success: () => { responseOk = true; }, change: () => { subject = 'Updated notes'; } };
}

test('disabled configuration leaves the existing form untouched', () => {
  const state = setup(false);
  assert.equal(state.elements['#submit-online'].hidden, true);
  assert.equal(state.handlers.send, undefined);
});

test('online submission preserves consent and retry key, then uses a new key after edits', async () => {
  const state = setup();
  assert.equal(state.elements['#submit-online'].hidden, false);
  await state.handlers.send();
  assert.match(state.elements['#online-status'].textContent, /could not confirm/);
  state.success();
  await state.handlers.send();
  assert.equal(state.calls[0].body.idempotency_key, state.calls[1].body.idempotency_key);
  assert.equal(state.calls[1].body.consent_to_contact, true);
  assert.equal(state.calls[1].body.turnstile_token, 'valid-token');
  assert.match(state.elements['#online-status'].textContent, /SWF-TEST/);
  await state.handlers.send();
  assert.equal(state.calls.length, 2);
  state.change();
  await state.handlers.send();
  assert.notEqual(state.calls[1].body.idempotency_key, state.calls[2].body.idempotency_key);
});
