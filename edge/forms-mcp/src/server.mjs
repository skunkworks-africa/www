import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import { pathToFileURL } from 'node:url';

const FORM_TYPES = ['Dynamics training & software licensing', 'Microsoft 365 & Google Workspace', 'Technology cost assessment', 'Business in a Box', 'Sales agent onboarding', 'IBM training', 'Other enquiry'];
const intakeFields = {
  form_type: z.enum(FORM_TYPES),
  requester_name: z.string().trim().min(1).max(120),
  email: z.string().email().max(254),
  organisation: z.string().trim().max(160).optional(),
  subject: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(6000).optional(),
  consent_to_contact: z.literal(true),
  idempotency_key: z.string().regex(/^[A-Za-z0-9._:-]{16,128}$/)
};
const submissionSchema = z.object(intakeFields).strict();
const publicSchema = submissionSchema.extend({ turnstile_token: z.string().min(10).max(2048) }).strict();

export function createApp({ env = process.env, fetcher = fetch, verifyToken } = {}) {
  const app = express();
  let signingKeys;
  app.disable('x-powered-by');
  // Azure Container Apps ingress is the single trusted reverse-proxy hop.
  if (env.TRUST_AZURE_PROXY === 'true') app.set('trust proxy', 1);
  const mcpRateLimit = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false });
  const intakeRateLimit = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });
  app.use(express.json({ limit: '16kb', strict: true }));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.get('/health/live', (_req, res) => res.json({ status: 'ok' }));
  app.get('/.well-known/oauth-protected-resource/mcp', (_req, res) => {
    try {
      const resource = new URL(env.MCP_RESOURCE_URL);
      if (resource.protocol !== 'https:' || resource.pathname !== '/mcp' || resource.search || resource.hash || resource.username || resource.password || !/^[0-9a-f-]{36}$/i.test(env.ENTRA_TENANT_ID || '')) throw new Error('invalid configuration');
      res.json({ resource: resource.href, authorization_servers: [`https://login.microsoftonline.com/${env.ENTRA_TENANT_ID}/v2.0`], bearer_methods_supported: ['header'], scopes_supported: ['Forms.Submit'] });
    } catch { res.status(503).json({ error: 'Service unavailable' }); }
  });
  app.get('/health/ready', (_req, res) => {
    const keys = ['ENTRA_TENANT_ID', 'ENTRA_AUDIENCE', 'ENTRA_ALLOWED_USER_IDS', 'MCP_RESOURCE_URL', 'FORMS_INTAKE_KEY', 'SITES_ACCESS_TOKEN'];
    const ready = keys.every(key => Boolean(env[key]));
    res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not-ready' });
  });

  async function forwardSubmission(input) {
    const { idempotency_key, ...body } = input;
    if (!env.FORMS_INTAKE_KEY || !env.SITES_ACCESS_TOKEN) throw new Error('intake unavailable');
    const upstream = await fetcher('https://forms.skunkworks.africa/api/intake', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.FORMS_INTAKE_KEY}`, 'OAI-Sites-Authorization': `Bearer ${env.SITES_ACCESS_TOKEN}`, 'Idempotency-Key': idempotency_key },
      body: JSON.stringify(body)
    });
    if (!upstream.ok) return { error: upstream.status === 409 ? 'conflict' : 'unavailable' };
    const result = await upstream.json();
    if (typeof result.reference !== 'string' || typeof result.duplicate !== 'boolean') throw new Error('invalid response');
    return { reference: result.reference, duplicate: result.duplicate };
  }

  const publicOrigins = new Set(['https://skunkworks.africa', 'https://www.skunkworks.africa']);
  app.options('/api/public/enquiries', (req, res) => {
    const origin = req.get('origin');
    if (!publicOrigins.has(origin)) return res.sendStatus(403);
    res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' });
    res.sendStatus(204);
  });
  app.post('/api/public/enquiries', intakeRateLimit, async (req, res) => {
    const origin = req.get('origin');
    if (!publicOrigins.has(origin)) return res.status(403).json({ error: 'Origin not allowed' });
    res.set({ 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
    const allowedTypes = String(env.PUBLIC_FORM_TYPES || '').split('|').filter(Boolean);
    if (env.PUBLIC_INTAKE_ENABLED !== 'true' || !env.TURNSTILE_SECRET || !env.FORMS_INTAKE_KEY || !env.SITES_ACCESS_TOKEN || !allowedTypes.length) return res.status(503).json({ error: 'Submission service unavailable' });
    const parsed = publicSchema.safeParse(req.body);
    if (!parsed.success || !allowedTypes.includes(parsed.data.form_type)) return res.status(400).json({ error: 'Check the submission details and consent' });
    const { turnstile_token, ...submission } = parsed.data;
    try {
      const check = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: turnstile_token })
      });
      const result = await check.json();
      if (!check.ok || !result.success || !['skunkworks.africa', 'www.skunkworks.africa'].includes(result.hostname) || result.action !== 'forms_intake') return res.status(403).json({ error: 'Verification failed' });
      const saved = await forwardSubmission(submission);
      if (saved.error) return res.status(saved.error === 'conflict' ? 409 : 503).json({ error: saved.error === 'conflict' ? 'Submission key already used' : 'Submission service unavailable' });
      res.status(saved.duplicate ? 200 : 201).json(saved);
    } catch { res.status(503).json({ error: 'Submission service unavailable' }); }
  });

  async function authenticate(req, res, next) {
    try {
      const tenant = env.ENTRA_TENANT_ID;
      const audience = env.ENTRA_AUDIENCE;
      const allowedUsers = new Set(String(env.ENTRA_ALLOWED_USER_IDS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean));
      if (!/^[0-9a-f-]{36}$/i.test(tenant || '') || !audience || !allowedUsers.size) return res.status(503).json({ error: 'Service unavailable' });
      const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')?.[1];
      if (!token) {
        try {
          const resource = new URL(env.MCP_RESOURCE_URL);
          if (resource.protocol === 'https:' && resource.pathname === '/mcp' && !resource.search && !resource.hash && !resource.username && !resource.password) res.set('WWW-Authenticate', `Bearer resource_metadata="${resource.origin}/.well-known/oauth-protected-resource/mcp"`);
        } catch { /* Keep the endpoint closed when its public URL is missing. */ }
        return res.status(401).json({ error: 'Authentication required' });
      }
      const issuer = `https://login.microsoftonline.com/${tenant}/v2.0`;
      if (!verifyToken && !signingKeys) signingKeys = createRemoteJWKSet(new URL(`https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`));
      const verify = verifyToken || (async value => jwtVerify(value, signingKeys, { issuer, audience }));
      const { payload } = await verify(token);
      if (payload.tid !== tenant || !payload.exp || !allowedUsers.has(String(payload.oid || '').toLowerCase()) || !String(payload.scp || '').split(' ').includes('Forms.Submit')) return res.status(403).json({ error: 'Authorised Forms.Submit access required' });
      next();
    } catch {
      try {
        const resource = new URL(env.MCP_RESOURCE_URL);
        if (resource.protocol === 'https:' && resource.pathname === '/mcp' && !resource.search && !resource.hash && !resource.username && !resource.password) res.set('WWW-Authenticate', `Bearer error="invalid_token", resource_metadata="${resource.origin}/.well-known/oauth-protected-resource/mcp"`);
      } catch { /* Keep the endpoint closed when its public URL is missing. */ }
      res.status(401).json({ error: 'Invalid access token' });
    }
  }

  app.post('/mcp', mcpRateLimit, authenticate, async (req, res) => {
    const server = new McpServer({ name: 'skunkworks-forms', version: '0.1.0' });
    server.registerTool('submit_form_enquiry', {
      description: 'Submit a consented enquiry to the Skunkworks Forms operations workspace. Use the same idempotency key for retries.',
      inputSchema: intakeFields
    }, async input => {
      const submission = submissionSchema.parse(input);
      try {
        const result = await forwardSubmission(submission);
        if (result.error) return { isError: true, content: [{ type: 'text', text: result.error === 'conflict' ? 'The idempotency key was already used for different details.' : 'Forms intake is unavailable.' }] };
        return { content: [{ type: 'text', text: JSON.stringify(result) }] };
      } catch { return { isError: true, content: [{ type: 'text', text: 'Forms intake is unavailable. Retry with the same idempotency key.' }] }; }
    });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => { void transport.close(); void server.close(); });
    try { await server.connect(transport); await transport.handleRequest(req, res, req.body); }
    catch { if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' }); }
  });
  app.all('/mcp', (_req, res) => res.status(405).set('Allow', 'POST').end());
  app.use((err, _req, res, _next) => res.status(err.status === 413 ? 413 : 400).json({ error: 'Invalid request' }));
  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
