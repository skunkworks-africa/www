import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const website = 'http://127.0.0.1:4173';
const relay = 'https://assessment-fixture.azurecontainerapps.io';
const scenarios = [
  {
    path: '', lang: 'en-ZA', country: 'Country: South Africa', challenge: 'en',
    required: /Complete the verification/, unconfirmed: /could not confirm/,
    received: /Assessment received.*SWF-BROWSER/, duplicate: /already been received/
  },
  {
    path: 'fr/', lang: 'fr', country: 'Pays : Afrique du Sud', challenge: 'fr',
    required: /Terminez la vérification/, unconfirmed: /pas pu confirmer/,
    received: /Évaluation reçue.*SWF-BROWSER/, duplicate: /déjà été reçue/
  },
  {
    path: 'pt/', lang: 'pt', country: 'País: África do Sul', challenge: 'pt',
    required: /Conclua a verificação/, unconfirmed: /confirmar a receção/,
    received: /Avaliação recebida.*SWF-BROWSER/, duplicate: /já foi recebida/
  }
];

const browser = await chromium.launch();
try {
  for (const scenario of scenarios) {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    context.setDefaultTimeout(8000);
    const requests = [];
    let enabled = false;
    let challengeRequests = 0;
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === website) {
        if (enabled && url.pathname === '/cloud-assessment/intake-config.js') {
          return route.fulfill({
            contentType: 'text/javascript',
            body: `window.CLOUD_ASSESSMENT_INTAKE = {
              enabled: true, apiOrigin: ${JSON.stringify(relay)}, turnstileSiteKey: 'browser-fixture'
            };`
          });
        }
        return route.continue();
      }
      if (url.origin === 'https://challenges.cloudflare.com' && url.pathname === '/turnstile/v0/api.js') {
        challengeRequests += 1;
        return route.fulfill({
          contentType: 'text/javascript',
          body: `let challengeNumber = 0;
            window.turnstile = {
              render(container, { language, action }) {
                container.dataset.language = language;
                container.dataset.action = action;
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = 'Complete mocked challenge';
                button.onclick = () => { challengeNumber += 1; button.disabled = true; };
                container.append(button);
                return 'fixture';
              },
              getResponse: () => document.querySelector('#online-verification button').disabled
                ? 'fixture-token-' + challengeNumber : '',
              reset: () => { document.querySelector('#online-verification button').disabled = false; }
            };`
        });
      }
      if (url.origin === relay && url.pathname === '/api/public/enquiries') {
        const headers = {
          'access-control-allow-origin': website, 'access-control-allow-headers': 'content-type',
          'access-control-allow-methods': 'POST'
        };
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        assert.equal(route.request().method(), 'POST');
        requests.push(route.request().postDataJSON());
        if (requests.length === 1) {
          return route.fulfill({ status: 503, headers, json: { error: 'Simulated service failure' } });
        }
        return route.fulfill({ status: 200, headers, json: { reference: 'SWF-BROWSER', duplicate: true } });
      }
      return route.abort();
    });

    const page = await context.newPage();
    const online = page.locator('#submit-online');
    const email = page.locator('#cloud-assessment-form button[type=submit]');
    const verification = page.locator('#online-verification');
    const notice = page.locator('#online-notice');
    const consent = page.locator('[name=consent]');
    const status = page.locator('#online-status');
    const challenge = page.getByRole('button', { name: 'Complete mocked challenge' });
    const waitForStatus = message => status.filter({ hasText: message }).waitFor();

    await page.goto(website + '/cloud-assessment/' + scenario.path);
    assert.equal(await page.locator('html').getAttribute('lang'), scenario.lang);
    assert.equal(await online.isHidden(), true, 'online action stays hidden with the checked-in config');
    assert.equal(await verification.isHidden(), true);
    assert.equal(await notice.isHidden(), true);
    assert.equal(await email.isVisible(), true);
    assert.equal(challengeRequests, 0);
    assert.equal(requests.length, 0);

    enabled = true;
    await page.reload();
    await online.waitFor();
    assert.equal(await notice.isVisible(), true);
    assert.equal(await verification.getAttribute('data-language'), scenario.challenge);
    assert.equal(await verification.getAttribute('data-action'), 'forms_intake');
    for (const [name, value] of Object.entries({
      company: 'Local browser fixture', contactName: 'Local browser fixture', email: 'browser@example.invalid',
      totalUsers: '5', fullAppsUsers: '5', notes: 'Browser fixture\nGenerated: retained'
    })) {
      await page.locator(`[name=${name}]`).fill(value);
    }
    await page.locator('[name=country]').selectOption('South Africa');
    await page.locator('[name=targetPlatform]').selectOption('Microsoft 365');
    await online.click();
    assert.equal(await consent.evaluate(input => input.validity.valueMissing), true);
    assert.equal(requests.length, 0);
    assert.equal(await status.textContent(), '');

    await consent.check();
    await online.click();
    await waitForStatus(scenario.required);
    assert.equal(requests.length, 0);
    await challenge.click();
    await online.click();
    await waitForStatus(scenario.unconfirmed);
    assert.equal(await email.isVisible(), true);
    assert.ok((await page.locator('#assessment-summary').textContent()).includes(scenario.country));

    await challenge.click();
    await online.click();
    await waitForStatus(scenario.received);
    assert.equal(requests.length, 2);
    assert.equal(requests[0].consent_to_contact, true);
    assert.match(requests[0].summary, /\nCountry: South Africa\n/);
    assert.ok(requests[0].summary.includes('\nAssessment language: ' + scenario.lang + '\n'));
    assert.ok(requests[0].summary.includes('\nGenerated: retained\n'));
    assert.equal(requests[0].summary.match(/^Generated: /gm).length, 1);
    assert.notEqual(requests[0].turnstile_token, requests[1].turnstile_token);
    assert.deepEqual(requests[1], { ...requests[0], turnstile_token: requests[1].turnstile_token });
    await online.click();
    await waitForStatus(scenario.duplicate);
    assert.equal(requests.length, 2);

    await context.close();
    console.log(`${scenario.lang}: form consent, canonical payload, retry, duplicate and email fallback passed`);
  }
} finally {
  await browser.close();
}
