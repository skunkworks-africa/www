(() => {
  const explorer = document.querySelector('[data-capability-explorer]');
  if (!explorer) return;

  const scene = explorer.querySelector('[data-capability-scene]');
  const detailKicker = explorer.querySelector('[data-capability-kicker]');
  const detailTitle = explorer.querySelector('[data-capability-title]');
  const detailCopy = explorer.querySelector('[data-capability-copy]');
  const detailAction = explorer.querySelector('[data-capability-action]');
  const status = explorer.querySelector('[data-capability-status]');
  const nodes = [...explorer.querySelectorAll('[data-capability-node]')];
  const previous = explorer.querySelector('[data-capability-previous]');
  const next = explorer.querySelector('[data-capability-next]');
  const reset = explorer.querySelector('[data-capability-reset]');

  const capabilities = {
    overview: {
      kicker: 'One connected system',
      title: 'Choose the capability that moves you forward.',
      copy: 'Explore products and licensing, solution delivery, or practical learning. Each layer connects to a clear next step.',
      action: 'Explore solutions',
      href: '#solutions'
    },
    products: {
      kicker: 'Products, store & licensing',
      title: 'Choose technology and licensing with a clear route to purchase.',
      copy: 'Explore technology, subscriptions and licensing routes that fit the way your organisation works today, then purchase through the Skunkworks Store when you are ready.',
      action: 'Browse technology',
      href: 'https://store.skunkworks.africa/'
    },
    solutions: {
      kicker: 'Solutions & delivery',
      title: 'Turn a priority into an operational change.',
      copy: 'Plan the architecture, delivery and support that moves a business objective from intention to a working capability.',
      action: 'Plan a solution',
      href: '#contact'
    },
    academy: {
      kicker: 'Academy & certification',
      title: 'Build knowledge, confidence and recognised capability.',
      copy: 'Give your people practical learning pathways that help them use, manage and improve the technology behind your next move.',
      action: 'Open Academy',
      href: 'https://www.skunkworksacademy.com/'
    }
  };

  const selectable = ['products', 'solutions', 'academy'];
  let selected = 'overview';

  const normaliseKey = (key) => selectable.includes(key) ? key : 'overview';

  const updateUrl = (key) => {
    const url = new URL(window.location.href);
    if (key === 'overview') url.searchParams.delete('capability');
    else url.searchParams.set('capability', key);
    window.history.replaceState({}, '', url);
  };

  const select = (key, options = {}) => {
    const { announce = true, persist = true } = options;
    selected = normaliseKey(key);
    const item = capabilities[selected];

    explorer.dataset.active = selected;

    nodes.forEach((node) => {
      const isSelected = node.dataset.capabilityNode === selected;
      node.setAttribute('aria-pressed', String(isSelected));
    });

    detailKicker.textContent = item.kicker;
    detailTitle.textContent = item.title;
    detailCopy.textContent = item.copy;
    detailAction.textContent = item.action;
    detailAction.href = item.href;

    if (announce) status.textContent = selected === 'overview'
      ? 'Showing the capability map overview.'
      : `Showing ${item.kicker}. ${item.title}`;

    if (persist) updateUrl(selected);
    explorer.dispatchEvent(new CustomEvent('capabilitychange', { detail: { key: selected } }));
  };

  const moveSelection = (direction, fromKey = selected) => {
    const current = selectable.indexOf(fromKey);
    const nextIndex = current < 0
      ? (direction > 0 ? 0 : selectable.length - 1)
      : (current + direction + selectable.length) % selectable.length;
    const key = selectable[nextIndex];
    select(key);
    explorer.querySelector(`[data-capability-node="${key}"]`)?.focus();
  };

  nodes.forEach((node) => {
    node.addEventListener('click', () => select(node.dataset.capabilityNode));
  });

  previous?.addEventListener('click', () => moveSelection(-1));
  next?.addEventListener('click', () => moveSelection(1));
  reset?.addEventListener('click', () => {
    select('overview');
    explorer.dispatchEvent(new Event('capabilityreset'));
    scene?.focus();
  });

  scene?.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      moveSelection(['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1, event.target.closest('[data-capability-node]')?.dataset.capabilityNode || selected);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      reset?.click();
    }
  });

  const initial = new URL(window.location.href).searchParams.get('capability');
  select(initial, { announce: false, persist: false });
})();
