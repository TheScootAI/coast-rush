import {createServer} from 'node:http';
import worker from '../dist/server/index.js';
import {memoryDB} from './db.mjs';
const DB=memoryDB();
const port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||4173;
createServer(async (req,res)=>{
 let body='';for await(const piece of req)body+=piece;
 const reply=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined}),{DB});
 res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()));
}).listen(port,'0.0.0.0',()=>console.log('Ready on '+port));
