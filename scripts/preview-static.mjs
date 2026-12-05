import {createServer} from 'node:http';
import {createReadStream,existsSync,statSync} from 'node:fs';
import {resolve,extname,join,sep} from 'node:path';
const root=resolve('out');
const port=Number(process.env.PORT||8794);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.txt':'text/plain','.xml':'application/xml','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
if(!existsSync(join(root,'index.html'))) throw Error('Run npm run build first.');
const server=createServer((req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const url=new URL(req.url,'http://localhost');
    const path=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(path!==root&&!path.startsWith(root+sep)){res.writeHead(400);res.end();return;}
    const candidates=url.pathname.endsWith('/')?[join(path,'index.html')]:[path,path+'.html',join(path,'index.html')];
    const usable=candidates.find(x=>existsSync(x)&&statSync(x).isFile());
    const output=usable||join(root,'404.html');
    res.writeHead(usable?200:404,{'Content-Type':mime[extname(output)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else createReadStream(output).pipe(res);
  }catch{res.writeHead(400);res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('Static preview: http://127.0.0.1:'+port+'/labs'));
