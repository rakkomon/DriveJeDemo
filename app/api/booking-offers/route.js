import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {identify} from '@/lib/server/portalAuth';
import {requireValue} from '@/lib/server/errors';
import {classOffer} from '@/lib/server/commands/classOffers';
export async function POST(request){return handlePortal(async services=>{
  const actor=await identify(request,services.auth),payload=await readBody(request);
  requireValue(['acceptOffer','rejectOffer'].includes(payload.action),'invalidRequest');
  return json(await classOffer({db:services.db,actor,payload,idempotencyKey:request.headers.get('idempotency-key')}));
});}
