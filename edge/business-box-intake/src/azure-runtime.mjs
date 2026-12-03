// Storage uses the Digital-hosted user-assigned identity. Graph uses a
// federated application token issued by the Africa mailbox's tenant.
// Never fall back to a developer's interactive credentials.
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOURNAL_PARTITION = 'business-box';
const DAY_MS = 24 * 60 * 60 * 1000;

export async function createRuntime(env,{loadModules=()=>Promise.all([import('@azure/identity'),import('@azure/data-tables')])}={}) {
  if(!/^https:\/\/[a-z0-9]{3,24}\.table\.core\.windows\.net$/i.test(env.BIB_TABLE_URL||'') || !/^[A-Za-z][A-Za-z0-9]{2,62}$/.test(env.BIB_TABLE_NAME||'')) throw new Error('Invalid table configuration');
  if(!GUID.test(env.BIB_MANAGED_IDENTITY_CLIENT_ID||'')) throw new Error('A user-assigned managed identity is required');
  if(!GUID.test(env.BIB_MAIL_TENANT_ID||'') || !GUID.test(env.BIB_MAIL_APP_CLIENT_ID||'')) throw new Error('Invalid federated mail application configuration');
  const [{ManagedIdentityCredential,ClientAssertionCredential},{TableClient}]=await loadModules();
  const identity=new ManagedIdentityCredential({clientId:env.BIB_MANAGED_IDENTITY_CLIENT_ID});
  const mailCredential=new ClientAssertionCredential(env.BIB_MAIL_TENANT_ID,env.BIB_MAIL_APP_CLIENT_ID,async()=>{
    const token=await identity.getToken('api://AzureADTokenExchange/.default');
    if(!token?.token) throw new Error('Managed identity assertion unavailable');
    return token.token;
  });
  const table=new TableClient(env.BIB_TABLE_URL,env.BIB_TABLE_NAME,identity);
  const journal={
    async claim(key,digest,reference) {
      try { await table.createEntity({partitionKey:JOURNAL_PARTITION,rowKey:key,digest,reference,state:'dispatching',createdAt:new Date().toISOString()}); return 'new'; }
      catch(error) {
        if(error.statusCode!==409) throw error;
        const existing=await table.getEntity(JOURNAL_PARTITION,key);
        if(existing.digest!==digest) return 'conflict';
        return existing.state==='accepted' ? 'accepted' : 'uncertain';
      }
    },
    async accepted(key) { await table.updateEntity({partitionKey:JOURNAL_PARTITION,rowKey:key,state:'accepted'},'Merge'); },
    async expire(retentionDays, now = Date.now()) {
      if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 365) {
        throw new Error('Journal retention must be between 1 and 365 days');
      }
      const cutoff = new Date(now - retentionDays * DAY_MS).toISOString();
      const entities = table.listEntities({queryOptions: {
        filter: `PartitionKey eq '${JOURNAL_PARTITION}' and createdAt lt '${cutoff}'`,
        select: ['PartitionKey', 'RowKey', 'createdAt']
      }});
      let deleted = 0;
      for await (const entity of entities) {
        if (entity.partitionKey !== JOURNAL_PARTITION || !GUID.test(entity.rowKey) || !entity.etag) continue;
        const createdAt = Date.parse(entity.createdAt);
        if (!Number.isFinite(createdAt) || new Date(createdAt).toISOString() !== entity.createdAt || entity.createdAt >= cutoff) continue;
        try {
          await table.deleteEntity(JOURNAL_PARTITION, entity.rowKey, {etag: entity.etag});
          deleted += 1;
        } catch (error) {
          if (error.statusCode !== 404 && error.statusCode !== 412) throw error;
        }
      }
      return deleted;
    }
  };
  return {journal,tokenProvider:async()=>{
    const token=await mailCredential.getToken('https://graph.microsoft.com/.default');
    if(!token?.token) throw new Error('Mail application token unavailable');
    return token.token;
  }};
}
