/* No build step, bot token, router, Telegram account or external HTTP is needed. 
   Usage: HUB_BROWSER=chromium node tests/hub-smoke.cjs */
const { strict: A } = require('node:assert');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.join(__dirname,'..'), repoNames=['nightfall-openwrt','nightfall-relay','nightfall-doctor'];
const engine=process.env.HUB_BROWSER||'chromium', browserType={chromium,webkit}[engine];
const sizes=[[320,568],[360,640],[390,844],[430,932],[641,779],[768,1024],[844,390],[1280,800]];
const statuses=new Map();
function sdk(){
  const ev={};window.hostEvents=ev;window.calls=[];
  const h={platform:'android',colorScheme:'light',safeAreaInset:{top:44,bottom:22,left:0,right:0},contentSafeAreaInset:{top:48,right:0,bottom:0,left:0},
    ready(){calls.push('ready')},expand(){calls.push('expand')},onEvent(k,f){(ev[k]??=[]).push(f)},
    setHeaderColor(){},setBackgroundColor(){},openLink(u){calls.push('link:'+u)},openTelegramLink(u){calls.push('tg:'+u)},
    BackButton:{show(){window.backShown=true},hide(){window.backShown=false},onClick(f){window.hostBack=f}}};
  Object.defineProperty(h,'initData',{get(){throw Error('Hub must not inspect Telegram identity')}});
  window.Telegram={WebApp:h};
}
const pg=(p,k)=>p.locator('.nav [data-go="'+k+'"]').click();
const tile=(p,k)=>p.locator('#support [data-help="'+k+'"]').click();
const choose=async(p,id,i)=>{await p.locator('#trigger-'+id).click();await p.locator('#list-'+id+' [role=option]').nth(i).click()};
function record(key){statuses.set(key,(statuses.get(key)||0)+1)}
function serverForHub(){
  const allowed=new Map([['/nightfall-hub/',['index.html','text/html']],...['seasons','snow','overview-desktop','monitor-overview-desktop','devices-detail-desktop','mobile-triptych'].map(n=>['/nightfall-hub/assets/'+n+'.webp',['assets/'+n+'.webp','image/webp']]),['/nightfall-hub/assets/icon.svg',['assets/icon.svg','image/svg+xml']]]);
  return http.createServer((req,res)=>{const a=allowed.get(new URL(req.url,'http://localhost').pathname);if(!a){res.writeHead(404);res.end();return}
    res.setHeader('content-type',a[1]);res.end(fs.readFileSync(path.join(root,a[0])))});
}
async function run(){
 const srv=serverForHub();await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/nightfall-hub/';
 const b=await browserType.launch({headless:true,...(process.env.HUB_EXECUTABLE?{executablePath:process.env.HUB_EXECUTABLE}:{}),...(engine==='chromium'?{args:['--no-sandbox']}: {})});
 const contexts=[];const errors=[];
 async function setup({touch=false,tg=false,theme='dark',api=()=>null,sdkFail=false,imagesFail=false,captureSdk=false,locale='ru-RU',pageParam=''}={}){
   const ctx=await b.newContext({hasTouch:touch,locale,viewport:{width:390,height:844},colorScheme:theme,reducedMotion:'reduce'});contexts.push(ctx);
   const p=await ctx.newPage(), requests=[];p.setDefaultTimeout(4500);p.on('pageerror',e=>{errors.push(e.message);console.error('page error:',e.message)});p.on('request',r=>requests.push([r.method(),r.url(),r.postData()]));
   await p.route(/^https:/,async r=>{
     const u=new URL(r.request().url()), m=u.pathname.match(/^\/repos\/Nikolai752\/(nightfall-openwrt|nightfall-doctor|nightfall-relay)\/releases\/latest$/);
     if(u.hostname==='api.github.com'&&m){
       const flag=api(m[1]);let payload; const fixtures=process.env.HUB_RELEASE_FIXTURE_DIR;
       if(flag==='offline')return r.abort();
       if(flag==='forbidden')return r.fulfill({headers:{'access-control-allow-origin':'*'},status:403,body:'limited'});
       if(flag==='badjson')return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:'{'});
       if(typeof flag==='object'&&flag!==null) payload=flag;
       else if(fixtures)payload=JSON.parse(fs.readFileSync(path.join(fixtures,m[1]+'.json')));
       else payload={tag_name:['v1.33.5','v0.1.1','v0.2.0'][repoNames.indexOf(m[1])],draft:false,prerelease:false};
       return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(payload)});
     }
     if(u.hostname==='telegram.org'&&u.pathname==='/js/telegram-web-app.js'){
       if(sdkFail)return r.abort();
       return r.fulfill({contentType:'application/javascript',body:'('+sdk.toString()+')();'});
     }
     if(captureSdk&&u.hostname==='t.me')return r.fulfill({contentType:'text/html',body:'<p>Test target</p>'});
     errors.push('unexpected external request '+u.origin+u.pathname);return r.abort();
   });
   if(imagesFail)await p.route('**/assets/*.webp',r=>r.abort());
   const open=()=>p.goto(url+(tg?'#tgWebAppVersion=9.0&tgWebAppPlatform=android'+(pageParam?'&tgWebAppStartParam='+encodeURIComponent(pageParam):''):pageParam?'?page='+encodeURIComponent(pageParam):''),{waitUntil:'domcontentloaded'});
   return {p,ctx,requests,open};
 }
 try{
   const {p,requests,open}=await setup();await open();
   await p.waitForFunction(()=>document.querySelector('#release-check').textContent.includes('подтверждена')).catch(async e=>{console.error('initial release state',await p.locator('#release-check').textContent(),errors,requests.map(r=>r[1]));throw e});
   A.equal(requests.filter(x=>x[1].startsWith('https://telegram.org')).length,0);
   A.equal(requests.filter(x=>x[1].includes('raw.githubusercontent')).length,0);
   for(const [w,h] of sizes){
     await p.setViewportSize({width:w,height:h});
     for(const light of [false,true]){
       if(await p.locator('body').evaluate(e=>e.classList.contains('light'))!==light)await p.locator('#theme').click();
       for(const id of ['home','projects','gallery','docs','support','news']){
         if(id==='news'){await pg(p,'home');await p.locator('#home [data-go=news]').click()}else await pg(p,id);
         A.equal(await p.locator('.view.active').getAttribute('id'),id);
         A.equal(await p.locator('.nav [aria-current]').count(),1);
         A.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+' overflows at '+w);
         if(id==='gallery'){
           for(const img of await p.locator('.gallery img').all()){await img.scrollIntoViewIfNeeded();A.ok(await img.evaluate(async e=>{try{await e.decode()}catch{}return e.naturalWidth>0&&!e.hidden}))}
         }
         record('screen/theme/viewport');
       }
       await pg(p,'support');
       for(const key of ['install','update','diagnose','report']){
         await tile(p,key);
         A.ok(await p.locator('#help-panel').isVisible());A.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
         A.equal(await p.locator('#help-title').evaluate(e=>e===document.activeElement),true);
         record('guide/theme/viewport');
       }
     }
   }
   await pg(p,'home');for(const key of ['install','update','diagnose','report']){
     await pg(p,'home');await p.locator('#home [data-help="'+key+'"]').click();
     A.equal(await p.locator('.view.active').getAttribute('id'),'support');record('home shortcut');
   }
   await tile(p,'install');
   for(let v=0;v<2;v++)for(let m=0;m<3;m++){
     await choose(p,'version',v);await choose(p,'mode',m);const help=await p.locator('#path-help').innerText();
     if(v===1)A.ok(help.includes('не подтверждена'));
     if(m===2){A.ok(help.includes('Не устанавливай TAR'));A.ok((await p.locator('#install-link').getAttribute('href')).endsWith('PACKAGED-INSTALLS.md'))}
     if(m===1&&!v)A.ok(help.includes('LuCI'));record('install combinations');
   }
   await p.locator('#trigger-version').focus();await p.keyboard.press('ArrowDown');await p.keyboard.press('Home');await p.keyboard.press('Enter');A.equal(await p.locator('#version').inputValue(),'25.12');
   await p.keyboard.press('ArrowUp');await p.keyboard.press('End');await p.keyboard.press('Escape');A.equal(await p.evaluate(()=>document.activeElement.id),'trigger-version');A.equal(await p.locator('#list-version').isVisible(),false);
   await p.keyboard.press('ArrowDown');await p.keyboard.press('Tab');A.equal(await p.evaluate(()=>document.activeElement.id),'trigger-mode');
   await p.locator('#trigger-mode').click();await p.locator('#help-title').click();A.equal(await p.locator('#list-mode').isVisible(),false);record('keyboard and pointer');
   await tile(p,'diagnose');
   await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}},configurable:true}));
   for(let i=0;i<3;i++){await choose(p,'symptom',i);const cmd=await p.locator('#cmd').innerText();A.ok(cmd.includes(['df -h','hostapd','version.json'][i]));await p.locator('#copy').click();A.equal(await p.evaluate(()=>window.copied),cmd);record('diagnostic copy')}
   await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied')};document.execCommand=()=>{window.legacyCopy=document.activeElement.value;return true}});await p.locator('#copy').click();A.equal(await p.evaluate(()=>legacyCopy),await p.locator('#cmd').innerText());await p.evaluate(()=>{navigator.clipboard.writeText=async t=>{window.copied=t}});
   await tile(p,'report');A.equal(await p.locator('#report-version').inputValue(),'');A.equal(await p.locator('#report-version').evaluate(e=>e.labels.length),1);
   await p.locator('#draft').click();A.equal(await p.locator('#report-text').evaluate(e=>e.validity.valid),false);
   const sample='После смены темы открытое меню осталось светлым.';await p.locator('#report-text').fill(sample);await p.locator('#draft').click();
   A.ok((await p.evaluate(()=>window.copied)).includes('версия не указана'));await p.locator('#report-version').fill('1.33.4');
   await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied')};document.execCommand=()=>false});
   await p.locator('#draft').click();await p.locator('#manual-copy').waitFor();
   A.equal(await p.locator('#manual-copy').inputValue(),'Nightfall: 1.33.4\nОшибка: '+sample);
   A.ok(await p.locator('#toast').isHidden());
   A.ok(await p.locator('#manual-copy').evaluate(e=>e.readOnly&&e.selectionEnd-e.selectionStart===e.value.length));
   if(process.env.HUB_SHOTS&&engine==='chromium'){
     await p.setViewportSize({width:390,height:844});if(!await p.locator('body').evaluate(e=>e.classList.contains('light')))await p.locator('#theme').click();
     await p.locator('#manual-copy').evaluate(e=>{e.focus();e.select();e.scrollIntoView({block:'center'})});
     await p.screenshot({path:path.join(process.env.HUB_SHOTS,'Nightfall-Hub-after.png')});
   }
   await tile(p,'update');await tile(p,'report');A.equal(await p.locator('#report-text').inputValue(),sample);A.equal(await p.locator('#report-version').inputValue(),'1.33.4');record('report validation, memory, permission denied');
   await pg(p,'docs');for(let i=0;i<5;i++){const f=p.locator('.faq-item').nth(i);await f.locator('summary').click();A.ok(await f.getAttribute('open')!==null);await f.locator('summary').click();}
   await p.locator('#search').fill('USB');A.equal(await p.locator('#faq details:visible').count(),1);await p.locator('#search').fill('ничегонет');await p.locator('#nomatch button').click();A.ok(await p.locator('#support').isVisible());
   await p.goBack();A.ok(await p.locator('#docs').isVisible());await p.locator('#search').fill('');A.equal(await p.locator('#faq details:visible').count(),5);
   for(let i=0;i<2;i++){const f=p.locator('#faq details').nth(i);await f.locator('summary').click();await f.locator('button').click();A.ok(await p.locator('#help-panel').isVisible());await pg(p,'docs');await f.locator('summary').click()}
   A.equal(requests.filter(x=>x[0]!=='GET'||!!x[2]||x[1].includes('1.33.4')).length,0); // draft not transmitted
   A.deepEqual((await p.evaluate(()=>Object.keys(localStorage))).filter(k=>k!=='nightfall-hub-theme'),[]);
   await p.reload();await pg(p,'support');await tile(p,'report');A.equal(await p.locator('#report-text').inputValue(),'');record('FAQ, browser back, private draft');
   const fail=await setup({imagesFail:true,api:n=>n==='nightfall-openwrt'?{tag_name:'v1.33.6',prerelease:false,draft:false}:n==='nightfall-relay'?'forbidden':'badjson'});await fail.open();await fail.p.waitForFunction(()=>document.querySelector('#latest-number').textContent==='v1.33.6');await pg(fail.p,'projects');
   A.ok(await fail.p.locator('#old-notes').isHidden());A.ok(await fail.p.locator('[data-fallback=nightfall-relay]').evaluate(e=>!e.hidden));A.ok(await fail.p.locator('[data-fallback=nightfall-openwrt]').evaluate(e=>e.hidden));for(const n of repoNames.slice(1))A.ok((await fail.p.locator('[data-status="'+n+'"]').innerText()).includes('30.12.2026'));
   A.ok((await fail.p.locator('#projects [data-release=nightfall-openwrt]').getAttribute('href')).endsWith('v1.33.6'));
   await pg(fail.p,'gallery');for(const el of await fail.p.locator('.gallery').all()){await el.scrollIntoViewIfNeeded();await el.locator('.gallery-error').waitFor();A.ok(await el.locator('.gallery-error a').getAttribute('href'))}record('partial failure + gallery fallback');
   for(const bad of [{draft:true,prerelease:false,tag_name:'v9.9.9'},{draft:false,prerelease:true,tag_name:'v9.9.9'},{draft:false,prerelease:false,tag_name:'v9-beta'},'offline']){
     const f=await setup({api:()=>bad});await f.open();await f.p.waitForFunction(()=>document.querySelector('#release-check').textContent.includes('30.12.2026')&&!document.querySelector('#release-check').textContent.includes('проверяем'));A.equal(await f.p.locator('#latest-number').innerText(),'v1.33.5');await f.ctx.close();record('offline/invalid release');
   }
   const stall=await setup();await stall.p.addInitScript(()=>{
     const original=window.fetch;window.fetch=function(u,opts){if(String(u).includes('nightfall-openwrt/releases/latest'))return Promise.resolve({ok:true,json:()=>new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('timed out'))))});return original.apply(this,arguments)}
   });await stall.open();await stall.p.waitForFunction(()=>document.querySelector('#release-check').textContent.includes('Не удалось'),null,{timeout:10000});record('body timeout');
   const host=await setup({touch:true,tg:true});await host.open();const t=host.p;await t.waitForFunction(()=>window.calls?.includes('ready'));A.equal(await t.locator('body').evaluate(e=>e.classList.contains('light')),true);
   A.ok((await t.locator('header').boundingBox()).y>=92);const nav=await t.locator('.nav').boundingBox();A.ok(nav.y+nav.height<=844-22);
   await t.evaluate(()=>{Telegram.WebApp.colorScheme='dark';hostEvents.themeChanged.forEach(f=>f());Telegram.WebApp.contentSafeAreaInset.top=59;hostEvents.contentSafeAreaChanged.forEach(f=>f())});A.equal(await t.locator('body').evaluate(e=>e.classList.contains('light')),false);A.ok((await t.locator('header').boundingBox()).y>=103);
   await t.locator('#theme').tap();await t.evaluate(()=>hostEvents.themeChanged.forEach(f=>f()));A.equal(await t.locator('body').evaluate(e=>e.classList.contains('light')),true);
   await t.locator('.nav [data-go=support]').tap();A.ok(await t.evaluate(()=>backShown));await t.locator('#support [data-help=install]').tap();await t.locator('#trigger-mode').tap();await t.locator('#list-mode [role=option]').nth(2).tap();A.ok((await t.locator('#path-help').innerText()).includes('Не устанавливай TAR'));
   await t.evaluate(()=>hostBack());await t.waitForFunction(()=>document.querySelector('#help-panel').hidden&&document.querySelector('#support').classList.contains('active'));
   await t.locator('#support .row').nth(0).tap();A.ok((await t.evaluate(()=>calls)).some(s=>s==='tg:https://t.me/nightfall_openwrt_community'));
   await t.locator('#support .row').nth(2).tap();A.ok((await t.evaluate(()=>calls)).some(s=>s.startsWith('link:https://pay.cloudtips.ru/'))); // SDK mock only; no payment request
   await t.evaluate(()=>hostBack());await t.waitForFunction(()=>document.querySelector('#home').classList.contains('active')&&!window.backShown);
   record('SDK touch, theme, safe area, BackButton, links');
   const absent=await setup({tg:true,sdkFail:true});await absent.open();await pg(absent.p,'docs');A.ok(await absent.p.locator('#search').isVisible());record('SDK unavailable');
   const sys=await setup({theme:'light'});await sys.open();await sys.p.emulateMedia({colorScheme:'dark'});await sys.p.waitForFunction(()=>!document.body.classList.contains('light'));await sys.p.locator('#theme').click();await sys.p.reload();A.ok(await sys.p.locator('body').evaluate(e=>e.classList.contains('light')));record('standalone theme');
   for(const [lang,code] of [['en-US','en'],['zh-CN','zh-CN']]){
     const f=await setup({locale:lang,touch:true});await f.open();const q=f.p;
     A.equal(await q.locator('html').getAttribute('lang'),code);
     for(const [w,h] of [[320,568],[390,844],[844,390],[1280,800]]){
       await q.setViewportSize({width:w,height:h});
       for(const lt of [false,true]){
         if(await q.locator('body').evaluate(e=>e.classList.contains('light'))!==lt)await q.locator('#theme').click();
         for(const id of ['home','projects','gallery','docs','support','news']){
           if(id==='news'){await pg(q,'home');await q.locator('#home [data-go=news]').click()}else await pg(q,id);
           A.equal(await q.locator('.view.active').getAttribute('id'),id);
           A.equal(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
           A.equal(await q.locator('.view.active').evaluate(e=>/[А-Яа-яЁё]/.test(e.innerText)),false,'untranslated view '+id+' '+code);
           record('localized screen/theme/viewport');
         }
         await pg(q,'support');
         for(const key of ['install','update','diagnose','report']){
           await tile(q,key);A.ok(await q.locator('#help-panel').isVisible());
           A.equal(await q.locator('#help-panel').evaluate(e=>/[А-Яа-яЁё]/.test(e.innerText)),false,'untranslated guide '+key+' '+code);
           A.equal(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
           record('localized guide/theme/viewport');
         }
       }
     }
     await pg(q,'support');await tile(q,'report');await q.locator('#report-text').fill('Synthetic report');
     await q.locator('#language summary').click();await q.locator('[data-language=ru]').click();
     A.equal(await q.locator('html').getAttribute('lang'),'ru');A.equal(await q.locator('#report-text').inputValue(),'Synthetic report');
     await tile(q,'install');await choose(q,'mode',2);await choose(q,'version',1);
     await q.locator('#language summary').click();await q.locator('[data-language="'+code+'"]').click();
     A.equal(await q.locator('#mode').inputValue(),'apk');A.equal(await q.locator('#version').inputValue(),'other');
     A.ok((await q.locator('#install-link').getAttribute('href')).endsWith('PACKAGED-INSTALLS.'+code+'.md'));
     await q.reload();A.equal(await q.locator('html').getAttribute('lang'),code);
     await pg(q,'docs');await q.locator('#search').fill(code==='en'?'repository':'软件源');A.equal(await q.locator('#faq details:visible').count(),1);
     A.ok((await q.locator('#faq a').first().getAttribute('href')).endsWith('PACKAGED-INSTALLS.'+code+'.md'));
     record('localized search, persistence, draft, selection');
     await f.ctx.close();
   }
   await p.setViewportSize({width:390,height:844});await pg(p,'home');await p.locator('[data-project=nightfall-doctor]').click();A.equal(await p.locator('.view.active').getAttribute('id'),'projects');A.equal(await p.evaluate(()=>document.activeElement.parentElement.id),'project-nightfall-doctor');
   await pg(p,'gallery');await p.locator('.expand-photo').first().click();A.ok(await p.locator('#photo-dialog').isVisible());A.ok(await p.locator('#photo-full').evaluate(async e=>{await e.decode();return e.naturalWidth>0}));await p.keyboard.press('Escape');A.equal(await p.locator('#photo-dialog').isVisible(),false);A.ok(await p.locator('.expand-photo').first().evaluate(e=>e===document.activeElement));
   await p.locator('.expand-photo').nth(1).click();await p.locator('#photo-close').click();A.equal(await p.locator('#photo-dialog').isVisible(),false);
   record('project jump, accessible image viewer');
   const deep=await setup({tg:true,touch:true,pageParam:'gallery'});await deep.open();await deep.p.waitForFunction(()=>window.calls?.includes('ready'));A.equal(await deep.p.locator('.view.active').getAttribute('id'),'gallery');
   await deep.p.locator('.expand-photo').first().tap();A.ok(await deep.p.evaluate(()=>backShown));await deep.p.evaluate(()=>hostBack());await deep.p.waitForFunction(()=>!document.querySelector('#photo-dialog').open&&!window.backShown);A.equal(await deep.p.locator('.view.active').getAttribute('id'),'gallery');A.equal(await deep.p.evaluate(()=>backShown),false);record('Telegram deep link and image back');
   const invalid=await setup({tg:true,pageParam:'not_a_route'});await invalid.open();A.equal(await invalid.p.locator('.view.active').getAttribute('id'),'home');
   record('unsupported deep link fallback');
   A.deepEqual(errors,[]);console.log(JSON.stringify({engine,version:b.version(),checks:Object.fromEntries(statuses),uncaughtErrors:errors.length},null,2));
 }finally{await b.close();srv.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

