import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [configSource, assessmentSource, intakeSource] = await Promise.all(
  ['./intake-config.js', './assessment.js', './online-intake.js'].map(read)
);
const locales = {
  en: {
    language: 'en-ZA', previewCountry: 'Country: South Africa',
    unavailable: /Online verification is unavailable/, required: /Complete the verification/,
    tooLong: /too long/, sending: /Sending your assessment/, unconfirmed: /could not confirm/,
    received: /Assessment received. Reference: SWF-TEST/, duplicate: /already been received/
  },
  fr: {
    language: 'fr', previewCountry: 'Pays : Afrique du Sud',
    unavailable: /vérification en ligne est indisponible/, required: /Terminez la vérification/,
    tooLong: /L’évaluation est trop longue/, sending: /Envoi de votre évaluation/, unconfirmed: /pas pu confirmer/,
    received: /Évaluation reçue. Référence : SWF-TEST/, duplicate: /déjà été reçue/
  },
  pt: {
    language: 'pt', previewCountry: 'País: África do Sul',
    unavailable: /verificação online está indisponível/, required: /Conclua a verificação/,
    tooLong: /avaliação é demasiado longa/, sending: /A enviar a sua avaliação/, unconfirmed: /confirmar a receção/,
    received: /Avaliação recebida. Referência: SWF-TEST/, duplicate: /já foi recebida/
  }
};
const pages = Object.fromEntries(await Promise.all(Object.keys(locales).map(async locale => [
  locale, {
    html: await read(locale === 'en' ? './index.html' : `./${locale}/index.html`),
    messages: locale === 'en' ? '' : await read(`./${locale}/messages.js`)
  }
])));

function element() {
  const events = new Map();
  return {
    hidden: true, disabled: false, textContent: '', dataset: {},
    addEventListener: (name, handler) => events.set(name, handler),
    dispatch: (name, event) => events.get(name)?.(event),
    click: () => events.get('click')?.()
  };
}

function setup(locale, { enabled = true } = {}) {
  const { html, messages } = pages[locale];
  const calls = [];
  const fields = {
    company: 'Example & Sons', contactName: 'Example Contact', email: 'visitor@example.invalid',
    country: 'South Africa', totalUsers: '5', fullAppsUsers: '5', targetPlatform: 'Microsoft 365',
    notes: 'Review the notes.\nGenerated: this line was typed by the visitor.', consent: 'on'
  };
  const elements = Object.fromEntries([
    'cloud-assessment-form', 'assessment-output', 'assessment-summary', 'persona-warning',
    'preview-assessment', 'online-status', 'submit-online', 'online-verification', 'online-notice'
  ].map(id => [id, element()]));
  const form = elements['cloud-assessment-form'];
  let nextId = 0;
  let clock = 0;
  let token = '';
  const service = { value: 'Business email', closest: () => ({ textContent: 'Visible service label' }) };
  class Select {}
  const country = Object.assign(new Select(), {
    selectedOptions: [{
      value: fields.country, textContent: html.match(/<option value="South Africa">([^<]+)<\/option>/)?.[1] ?? fields.country
    }]
  });
  form.elements = {
    country,
    company: { value: fields.company },
    totalUsers: { ...element(), value: fields.totalUsers },
    fullAppsUsers: { ...element(), value: fields.fullAppsUsers }
  };
  form.reportValidity = () => 'consent' in fields;
  form.querySelectorAll = selector => selector === '[name="services"]:checked' ? [service] : [];
  elements['assessment-output'].scrollIntoView = () => {};

  let verificationScript;
  let widgetOptions;
  const window = {
    location: { href: '' },
    turnstile: {
      render: (_target, options) => { widgetOptions = options; return 'widget'; },
      getResponse: () => token,
      reset: () => { token = ''; }
    }
  };
  const document = {
    documentElement: { lang: html.match(/<html lang="([^"]+)">/)[1] },
    getElementById: id => elements[id],
    querySelector: selector => elements[selector.slice(1)],
    createElement: () => ({}),
    head: { append: script => { verificationScript = script; } }
  };
  const success = { ok: true, json: async () => ({ reference: 'SWF-TEST', duplicate: false }) };
  const state = {
    calls, fields, form, window, elements,
    get script() { return verificationScript; },
    get widgetOptions() { return widgetOptions; },
    get status() { return elements['online-status'].textContent; },
    get preview() { return elements['assessment-summary'].textContent; },
    get button() { return elements['submit-online']; },
    setToken: value => { token = value; },
    post: async () => success,
    email: () => form.dispatch('submit', { preventDefault() {} })
  };

  const context = vm.createContext({
    window, document, URL, AbortSignal, HTMLSelectElement: Select,
    Date: class { toLocaleString() { return `time-${++clock}`; } },
    FormData: class {
      get(name) { return fields[name] ?? null; }
      has(name) { return Object.hasOwn(fields, name); }
    },
    crypto: { randomUUID: () => `unique-test-key-${++nextId}` },
    fetch: async (url, options) => {
      calls.push({ url, method: options.method, credentials: options.credentials, body: JSON.parse(options.body) });
      return state.post();
    }
  });
  vm.runInContext(configSource, context);
  if (enabled) {
    window.CLOUD_ASSESSMENT_INTAKE = {
      enabled: true, apiOrigin: 'https://forms.example.azurecontainerapps.io', turnstileSiteKey: 'public-site-key'
    };
  }
  for (const source of [messages, assessmentSource, intakeSource]) vm.runInContext(source, context);
  return state;
}

function checkEmailDraft(state, locale) {
  state.email();
  const draft = new URL(state.window.location.href);
  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.pathname, 'sales@skunkworks.africa');
  assert.equal(draft.searchParams.get('subject'), 'Cloud productivity assessment — Example & Sons');
  const body = draft.searchParams.get('body');
  assert.match(body, /\nGenerated: time-\d+\n/);
  assert.match(body, /\nCountry: South Africa\n/);
  assert.ok(body.includes(state.fields.notes));
  if (locale !== 'en') assert.ok(body.endsWith(`\n\nAssessment language: ${locales[locale].language}`));
}

for (const [locale, expected] of Object.entries(locales)) {
  test(`${locale} keeps production configuration disabled and opens the consented email draft`, () => {
    assert.match(pages[locale].html, /<input type="checkbox" name="consent" required>/);
    assert.match(pages[locale].html, /<button[^>]*type="submit">/);
    const state = setup(locale, { enabled: false });
    assert.equal(state.script, undefined);
    assert.equal(state.button.hidden, true);
    delete state.fields.consent;
    state.email();
    assert.equal(state.window.location.href, '');
    state.fields.consent = 'on';
    checkEmailDraft(state, locale);
    assert.deepEqual(state.calls, []);
  });

  test(`${locale} localises verification and send outcomes and posts the canonical sales contract`, async () => {
    const state = setup(locale);
    state.script.onerror();
    assert.match(state.status, expected.unavailable);
    assert.equal(state.button.hidden, true);
    state.script.onload();
    assert.equal(state.widgetOptions.language, locale);
    assert.equal(state.widgetOptions.action, 'forms_intake');
    assert.equal(state.button.hidden, false);
    await state.button.click();
    assert.match(state.status, expected.required);

    state.setToken('valid-token');
    const notes = state.fields.notes;
    state.fields.notes = 'x'.repeat(6000);
    await state.button.click();
    assert.match(state.status, expected.tooLong);
    state.fields.notes = notes;
    delete state.fields.consent;
    await state.button.click();
    state.form.reportValidity = () => true;
    await state.button.click();
    assert.deepEqual(state.calls, []);
    state.fields.consent = 'on';

    let failRequest;
    state.post = () => new Promise(resolve => { failRequest = resolve; });
    const pending = state.button.click();
    assert.equal(state.button.disabled, true);
    assert.match(state.status, expected.sending);
    await state.button.click();
    assert.equal(state.calls.length, 1);
    failRequest({ ok: false, json: async () => ({}) });
    await pending;
    assert.equal(state.button.disabled, false);
    assert.match(state.status, expected.unconfirmed);
    checkEmailDraft(state, locale);

    const first = state.calls[0];
    const { summary } = first.body;
    assert.deepEqual(first, {
      url: 'https://forms.example.azurecontainerapps.io/api/public/enquiries',
      method: 'POST', credentials: 'omit',
      body: {
        form_type: 'Microsoft 365 & Google Workspace', requester_name: 'Example Contact',
        email: 'visitor@example.invalid', organisation: 'Example & Sons', subject: 'Cloud productivity assessment',
        summary, consent_to_contact: true, idempotency_key: 'unique-test-key-1', turnstile_token: 'valid-token'
      }
    });
    assert.ok(summary.startsWith(`SKUNKWORKS AFRICA — CLOUD PRODUCTIVITY ASSESSMENT\nAssessment language: ${expected.language}\n`));
    assert.match(summary, /\nCountry: South Africa\n/);
    assert.match(summary, /\nSERVICES REQUIRED\nBusiness email\n/);
    assert.ok(summary.includes(notes));
    assert.doesNotMatch(summary, /time-\d+/);
    assert.ok(state.preview.includes(expected.previewCountry));

    state.post = async () => ({ ok: true, json: async () => ({ reference: 'SWF-TEST', duplicate: true }) });
    state.setToken('fresh-token');
    await state.button.click();
    assert.deepEqual(state.calls[1].body, { ...first.body, turnstile_token: 'fresh-token' });
    assert.match(state.status, expected.received);
    await state.button.click();
    assert.match(state.status, expected.duplicate);
    assert.equal(state.calls.length, 2);

    state.setToken('new-token');
    state.fields.notes = 'Edited assessment';
    await state.button.click();
    assert.notEqual(state.calls[2].body.idempotency_key, first.body.idempotency_key);
    state.fields.notes = notes;
    await state.button.click();
    assert.equal(state.calls.length, 3);
  });
}
