(() => {
  const config = window.CLOUD_ASSESSMENT_INTAKE;
  if (!config?.enabled) return;
  let origin;
  try {
    const url = new URL(config.apiOrigin);
    if (url.protocol !== 'https:' || url.origin !== config.apiOrigin || !url.hostname.endsWith('.azurecontainerapps.io') || !config.turnstileSiteKey) return;
    origin = url.origin;
  } catch { return; }

  const form = document.querySelector('#cloud-assessment-form');
  const button = document.querySelector('#submit-online');
  const verification = document.querySelector('#online-verification');
  const status = document.querySelector('#online-status');
  const notice = document.querySelector('#online-notice');
  const summary = document.querySelector('#assessment-summary');
  const preview = document.querySelector('#preview-assessment');
  if (!form || !button || !verification || !notice || !status || !summary || !preview) return;

  const messages = window.CLOUD_ASSESSMENT_MESSAGES?.onlineIntake ?? {
    verificationUnavailable: 'Online verification is unavailable. You can still use the email option.',
    verificationRequired: 'Complete the verification before sending.',
    tooLong: 'The assessment is too long to send online. Use the email option or shorten your notes.',
    alreadyReceived: 'This assessment has already been received. Edit your answers to send a new assessment.',
    sending: 'Sending your assessment…',
    received: 'Assessment received. Reference: {reference}. Please keep this reference.',
    unconfirmed: 'We could not confirm receipt. Retry with the same details or use the email option.'
  };
  let widget;
  const attempts = new Map();
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.onerror = () => { status.textContent = messages.verificationUnavailable; };
  script.onload = () => {
    try {
      verification.hidden = false;
      widget = window.turnstile.render(verification, {
        sitekey: config.turnstileSiteKey,
        action: 'forms_intake',
        language: document.documentElement.lang.split('-')[0]
      });
      notice.hidden = false;
      button.hidden = false;
    } catch {
      verification.hidden = true;
      status.textContent = messages.verificationUnavailable;
    }
  };
  document.head.append(script);

  button.addEventListener('click', async () => {
    if (button.disabled || !form.reportValidity()) return;
    const data = new FormData(form);
    if (!data.has('consent')) return;
    preview.click();
    const content = summary.dataset.intakeSummary;
    if (!content) { status.textContent = messages.unconfirmed; return; }
    if (content.length > 6000) { status.textContent = messages.tooLong; return; }
    const payload = {
      form_type: 'Microsoft 365 & Google Workspace',
      requester_name: String(data.get('contactName') || ''),
      email: String(data.get('email') || ''),
      organisation: String(data.get('company') || ''),
      subject: 'Cloud productivity assessment',
      summary: content,
      consent_to_contact: true
    };
    const fingerprint = JSON.stringify(payload);
    let attempt = attempts.get(fingerprint);
    if (attempt?.received) { status.textContent = messages.alreadyReceived; return; }
    const token = window.turnstile.getResponse(widget);
    if (!token) { status.textContent = messages.verificationRequired; return; }
    if (!attempt) {
      attempt = { key: crypto.randomUUID(), received: false };
      attempts.set(fingerprint, attempt);
    }
    button.disabled = true;
    status.textContent = messages.sending;
    try {
      const response = await fetch(origin + '/api/public/enquiries', {
        method: 'POST', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, idempotency_key: attempt.key, turnstile_token: token })
      });
      const result = await response.json();
      if (!response.ok || typeof result.reference !== 'string' || !result.reference) throw new Error('not confirmed');
      attempt.received = true;
      status.textContent = messages.received.replace('{reference}', () => result.reference);
    } catch {
      status.textContent = messages.unconfirmed;
    } finally {
      button.disabled = false;
      window.turnstile.reset(widget);
    }
  });
})();
