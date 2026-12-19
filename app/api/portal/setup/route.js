import { handlePortal, json, readBody } from '@/lib/server/portalHttp';
import { requirePortalStaff } from '@/lib/server/portalAuth';
import { saveSetup, listSetup, generateClasses,updateClass } from '@/lib/server/commands/setup';
export async function GET(request) {
  return handlePortal(async services=>{
    const actor=await requirePortalStaff(request,services,'schoolAdmin');
    const params=new URL(request.url).searchParams;
    return json(await listSetup({db:services.db,actor,kind:params.get('kind'),cursor:params.get('cursor')}));
  });
}
export async function POST(request) {
  return handlePortal(async services=>{
    const actor=await requirePortalStaff(request,services,'schoolAdmin'), body=await readBody(request);
    if(body.kind==='classUpdate')return json(await updateClass({db:services.db,actor,payload:body.data}));
    return json(body.kind==='classes'?await generateClasses({db:services.db,actor,payload:body.data}):await saveSetup({db:services.db,actor,payload:body,idempotencyKey:request.headers.get('idempotency-key')}));
  });
}
