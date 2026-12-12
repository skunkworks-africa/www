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
  let drag = null;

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
  };

  const moveSelection = (direction) => {
    const current = selectable.indexOf(selected);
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
    explorer.style.setProperty('--scene-x', '0deg');
    explorer.style.setProperty('--scene-y', '0deg');
    scene?.focus();
  });

  scene?.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.target.closest('button, a')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    scene.setPointerCapture(event.pointerId);
  });
  scene?.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = Math.max(-8, Math.min(8, (drag.y - event.clientY) / 14));
    const y = Math.max(-12, Math.min(12, (event.clientX - drag.x) / 14));
    explorer.style.setProperty('--scene-x', `${x}deg`);
    explorer.style.setProperty('--scene-y', `${y}deg`);
  });
  const stopDrag = (event) => {
    if (drag?.id === event.pointerId) drag = null;
  };
  scene?.addEventListener('pointerup', stopDrag);
  scene?.addEventListener('pointercancel', stopDrag);

  const initial = new URL(window.location.href).searchParams.get('capability');
  select(initial, { announce: false, persist: false });
})();
