(() => {
  'use strict';

  const form = document.querySelector('#enquiry-form');
  const packageSelect = document.querySelector('#package');
  const status = document.querySelector('#platform-status');
  const selectionCount = document.querySelector('[data-selection-count]');
  if (!form || !packageSelect || !status) return;

  const checkboxes = new Map(Array.from(form.querySelectorAll('input[name="services"]'), input => [input.value, input]));
  const choices = Array.from(document.querySelectorAll('[data-service-choice]'));
  const filters = Array.from(document.querySelectorAll('[data-platform-filter]'));
  const cards = Array.from(document.querySelectorAll('.bib-platform-card'));
  const essentials = document.querySelector('#platform-essentials');

  function syncChoices() {
    for (const button of choices) {
      const service = button.dataset.serviceChoice;
      const checkbox = checkboxes.get(service);
      if (!checkbox) continue;
      button.disabled = false;
      button.setAttribute('aria-pressed', String(checkbox.checked));
      // Keep the visible and accessible service name stable; aria-pressed conveys selection.
      button.setAttribute('aria-label', service);
      button.querySelector('.bib-choice-mark').textContent = checkbox.checked ? '✓' : '+';
    }
    const count = Array.from(checkboxes.values()).filter(input => input.checked).length;
    selectionCount.textContent = count ? `${count} ${count === 1 ? 'service' : 'services'} selected` : 'Your choices, your box';
  }

  for (const button of choices) {
    const checkbox = checkboxes.get(button.dataset.serviceChoice);
    if (!checkbox) continue;
    button.addEventListener('click', () => {
      checkbox.checked = !checkbox.checked;
      if (checkbox.checked && !packageSelect.value) {
        packageSelect.value = 'custom';
        packageSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      status.textContent = `${checkbox.value} ${checkbox.checked ? 'added to' : 'removed from'} your enquiry.`;
    });
  }
  form.addEventListener('change', syncChoices);
  form.addEventListener('reset', () => {
    // The browser restores form defaults after dispatching the reset event.
    queueMicrotask(syncChoices);
  });

  for (const button of filters) {
    button.addEventListener('click', () => {
      const category = button.dataset.platformFilter;
      for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button));
      for (const card of cards) {
        card.hidden = category !== 'all' && !card.dataset.platformCategories.split(/\s+/).includes(category);
      }
      essentials.hidden = !Array.from(essentials.querySelectorAll('.bib-platform-card')).some(card => !card.hidden);
      const count = cards.filter(card => !card.hidden).length;
      status.textContent = `${count} ${count === 1 ? 'option' : 'options'}: ${button.textContent.trim()}. Your choices are kept.`;
    });
  }
  document.querySelector('[data-platform-filters]').hidden = false;
  syncChoices();
})();
