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
  if (!form || !button || !verification || !notice || !status || !summary) return;

  let widget;
  let lastFingerprint = '';
  let idempotencyKey = '';
  let deliveredFingerprint = '';
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.onload = () => {
    if (!window.turnstile) return;
    verification.hidden = false;
    widget = window.turnstile.render(verification, { sitekey: config.turnstileSiteKey, action: 'forms_intake' });
    notice.hidden = false;
    button.hidden = false;
  };
  script.onerror = () => { status.textContent = 'Online verification is unavailable. You can still use the email option.'; };
  document.head.append(script);

  button.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    document.querySelector('#preview-assessment').click();
    const token = window.turnstile.getResponse(widget);
    if (!token) { status.textContent = 'Complete the verification before sending.'; return; }
    const data = new FormData(form);
    const content = (summary.dataset?.intakeSummary || summary.textContent).split('\n').filter(line => !line.startsWith('Generated: ')).join('\n');
    if (content.length > 6000) { status.textContent = 'The assessment is too long to send online. Use the email option or shorten your notes.'; return; }
    const payload = {
      form_type: 'Microsoft 365 & Google Workspace',
      requester_name: String(data.get('contactName') || ''),
      email: String(data.get('email') || ''),
      organisation: String(data.get('company') || ''),
      subject: 'Cloud productivity assessment',
      summary: content,
      consent_to_contact: data.get('consent') !== null
    };
    const fingerprint = JSON.stringify(payload);
    if (fingerprint === deliveredFingerprint) { status.textContent = 'This assessment has already been received. Edit your answers to send a new assessment.'; return; }
    if (fingerprint !== lastFingerprint) { idempotencyKey = crypto.randomUUID(); lastFingerprint = fingerprint; }
    button.disabled = true;
    status.textContent = 'Sending your assessment…';
    try {
      const response = await fetch(origin + '/api/public/enquiries', {
        method: 'POST', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, idempotency_key: idempotencyKey, turnstile_token: token })
      });
      const result = await response.json();
      if (!response.ok || !result.reference) throw new Error('not confirmed');
      deliveredFingerprint = fingerprint;
      status.textContent = 'Assessment received. Reference: ' + result.reference + '. Please keep this reference.';
    } catch {
      status.textContent = 'We could not confirm receipt. Retry with the same details or use the email option.';
    } finally {
      window.turnstile.reset(widget);
      button.disabled = false;
    }
  });
})();
