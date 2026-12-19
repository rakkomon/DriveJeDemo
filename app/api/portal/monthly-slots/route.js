import {handlePortal, json, readBody} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {listMonths, updateMonth} from '@/lib/server/commands/monthSlots';

export function GET(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, 'schoolAdmin');
    const selected = new URL(request.url).searchParams.get('month') || 'current';
    return json(await listMonths({db: services.db, actor, selected}));
  });
}

export function POST(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, 'schoolAdmin');
    return json(await updateMonth({db: services.db, actor, payload: await readBody(request)}));
  });
}
