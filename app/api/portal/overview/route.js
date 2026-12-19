import {handlePortal, json} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {portalOverview} from '@/lib/server/commands/overview';
import {listMonths} from '@/lib/server/commands/monthSlots';

export function GET(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, 'schoolAdmin');
    const context = {db: services.db, actor, now: new Date()};
    const [overview, {months}] = await Promise.all([portalOverview(context), listMonths(context)]);
    return json({...overview, months});
  });
}
