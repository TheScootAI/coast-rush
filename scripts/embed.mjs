import {readFileSync as read,readdirSync,writeFileSync} from 'node:fs';
const types={mp3:'audio/mpeg',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',woff:'font/woff',webp:'image/webp',txt:'text/plain'};
const bundle={};
for(const file of readdirSync('docs')){
  const type=types[file.split('.').pop()];
  if(type)bundle['/'+file]=[type,read('docs/'+file,'base64')];
}
writeFileSync('dist/server/index.js',read('docs/engine.js','utf8')+'\nconst assets='+JSON.stringify(bundle)+';\n'+read('worker/index.js','utf8'))
