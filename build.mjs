import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8')
const dev=process.argv.includes('--dev')
const out=await build({absWorkingDir:process.cwd(),entryPoints:['src/main.js'],bundle:true,format:'iife',define:{__DEV__:String(dev)},target:['safari15','chrome96'],minify:true,write:false,legalComments:'inline'})
let html=read('src/page.html').replace('/*styles*/',()=>read('src/style.css')).replace('/*bundle*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
if(process.argv.includes('--single')){
  for(const [name,type] of Object.entries({'cover.webp':'image/webp','anton.woff2':'font/woff2','barlow.woff2':'font/woff2','space.woff2':'font/woff2','icon.svg':'image/svg+xml'})){
    const src='art/'+name
    html=html.replaceAll('url('+src+')','url(data:'+type+';base64,'+fs.readFileSync(src).toString('base64')+')')
      .replaceAll('href="'+src+'"','href="data:'+type+';base64,'+fs.readFileSync(src).toString('base64')+'"')
  }
  html=html.replace('</body>',()=>'<template id="credits">'+read('NOTICES.txt').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
}
fs.writeFileSync(process.argv.find(a=>a.endsWith('.html'))||(dev?'dev.html':'index.html'),html)

