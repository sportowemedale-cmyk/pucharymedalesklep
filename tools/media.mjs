import {mkdir,readdir,rename,stat} from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
const root=process.env.MEDIA_DIR||'.cache/media'
const entries=(await readdir('public/produkty')).filter(n=>n.endsWith('.webp'))
const limit=Number(process.env.MEDIA_LIMIT||entries.length)
const jobs=entries.slice(0,limit)
await mkdir(root,{recursive:true})
async function worker(){
 for(let name=jobs.shift();name;name=jobs.shift()){
  const source='public/produkty/'+name
  const to=path.join(root,name.replace('.webp','.avif'))
  const prev=await stat(to).catch(()=>null)
  if(prev&&prev.mtimeMs>(await stat(source)).mtimeMs)continue
  await sharp(source).avif({quality:72,effort:3}).toFile(to+'.tmp')
  await rename(to+'.tmp',to)
 }
}
await Promise.all([worker(),worker()])
console.log(Math.min(entries.length,limit),'zdjęć AVIF w',root)
