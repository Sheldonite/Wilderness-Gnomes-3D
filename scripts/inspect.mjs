import {chromium} from 'playwright-core'
export async function open(url,w=1440,h=900) {
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu','--disable-background-timer-throttling']})
 const p=await b.newPage({viewport:{width:w,height:h}})
 p.on('console',m=>console.log(m.type(),m.text().slice(0,2600)))
 p.on('pageerror',m=>console.log('error',m))
 p.on('requestfailed',m=>console.log('failed',m.url().slice(0,120)))
 await p.goto(url,{waitUntil:'load',timeout:60000})
 return {p,b}
}
if(process.argv[2]==='forest'){
 const {b,p}=await open('http://127.0.0.1:5186/artifacts/look.html')
 await p.waitForFunction(()=>window.loaded)
 await p.screenshot({path:'artifacts/back.jpg',quality:90})
 await p.evaluate(()=>window.show('run'))
 await p.screenshot({path:'artifacts/wood.jpg',quality:90})
 await b.close()
}
