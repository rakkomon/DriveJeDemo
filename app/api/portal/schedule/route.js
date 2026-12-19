import {handlePortal,json} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {scheduleClass,scheduleWeek} from '@/lib/server/commands/schedule';
// Admin and office (both use the schoolAdmin role); instructors are refused. Read-only.
// ?week=YYYY-MM-DD gives that week's calendar; ?class=<classId> gives who is in one class.
export async function GET(request){return handlePortal(async services=>{const actor=await requirePortalStaff(request,services,'schoolAdmin'),params=new URL(request.url).searchParams,classId=params.get('class');return json(classId!==null?await scheduleClass({db:services.db,actor,classId}):await scheduleWeek({db:services.db,actor,weekStart:params.get('week')||null}));});}
