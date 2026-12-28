import {chromium,firefox,webkit} from '@playwright/test'
import {mkdirSync} from 'node:fs'
const root=process.env.URL||'http://localhost:3100'
mkdirSync('test-results',{recursive:true})
for(const engine of (process.env.BROWSER?[{firefox,webkit,chromium}[process.env.BROWSER]]:process.env.ALL?[chromium,firefox,webkit]:[chromium])){
const b=await engine.launch(engine===chromium?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{executablePath:engine.executablePath()}),p=await b.newPage({locale:'pl-PL'})
p.on('pageerror',e=>console.log('error',e.message))
for(const url of (process.env.ALL?['/','/katalog?kategoria=Puchary','/produkt/2100','/personalizacja','/zestaw','/koszyk','/konto','/admin']:['/'])){
 const name=url.split('?')[0].replaceAll('/','-')
 await p.goto(root+url)
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(500)
 for(const width of (process.env.ALL?[320,375,390,430,768,1024,1280,1440,1920,2560]:[1440,390])){
 await p.setViewportSize({width,height:width<500?844:960})
 await p.waitForTimeout(90)
 const scroll=await p.evaluate(()=>document.documentElement.scrollWidth)
 if(scroll>width)console.log(engine.name(),name,width,scroll)
 if([390,1440].includes(width)&&engine===chromium)await p.screenshot({path:'test-results/'+name+width+'.png'})
 }
 console.log(engine.name(),name,await p.locator('h1').first().textContent())
}
await b.close()
}
