import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

// This process never loads .env.local, Next.js or any Firebase SDK.
export const root=fileURLToPath(new URL('../reference/portal-prototype/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.ttf':'font/ttf'};
export function demoFile(raw){
  let url;try{url=new URL(raw,'http://localhost');}catch{return null;}
  if(url.pathname==='/'||url.pathname==='/portal'||url.pathname==='/portal/')return 'index.html';
  if(!url.pathname.startsWith('/portal/'))return null;
  let relative;try{relative=decodeURIComponent(url.pathname.slice(8));}catch{return null;}
  if(!['app.js','model.js','operations.js','operations-ui.js','acceptance.js','acceptance-ui.js','notifications.js','notifications-ui.js','styles.css'].includes(relative)&&!/^assets\/(?:inter\.ttf|jakarta\.ttf|logo-horizontal\.png|logo-icon\.png|qrcode\.js)$/.test(relative))return null;
  return relative;
}
export function server(){return createServer(async(req,res)=>{
  const relative=demoFile(req.url);
  if(!['GET','HEAD'].includes(req.method)||!relative){res.writeHead(404);res.end('Not found');return;}
  // Make relative scripts resolve under /portal/ from either entry URL.
  if(['/','/portal'].includes(new URL(req.url,'http://localhost').pathname)){res.writeHead(302,{Location:'/portal/'});res.end();return;}
  try{
    const bytes=await readFile(path.join(root,relative));
    res.writeHead(200,{'Content-Type':types[path.extname(relative)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(404);res.end('Not found');}
});}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4181),host=process.env.DEMO_HOST||'127.0.0.1';
  const app=server();app.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is in use. Stop the other portal server or set PORT=4182.`:error.message);process.exitCode=1;});
  app.listen(port,host,()=>console.log(`DriveJe interactive DEMO: http://${host}:${port}/portal\nFictional browser-local data. No Firebase, credentials, real payments or emails.\nChoose School admin / instructor in the header. Ctrl+C stops the demo.`));
}
