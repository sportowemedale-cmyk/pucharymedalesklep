import {Client} from 'basic-ftp'
import {Writable} from 'node:stream'
import {files,parseFeed,type Files} from './partner'

export const configured=()=>!!process.env.TRYUMF_USER&&!!process.env.TRYUMF_PASS
export async function fetchPartner(){
 if(!configured())throw Error('Brak konfiguracji')
 const client=new Client(16500,{allowSeparateTransferHost:false})
 const timer=setTimeout(()=>client.close(),100000)
 try{
  // This account supports FTP only. Restrict transfers to these fixed paths on the control host.
  await client.access({host:'ftp.tryumf.com.pl',user:process.env.TRYUMF_USER,password:process.env.TRYUMF_PASS})
  const data:Files=new Map()
  const stamps=async()=>{
   const dates:number[]=[]
   for(const name of files)dates.push((await client.lastMod('/DANE/'+name)).getTime())
   return dates
  }
  const times=await stamps()
  for(const file of files){
   const parts:Buffer[]=[]
   let size=0
   await client.downloadTo(new Writable({write(chunk:Buffer,enc,done){
    size+=chunk.length
    if(size>6000000)return done(Error('Limit pliku'))
    parts.push(chunk);done()
   }}),'/DANE/'+file)
   data.set(file,Buffer.concat(parts))
  }
  if((await stamps()).some((t,i)=>t!==times[i]))throw Error('Zmiana pliku podczas odczytu')
  const stockAt=times[3]
  if(stockAt>Date.now()+300000||stockAt<Date.now()-4*86400000)throw Error('Nieaktualne stany magazynowe')
  return parseFeed(data,new Date(stockAt).toISOString())
 }finally{
  clearTimeout(timer)
  client.close()
 }
}
