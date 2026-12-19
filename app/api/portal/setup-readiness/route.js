import {handlePortal,json} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {setupReadiness} from '@/lib/server/commands/setupReadiness';
export async function GET(request){return handlePortal(async services=>json(await setupReadiness({db:services.db,actor:await requirePortalStaff(request,services,'schoolAdmin')})));}
