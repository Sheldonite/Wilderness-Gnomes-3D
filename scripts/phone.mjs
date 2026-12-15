import {existsSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {createInterface} from 'node:readline/promises'
import qr from 'qrcode-terminal'
import {build,preview} from 'vite'

// Bind only to the selected local address. Never serve the development
// workspace, start a tunnel or change the machine's network settings.
const choices=[]
for(const [name,addresses] of Object.entries(networkInterfaces())){
  for(const {address,family,internal} of addresses){
    if(!internal&&family==='IPv4'&&/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(address)){
      choices.push({name,address})
    }
  }
}

async function chooseHost(){
  const address=process.argv[2]
  if(address==='127.0.0.1'||choices.some(c=>c.address===address))return address
  if(!choices.length)throw Error('Connect the PC to your local network and try again.')
  if(choices.length===1)return choices[0].address
  const rl=createInterface({input:process.stdin,output:process.stdout})
  try{
    choices.forEach(({name,address},i)=>console.log(`${i+1}. ${name} (${address})`))
    const number=await rl.question('Which network is your iPhone on? Enter its number and press Return. ')
    const selected=choices[Number(number)-1]
    if(!selected)throw Error('Please choose a network from the list.')
    return selected.address
  }finally{rl.close()}
}

const host=await chooseHost()
if(!existsSync('dist/index.html'))await build()
const port=4173
await preview({preview:{host,port,strictPort:true,cors:false}})
const url=`http://${host}:${port}/`
console.log('\nWilderness Gnomes 3D\n')
console.log('Join the same network as this PC. Scan with the iPhone camera')
console.log('or open '+url+' in Safari.\n')
qr.generate(url,{small:true})
console.log('Anyone on this network can open the game while this window is open.')
console.log('Close this window or press Ctrl+C to stop sharing.')
