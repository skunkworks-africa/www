import { checklist } from './model.mjs';
import {readResellerMarket,resellerMarketForCountry,resellerEnquiryHref} from './market-context.mjs';
const form = document.querySelector('#application');
const list = document.querySelector('#checklist');
const review = document.querySelector('#review');
const reviewButton = document.querySelector('#application-review');
const marketContext = document.querySelector('#reseller-market-context');
const salesEnquiry = document.querySelector('#reseller-sales-enquiry');
const data = () => Object.fromEntries(new FormData(form));
function update() {
  const fields = data();
  form.elements.registration.required = fields.businessType === 'company';
  document.querySelector('#registration-label').hidden = fields.businessType !== 'company';
  if (fields.businessType !== 'company') form.elements.registration.value = '';
  list.replaceChildren(...checklist(fields).map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
  const market = resellerMarketForCountry(fields.country);
  const context = market
    ? 'Reseller programme interest: '+market.country+' ('+market.countryCode+'). Confirm or change your business country; eligibility is subject to review.'
    : 'Choose or edit your business country code. Programme eligibility is subject to review.';
  if (marketContext.textContent !== context) marketContext.textContent = context;
  salesEnquiry.href = resellerEnquiryHref(fields.country);
  salesEnquiry.textContent = market ? 'Email Sales about the reseller programme in '+market.country : 'Contact Sales about the reseller programme';
  review.hidden = true;
}
form.addEventListener('input', update);
form.addEventListener('reset', () => setTimeout(update, 0));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const summary = document.querySelector('#summary'); summary.replaceChildren();
  for (const [key, value] of Object.entries(data())) {
    const control = form.elements.namedItem(key);
    const dt = document.createElement('dt'); dt.textContent = control.closest('label').childNodes[0].textContent.trim();
    const dd = document.createElement('dd'); dd.textContent = control.type === 'checkbox' ? 'Confirmed' : value || 'Not provided';
    summary.append(dt, dd);
  }
  review.hidden = false; review.focus();
});
// Apply only the public market context once. User edits and Clear details take precedence.
const initialMarket = readResellerMarket(window.location.search);
if (initialMarket) {
  form.elements.country.value = initialMarket.countryCode;
  form.elements.source.value = 'website';
}
update();
// Keep native submission unavailable if JavaScript or an imported module fails to load.
reviewButton.disabled = false;
