import {requireValue} from '@/lib/server/errors';
import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {placeIntake,recordMilestone,pipelineOverview,reconcileIntakes,recordLdl,logHours,markAttendance,classAttendance} from '@/lib/server/commands/pipeline';
export async function GET(request){return handlePortal(async services=>{const actor=await requirePortalStaff(request,services,'schoolAdmin'),classId=new URL(request.url).searchParams.get('attendance');return json(classId?await classAttendance({db:services.db,actor,classId}):await pipelineOverview({db:services.db,actor}));});}
export async function POST(request){return handlePortal(async services=>{const actor=await requirePortalStaff(request,services,'schoolAdmin'),body=await readBody(request),input={db:services.db,actor},key=request.headers.get('idempotency-key');
  if(body.action==='reconcile')return json(await reconcileIntakes(input));
  if(body.action==='move')return json(await placeIntake({...input,id:body.id,classId:body.classId,reasonCode:body.reasonCode,evidenceRef:body.evidenceRef}));
  if(body.action==='attendance')return json(await markAttendance({...input,payload:{classId:body.classId,entries:body.entries}}));
  const {action,...payload}=body;
  if(action==='ldl')return json(await recordLdl({...input,payload,idempotencyKey:key}));
  if(action==='hours')return json(await logHours({...input,payload,idempotencyKey:key}));
  requireValue(action==='milestone','invalidRequest');return json(await recordMilestone({...input,payload,idempotencyKey:key}));});}
