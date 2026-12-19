import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {classOffer} from '@/lib/server/commands/classOffers';
export async function POST(request){return handlePortal(async services=>{
  const actor=await requirePortalStaff(request,services,'schoolAdmin');
  return json(await classOffer({db:services.db,actor,payload:await readBody(request),idempotencyKey:request.headers.get('idempotency-key')}));
});}
