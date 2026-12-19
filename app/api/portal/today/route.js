import {handlePortal,json} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {todayAtSchool} from '@/lib/server/commands/today';
// Admin and office (both use the schoolAdmin role); instructors are refused. Read-only.
export async function GET(request){return handlePortal(async services=>json(await todayAtSchool({db:services.db,actor:await requirePortalStaff(request,services,'schoolAdmin')})));}
