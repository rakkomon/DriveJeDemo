import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {paymentOverview,recordPayment} from '@/lib/server/commands/payments';
export async function GET(request){return handlePortal(async services=>json(await paymentOverview({db:services.db,actor:await requirePortalStaff(request,services,'schoolAdmin'),cursor:new URL(request.url).searchParams.get('cursor')})));}
export async function POST(request){return handlePortal(async services=>json(await recordPayment({db:services.db,actor:await requirePortalStaff(request,services,'schoolAdmin'),payload:await readBody(request),idempotencyKey:request.headers.get('idempotency-key')})));}
