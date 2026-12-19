import {handlePortal,json} from '@/lib/server/portalHttp';
import {bookingAvailability} from '@/lib/server/commands/schedule';
// GET /api/booking-availability?school=<id>: the availability options a learner may choose (from opening hours only).
export async function GET(request){return handlePortal(async services=>json(await bookingAvailability({db:services.db,schoolId:new URL(request.url).searchParams.get('school')})));}
