// Storage uses the Digital-hosted user-assigned identity. Graph uses a
// federated application token issued by the Africa mailbox's tenant.
// Never fall back to a developer's interactive credentials.
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
      try { await table.createEntity({partitionKey:'business-box',rowKey:key,digest,reference,state:'dispatching',createdAt:new Date().toISOString()}); return 'new'; }
      catch(error) {
        if(error.statusCode!==409) throw error;
        const existing=await table.getEntity('business-box',key);
        if(existing.digest!==digest) return 'conflict';
        return existing.state==='accepted' ? 'accepted' : 'uncertain';
      }
    },
    async accepted(key) { await table.updateEntity({partitionKey:'business-box',rowKey:key,state:'accepted'},'Merge'); }
  };
  return {journal,tokenProvider:async()=>{
    const token=await mailCredential.getToken('https://graph.microsoft.com/.default');
    if(!token?.token) throw new Error('Mail application token unavailable');
    return token.token;
  }};
}
