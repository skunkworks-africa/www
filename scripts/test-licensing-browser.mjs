import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ? resolve(process.env.PLAYWRIGHT_MODULE) : 'playwright');

const base = process.env.LICENSING_TEST_URL || 'http://127.0.0.1:4173';
const screenshotDir = process.env.LICENSING_SCREENSHOT_DIR;
if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
const paths = ['/licensing/', '/licensing/microsoft-365/', '/licensing/google-workspace/'];
const browser = await chromium.launch({ headless: true });
try {
  for (const colorScheme of ['light', 'dark']) {
    for (const width of [320, 375, 768, 1024, 1440]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce'
      });
      try {
        for (const path of paths) {
          const page = await context.newPage();
          const label = colorScheme + ' ' + width + ' ' + path;
          const errors = [];
          page.on('pageerror', error => errors.push(error.message));
          const response = await page.goto(base + path, { waitUntil: 'load' });
          assert.equal(response.status(), 200, label);
          assert.equal(await page.locator('h1').count(), 1, label + ' page title');
          await page.locator('.swa-global-footer').waitFor({ state: 'visible' });
          assert.equal(await page.locator('.sk-global-header').count(), 1, label + ' single canonical header');
          assert.equal(await page.locator('.swa-global-footer').count(), 1, label + ' single shared footer');
          if (path === '/licensing/') {
            const estimators = [['microsoft-365-plans','https://www.microsoft.com/en-us/microsoft-365/business/microsoft-365-plan-chooser'],['copilot-dynamics','https://nptnlopcost-ppe-h8b6dtchacfcgqhk.b02.azurefd.net/#/estimator'],['copilot-studio','https://microsoft.github.io/copilot-studio-estimator/']];
            for (const [key, href] of estimators) {
              const tile = page.locator(`[data-lic-estimator="${key}"]`);
              assert.equal(await tile.getAttribute('href'), href, label + ' estimator destination');
              assert.equal(await tile.getAttribute('target'), '_blank');
              assert.equal(await tile.getAttribute('rel'), 'noopener noreferrer');
              assert.ok((await tile.innerText()).includes('opens in a new tab'));
            }
            assert.equal(await page.locator('#copilot-estimators iframe').count(), 0, 'External tools must not load before a visitor chooses them');
          }
          const expectedBg = colorScheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(17, 17, 17)';
          assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), expectedBg, label + ' body theme');
          assert.equal(await page.locator('.lic-hero').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(17, 17, 17)', label + ' neutral brand hero');
          const hero = page.locator('.lic-hero');
          const action = hero.locator('.sk-button:not(.secondary)').first();
          assert.equal(await hero.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)',label+' inverse text');
          assert.equal(await action.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)',label+' neutral primary action');
          assert.equal(await action.evaluate(el=>getComputedStyle(el).color),'rgb(17, 17, 17)',label+' paired action foreground');
          await action.focus();
          assert.equal(await action.evaluate(el=>getComputedStyle(el).outlineColor),'rgb(255, 255, 255)',label+' inverse keyboard focus');
          assert.equal(await action.evaluate(el=>getComputedStyle(el).outlineWidth),'3px',label+' visible inverse focus');
          await action.hover();
          assert.equal(await action.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 247, 245)',label+' neutral hover');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), label + ' horizontal overflow');

          const headerControls = await page.locator('.sk-global-header .sk-icon, .sk-global-header summary').evaluateAll(elements => elements
            .filter(el => el.getClientRects().length)
            .map(el => ({ name: el.getAttribute('aria-label') || el.textContent.trim(), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })));
          for (const control of headerControls) {
            assert.ok(control.width >= 44 && control.height >= 44, label + ' 44px target: ' + control.name);
          }
          const logos = await page.locator('.sk-global-brand img').evaluateAll(elements => elements
            .filter(el => el.getClientRects().length)
            .map(el => ({ src: el.getAttribute('src'), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })));
          assert.equal(logos.length, 1, label + ' one visible brand mark');
          assert.equal(logos[0].src, '/assets/logo-' + (colorScheme === 'light' ? 'black' : 'white') + '-header.png', label + ' themed brand mark');
          assert.ok(logos[0].width >= 32 && logos[0].height >= 32, label + ' minimum brand mark size');
          if (screenshotDir && (width === 320 || width === 1440)) {
            const pageName = path.split('/').filter(Boolean).join('-');
            await page.screenshot({ path: `${screenshotDir}/${pageName}-${colorScheme}-${width}.png`, fullPage: true });
          }

          const search = page.getByRole('button', { name: 'Search Skunkworks', exact: true });
          await search.click();
          await page.locator('#sk-search').waitFor({ state: 'visible' });
          await page.locator('#sk-search-input').fill('Licensing');
          assert.ok(await page.locator('#sk-search nav a:visible').count() > 0, label + ' search');
          await page.keyboard.press('Escape');
          await page.locator('#sk-search').waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.activeElement?.getAttribute('data-sk-open') === 'sk-search');
          assert.equal(await search.evaluate(el => getComputedStyle(el).outlineWidth), '3px', label + ' keyboard focus ring');

          if (width <= 900) {
            const menu = page.getByRole('button', { name: 'Open navigation', exact: true });
            await menu.click();
            await page.locator('#sk-navigation').waitFor({ state: 'visible' });
            await page.locator('#sk-navigation summary').filter({hasText:'Tools and resources'}).click();
            assert.ok(await page.locator('#sk-navigation a[href="/licensing/"]').isVisible(), label + ' drawer licensing link');
            await page.keyboard.press('Escape');
            await page.locator('#sk-navigation').waitFor({ state: 'hidden' });
            await page.waitForFunction(() => document.activeElement?.getAttribute('data-sk-open') === 'sk-navigation');
          }

          const theme = page.getByRole('button', { name: 'Switch colour theme', exact: true });
          await theme.click();
          assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme === 'light' ? 'dark' : 'light', label + ' theme switch');
          const switchedBg=colorScheme==='light'?'rgb(17, 17, 17)':'rgb(255, 255, 255)';
          assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),switchedBg,label+' explicit theme overrides system');
          assert.equal(await hero.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(17, 17, 17)',label+' fixed neutral inverse panel');
          await theme.click();
          assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme, label + ' theme restored');

          const accordion = page.locator('.lic-faq details').first();
          const summary = accordion.locator('summary');
          await summary.focus();
          await page.keyboard.press('Enter');
          assert.ok(await accordion.evaluate(el => el.open), label + ' FAQ keyboard open');
          await page.keyboard.press('Enter');
          assert.ok(!await accordion.evaluate(el => el.open), label + ' FAQ keyboard close');

          if (path !== '/licensing/') {
            const table = page.getByRole('region', { name: 'Vendor reference price comparison' });
            assert.equal(await table.getAttribute('tabindex'), '0', label + ' table keyboard access');
            if (width <= 560) {
              assert.ok(await table.evaluate(el => el.scrollWidth > el.clientWidth), label + ' local table overflow');
            }
          }
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), label + ' final horizontal overflow');
          assert.deepEqual(errors, [], label + ' runtime errors');
          await page.close();
          console.log('PASS ' + label);
        }
        const interactive = await context.newPage();
        await interactive.goto(base + '/interactive/', {waitUntil:'load'});
        const ixLabel=colorScheme+' '+width+' /interactive/';
        for(const selector of ['.ix-hero','.ix-cta']){
          const region=interactive.locator(selector).first();
          assert.equal(await region.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(17, 17, 17)',ixLabel+' '+selector+' background');
          assert.equal(await region.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)',ixLabel+' '+selector+' foreground');
        }
        const ixPrimary=interactive.locator('.ix-hero .ix-primary').first();
        assert.equal(await ixPrimary.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)',ixLabel+' action');
        assert.equal(await ixPrimary.evaluate(el=>getComputedStyle(el).color),'rgb(17, 17, 17)',ixLabel+' action foreground');
        assert.ok(await interactive.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),ixLabel+' horizontal overflow');
        await interactive.close();
        console.log('PASS '+ixLabel);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
