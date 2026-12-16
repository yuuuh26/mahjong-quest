import {build} from 'esbuild'
import {cpSync,readFileSync as read,writeFileSync as write,rmSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {deflateSync,crc32} from 'node:zlib'
const pkg=JSON.parse(read('package.json'))
rmSync('dist',{recursive:true,force:true})
cpSync('public','dist',{recursive:true})
await build({entryPoints:['src/app.js'],bundle:true,minify:true,target:'chrome100',outfile:'dist/app.js',define:{VERSION:JSON.stringify(pkg.version)}})
cpSync('node_modules/@kobalab/majiang-core/LICENSE','dist/license.txt')
function int(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(k,data){
 const body=Buffer.concat([Buffer.from(k),data])
 return Buffer.concat([int(data.length),body,int(crc32(body))])
}
for(const n of [192,512]){
 const pixels=[]
 for(let y=0;y<n;y++){
   pixels.push(0)
   for(let x=0;x<n;x++){
     const a=Math.abs(x/n-.5),b=Math.abs(y/n-.5),r=Math.hypot(a,b)
     const rect=Math.hypot(Math.max(0,a-.2),Math.max(0,b-.28))<.055
     const color=!rect?'0b4240':r<.052?'b73a23':r<.068?'fff8da':r<.11?'d54829':r<.126?'fff8da':r<.185?'087364':y/n>.79?'eab557':'fff7da'
     pixels.push(...Buffer.from(color,'hex'))
   }
 }
 write('dist/icon'+n+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(n),int(n),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(Buffer.from(pixels))),chunk('IEND',Buffer.alloc(0))]))
}
const paths=readdirSync('dist').sort(),hash=createHash('sha256')
for(const p of paths)hash.update(p).update(read('dist/'+p))
const id=hash.digest('hex').slice(0,16)
write('dist/sw.js',read('public/sw.js','utf8').replace('__HASH__',id).replace('__FILES__',JSON.stringify(paths.filter(p=>p!=='sw.js').map(p=>'./'+p))))
console.log(id,paths.reduce((sum,p)=>sum+read('dist/'+p).length,0),'bytes')
