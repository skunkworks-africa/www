// Graph's sendMail endpoint has no documented idempotency key. A durable
// journal must claim a request before dispatch, and uncertain outcomes are
// deliberately never resent automatically.
const MAILBOX='sales@skunkworks.africa';
export async function sendToSales({reference,key,replyTo,text,tokenProvider,fetcher=fetch}) {
  const token=await tokenProvider();
  if(typeof token!=='string'||!token) throw new Error('Managed identity token unavailable');
  const response=await fetcher(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(MAILBOX)}/sendMail`,{
    method:'POST',
    headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','client-request-id':key},
    body:JSON.stringify({message:{subject:`Business in a Box enquiry — ${reference}`,body:{contentType:'Text',content:text},toRecipients:[{emailAddress:{address:MAILBOX}}],replyTo:[{emailAddress:{address:replyTo}}]}}),
    redirect:'error'
  });
  return response.status === 202;
}
