import {handlePortal,json,readBody} from '@/lib/server/portalHttp';
import {requirePortalStaff} from '@/lib/server/portalAuth';
import {requireValue} from '@/lib/server/errors';
import {exportOverview,exportHistory,publishExportMapping,approveExport,generateExport,acknowledgeExport,checkTemplateHeaders,suggestProfileFromSample} from '@/lib/server/commands/exports';
import {xlsxFile,csvFile,pdfFile,CONTENT_TYPES,EXTENSIONS} from '@/lib/server/exportFiles';
export async function GET(request){return handlePortal(async services=>{const actor=await requirePortalStaff(request,services,'schoolAdmin'),url=new URL(request.url);
  return json(url.searchParams.get('history')?await exportHistory({db:services.db,actor}):await exportOverview({db:services.db,actor,cursor:url.searchParams.get('cursor')}));});}
export async function POST(request){return handlePortal(async services=>{const actor=await requirePortalStaff(request,services,'schoolAdmin'),body=await readBody(request),{action,...payload}=body,input={db:services.db,actor,payload};
  if(action==='mapping')return json(await publishExportMapping(input));
  if(action==='approve')return json(await approveExport(input));
  if(action==='acknowledge')return json(await acknowledgeExport(input));
  if(action==='headerCheck')return json(await checkTemplateHeaders(input));
  if(action==='suggest')return json(await suggestProfileFromSample(input));
  requireValue(action==='download','invalidRequest');
  const data=await generateExport({...input,id:payload.id}),stamp=new Date().toISOString().slice(0,10);
  const file=data.format==='csv'?csvFile(data):data.format==='pdf'?pdfFile({title:data.title,columns:data.columns,rows:data.rows}):Buffer.from(await xlsxFile(data));
  return new Response(file,{headers:{'Content-Type':CONTENT_TYPES[data.format],'Content-Disposition':`attachment; filename="driveje-learners-${stamp}.${EXTENSIONS[data.format]}"`,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});});}
