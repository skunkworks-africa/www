// Production dependencies are only loaded after an explicitly enabled and
// configured request. Never fall back to a developer's interactive credentials.
export async function createRuntime(env,{loadModules=()=>Promise.all([import('@azure/identity'),import('@azure/data-tables')])}={}) {
  if(!/^https:\/\/[a-z0-9]{3,24}\.table\.core\.windows\.net$/i.test(env.BIB_TABLE_URL||'') || !/^[A-Za-z][A-Za-z0-9]{2,62}$/.test(env.BIB_TABLE_NAME||'')) throw new Error('Invalid table configuration');
  if(env.BIB_MANAGED_IDENTITY_CLIENT_ID && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(env.BIB_MANAGED_IDENTITY_CLIENT_ID)) throw new Error('Invalid managed identity');
  const [{ManagedIdentityCredential},{TableClient}]=await loadModules();
  const credential=env.BIB_MANAGED_IDENTITY_CLIENT_ID ? new ManagedIdentityCredential(env.BIB_MANAGED_IDENTITY_CLIENT_ID) : new ManagedIdentityCredential();
  const table=new TableClient(env.BIB_TABLE_URL,env.BIB_TABLE_NAME,credential);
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
  return {journal,tokenProvider:async()=>{const t=await credential.getToken('https://graph.microsoft.com/.default');return t?.token;}};
}
