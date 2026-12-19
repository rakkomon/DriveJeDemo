import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {identify} from '@/lib/server/portalAuth';
import {readRegistration,saveRegistration} from '@/lib/server/commands/registration';
export async function GET(request){return handlePortal(async({db,auth})=>json(await readRegistration({db,actor:await identify(request,auth),id:new URL(request.url).searchParams.get('id')})));}
export async function POST(request){return handlePortal(async({db,auth})=>json(await saveRegistration({db,actor:await identify(request,auth),payload:await readBody(request),idempotencyKey:request.headers.get('idempotency-key')})));}
