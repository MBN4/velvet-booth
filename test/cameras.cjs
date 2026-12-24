const {chromium}=require('playwright');// Camera checks with pretend cameras. Start `node test/dev.mjs` first, then: node test/cameras.cjs desk|phone|usb
(async()=>{
const part=process.argv[2]||'desk',b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream=device-count=2']});const [w,h]=part==='phone'?[390,844]:[1180,820],ctx=await b.newContext({viewport:{width:w,height:h},permissions:['camera','microphone']}),p=await ctx.newPage();let bad=0;const ok=(n,v,x='')=>{console.log(v?'ok ':'BAD',part,n,x);if(!v)bad++};
p.on('pageerror',e=>{console.log('ERR',e.message);bad++});p.on('response',r=>{if(r.status()>=400&&!/api\//.test(r.url())){console.log('404',r.url());bad++}});p.on('requestfailed',r=>console.log('reqfail',r.url().slice(0,90),r.failure().errorText));
await p.addInitScript(()=>{if(!localStorage['booth-setup'])localStorage['booth-setup']='{"help":false,"terms":false,"count":"3"}'});await p.goto('http://localhost:8787/booth/');await p.waitForTimeout(1200);
const shot=async()=>{},opts=()=>p.$eval('#s-cam',s=>[...s.options].map(o=>o.textContent)),state=()=>p.textContent('#camState');
await p.click('#openSetup');await p.waitForTimeout(600);await shot('setup');
if(part==='desk'||part==='phone'){
 await p.click('#setupNav button:nth-child(2)');await p.waitForTimeout(900);await p.click('#camTest');await p.waitForFunction(()=>camLight.className==='good',null,{timeout:15000});ok('test camera',/×/.test(await state()),await state());await p.waitForTimeout(500);await shot('cam');
 const o=await opts();ok('lists cameras',o.length>=3,JSON.stringify(o));
 await p.selectOption('#s-cam',{index:2});await p.waitForTimeout(1500);ok('second camera runs',(await state()).includes(o[2]),await state());
 const lit=await p.evaluate(()=>{const d=camPeek.getContext('2d').getImageData(300,200,1,1).data;return d[3]});ok('preview drawn',lit===255);
 await p.click('.setuphead .main');await p.waitForTimeout(300);ok('camera let go',await p.evaluate(()=>!document.querySelector('#setup').open));
 await p.reload();await p.waitForTimeout(1000);await p.click('#start');await p.waitForSelector('body.parted',{timeout:25000});ok('booth opens with chosen camera',true);
 await p.click('#flip');await p.waitForTimeout(900);ok('flip moves to the next camera',(await p.textContent('#toast')).length>3,await p.textContent('#toast'));
 // missing camera
 await p.evaluate(()=>{const s=JSON.parse(localStorage['booth-setup']);s.cam='gone';s.camName='Old webcam';localStorage['booth-setup']=JSON.stringify(s)});await p.reload();await p.waitForTimeout(900);await p.click('#start');await p.waitForSelector('body.parted',{timeout:25000});ok('missing camera falls back',/Old webcam is not connected/.test(await p.textContent('#toast')),await p.textContent('#toast'));
 const nav=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);ok('no sideways scroll',nav);
}
if(part==='usb'){
 ok('isolated',await p.evaluate(()=>crossOriginIsolated&&!!navigator.usb));
 const real=await p.evaluate(async()=>{try{const {Camera}=await import('/booth/tether/build/camera.js');const c=new Camera();await Promise.race([c.connect(),new Promise((_,n)=>setTimeout(()=>n(new Error('TIMEOUT')),20000))]);return 'connected?'}catch(e){return e.constructor.name+': '+e.message}});ok('real library starts, finds no camera',/not find|Unknown model|detect|No camera|-105/i.test(real),real);
 await p.click('#setupNav button:nth-child(2)');await p.waitForTimeout(600);
 await p.evaluate(()=>{ // a pretend camera with the library's interface
  const pic=async(w,h,f)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.fillStyle=f;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(0,0,w/2,h/8);return c.convertToBlob({type:'image/jpeg'})};window.T={shots:0,prev:0,set:[],fail:false};
  Tether.known=async()=>[{productName:'EOS Test'}];Tether.ask=async()=>{};let iso='400';
  Tether.Camera=class{async connect(){} async disconnect(){} async getConfig(){return {type:'window',children:{main:{type:'section',children:{cameramodel:{name:'cameramodel',type:'text',value:'Canon EOS R10'},manufacturer:{name:'manufacturer',type:'text',value:'Canon'},iso:{name:'iso',type:'radio',value:iso,choices:['100','400','800']},imageformat:{name:'imageformat',type:'radio',value:'Large Fine JPEG',choices:['Large Fine JPEG','RAW']}}}}}} async setConfigValue(n,v){T.set.push([n,v]);iso=v} async capturePreviewAsBlob(){if(T.fail)throw new Error('I/O problem');T.prev++;await new Promise(r=>setTimeout(r,30));return pic(960,640,'#2060c0')} async captureImageAsFile(){T.shots++;await new Promise(r=>setTimeout(r,400));if(T.raw)return new File(['nope'],'a.cr3');return new File([await pic(6000,4000,'#20a040')],'a.jpg')}}});
 await p.click('#camUsb');await p.waitForFunction(()=>camLight.className==='good',null,{timeout:15000});ok('named',/^Canon EOS R10$/.test(await state()),await state());await p.waitForTimeout(400);await shot('usb');
 await p.click('#camShot');await p.waitForFunction(()=>/6000/.test(camState.textContent),null,{timeout:9000});ok('test photo',true,await state());
 await p.locator('#camDials select').first().selectOption('800');await p.waitForTimeout(500);ok('ISO sent',JSON.stringify(await p.evaluate(()=>T.set))==='[["iso","800"]]');
 ok('listed',(await opts()).some(o=>/EOS R10 over USB/.test(o)),JSON.stringify(await opts()));await p.click('.setuphead .main');await p.waitForTimeout(500);const n0=await p.evaluate(()=>T.prev);await p.waitForTimeout(500);ok('live view rests',await p.evaluate(n=>T.prev-n<=1,n0));
 await p.click('#start');await p.waitForSelector('body.parted',{timeout:25000});await p.waitForTimeout(400);await shot('booth');const blue=await p.evaluate(()=>[...view.getContext('2d').getImageData(view.width/2,view.height/2,1,1).data]);ok('live view shown',blue[2]>150&&blue[0]<80,blue+'');
 const n1=await p.evaluate(()=>T.shots);await p.click('#shutter');await p.waitForTimeout(1200);await shot('count');await p.waitForSelector('body[data-view=review]',{timeout:30000});await p.waitForTimeout(3500);ok('real shutter fired once',await p.evaluate(n=>T.shots===n+1,n1));const g=await p.evaluate(()=>[...sheet.getContext('2d').getImageData(sheet.width/2,sheet.height*.4,1,1).data]);ok('print has the full photo',g[1]>120&&g[2]<110,g+'');
 await p.evaluate(()=>T.raw=true);await p.click('#retake');await p.waitForTimeout(500);await p.click('#shutter');await p.waitForSelector('body[data-view=review]',{timeout:30000});ok('falls back to live view',/live picture was used/.test(await p.textContent('#toast')),await p.textContent('#toast'));
 await p.click('#retake');await p.waitForTimeout(700);await p.evaluate(()=>T.fail=true);await p.waitForSelector('body[data-view=attract]',{timeout:9000});ok('unplugging closes the booth',/disconnected/.test(await p.textContent('#toast')));
}
await b.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
