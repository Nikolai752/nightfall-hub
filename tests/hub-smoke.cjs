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
  const allowed=new Map([['/nightfall-hub/',['index.html','text/html']],...fs.readdirSync(path.join(root,'assets')).filter(n=>/^[a-zA-Z0-9._-]+\.(webp|svg|js|md)$/.test(n)).map(n=>['/nightfall-hub/assets/'+n,['assets/'+n,n.endsWith('.webp')?'image/webp':n.endsWith('.svg')?'image/svg+xml':n.endsWith('.js')?'application/javascript':'text/plain']])]);
  return http.createServer((req,res)=>{const a=allowed.get(new URL(req.url,'http://localhost').pathname);if(!a){res.writeHead(404);res.end();return}
    res.setHeader('content-type',a[1]);res.end(fs.readFileSync(path.join(root,a[0])))});
}
async function run(){
 const srv=serverForHub();await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/nightfall-hub/';
 const b=await browserType.launch({headless:true,...(process.env.HUB_EXECUTABLE?{executablePath:process.env.HUB_EXECUTABLE}:{}),...(engine==='chromium'?{args:['--no-sandbox']}: {})});
 const contexts=[];const errors=[];
 async function setup({touch=false,tg=false,theme='dark',api=()=>null,sdkFail=false,imagesFail=false,captureSdk=false,locale='ru-RU',pageParam='',doc=()=>null,historyApi=()=>null}={}){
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
       else payload={tag_name:['v1.33.7','v0.1.3','v0.2.0'][repoNames.indexOf(m[1])],draft:false,prerelease:false};
       if(payload&&typeof payload.tag_name==='string'&&!Object.hasOwn(payload,'html_url'))payload.html_url='https://github.com/Nikolai752/'+m[1]+'/releases/tag/'+encodeURIComponent(payload.tag_name);
       return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(payload)});
     }
     const hist=u.pathname.match(/^\/repos\/Nikolai752\/(nightfall-openwrt|nightfall-doctor|nightfall-relay)\/releases(?:\/tags\/(v?\d+\.\d+\.\d+))?$/);
     if(u.hostname==='api.github.com'&&hist){
       const flag=historyApi(hist[1],hist[2],Number(u.searchParams.get('page')||1));
       if(flag==='offline')return r.abort();
       if(flag==='forbidden')return r.fulfill({status:403,headers:{'access-control-allow-origin':'*'},body:'limited'});
       const tag=hist[2]||['v1.33.7','v0.1.3','v0.2.0'][repoNames.indexOf(hist[1])];
       const release={tag_name:tag,name:tag,draft:false,prerelease:false,published_at:'2026-12-30T11:00:00Z',html_url:'https://github.com/Nikolai752/'+hist[1]+'/releases/tag/'+tag,assets:[{name:'nightfall-root.tar.gz',state:'uploaded',size:1024,browser_download_url:'https://github.com/Nikolai752/'+hist[1]+'/releases/download/'+tag+'/nightfall-root.tar.gz'},{name:'nightfall-root.tar.gz.sig',state:'uploaded',size:64,browser_download_url:'https://github.com/Nikolai752/'+hist[1]+'/releases/download/'+tag+'/nightfall-root.tar.gz.sig'},{name:'bad.apk',state:'uploaded',size:1,browser_download_url:'https://malicious.test/fake'}],body:'<script>window.injected=true</script>'};
       return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(flag??(hist[2]?release:[release]))});
     }
     if(u.hostname==='raw.githubusercontent.com'&&/^\/Nikolai752\/(nightfall-openwrt|nightfall-relay|nightfall-doctor)\/refs\/tags\/v?\d+\.\d+\.\d+\/.+\.md$/.test(u.pathname)){
       const flag=doc(u.pathname,r.request().method());
       if(flag==='offline')return r.abort();
       if(flag==='notfound')return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'},contentType:'text/plain',body:''});
       if(flag==='html')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'text/html',body:'<script>window.injected=true</script>'});
       return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'text/plain; charset=utf-8',body:r.request().method()==='HEAD'?'':typeof flag==='object'&&flag!==null?flag.body:'# Verified fixture\n\nRead the official guide.'});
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
   await p.waitForFunction(()=>!document.querySelector('[data-refresh-releases]').disabled);
   A.equal(requests.filter(x=>x[1].includes('raw.githubusercontent')&&x[0]==='HEAD').length,4);
   A.equal(requests.filter(x=>x[1].includes('raw.githubusercontent')&&x[0]==='GET').length,0);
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
   A.equal(requests.filter(x=>!['GET','HEAD'].includes(x[0])||!!x[2]||x[1].includes('1.33.4')).length,0); // draft not transmitted
   A.deepEqual((await p.evaluate(()=>Object.keys(localStorage))).filter(k=>k!=='nightfall-hub-theme'),[]);
   await p.reload();await pg(p,'support');await tile(p,'report');A.equal(await p.locator('#report-text').inputValue(),'');record('FAQ, browser back, private draft');
   const fail=await setup({imagesFail:true,api:n=>n==='nightfall-openwrt'?{tag_name:'v1.33.8',prerelease:false,draft:false}:n==='nightfall-relay'?'forbidden':'badjson'});await fail.open();await fail.p.waitForFunction(()=>document.querySelector('#latest-number').textContent==='v1.33.8');await pg(fail.p,'projects');
   A.ok(await fail.p.locator('#old-notes').isHidden());A.ok(await fail.p.locator('[data-fallback=nightfall-relay]').evaluate(e=>!e.hidden));A.ok(await fail.p.locator('[data-fallback=nightfall-openwrt]').evaluate(e=>e.hidden));for(const n of repoNames.slice(1))A.ok((await fail.p.locator('[data-status="'+n+'"]').innerText()).includes('31.12.2026'));
   A.ok((await fail.p.locator('#projects [data-release=nightfall-openwrt]').getAttribute('href')).endsWith('v1.33.8'));
   await pg(fail.p,'gallery');for(const el of await fail.p.locator('.gallery').all()){await el.scrollIntoViewIfNeeded();await el.locator('.gallery-error').waitFor();A.ok(await el.locator('.gallery-error a').getAttribute('href'))}record('partial failure + gallery fallback');
   for(const bad of [{draft:true,prerelease:false,tag_name:'v9.9.9'},{draft:false,prerelease:true,tag_name:'v9.9.9'},{draft:false,prerelease:false,tag_name:'v9-beta'},{draft:false,prerelease:false,tag_name:'v9.9.9',html_url:'https://malicious.test/v9.9.9'},'offline']){
     const f=await setup({api:()=>bad});await f.open();await f.p.waitForFunction(()=>document.querySelector('#release-check').textContent.includes('31.12.2026')&&!document.querySelector('#release-check').textContent.includes('проверяем'));A.equal(await f.p.locator('#latest-number').innerText(),'v1.33.7');await f.ctx.close();record('offline/invalid release');
   }
   const snapshot=await setup({api:()=>'offline'});await snapshot.open();const snap=snapshot.p;
   await snap.waitForFunction(()=>!document.querySelector('[data-refresh-releases]').disabled);
   A.deepEqual(await snap.locator('#home [data-version]').allTextContents(),['1.33.7','0.1.3','0.2.0']);
   A.ok((await snap.locator('#release-check').innerText()).includes('31.12.2026'));
   await pg(snap,'docs');A.ok((await snap.locator('#reference-version').innerText()).includes('v1.33.7'));
   A.ok((await snap.locator('#faq [data-doc="docs/PACKAGED-INSTALLS"]').getAttribute('href')).includes('/v1.33.7/'));
   for(const loc of ['ru','en','zh-CN']){
     await snap.locator('#language summary').click();await snap.locator('[data-language="'+loc+'"]').click();
     await pg(snap,'home');await snap.locator('#home [data-go=news]').click();
     const ann=snap.locator('#news a[href="https://t.me/nightfall_openwrt/19"]');
     A.equal(await ann.count(),1);A.equal(await snap.locator('#news a[href="https://t.me/nightfall_openwrt/15"]').count(),1);
     A.equal(await ann.locator('..').locator('h3').innerText(),'Nightfall 1.33.7');
     const text=await ann.locator('..').locator('p').innerText();
     A.ok(loc==='ru'?text.includes('Обновлённый журнал'):loc==='en'?text.includes('Updated log'):text.includes('更新的日志'));
   }
   await snapshot.ctx.close();record('dated snapshot, pinned guides and translated announcement archive');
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
           A.equal(await q.locator('.view.active').evaluate(e=>/[А-Яа-яЁё]/.test(e.innerText.replaceAll('Русский',''))),false,'untranslated view '+id+' '+code);
           record('localized screen/theme/viewport');
         }
         await pg(q,'support');
         for(const key of ['install','update','diagnose','report']){
           await tile(q,key);A.ok(await q.locator('#help-panel').isVisible());
           A.equal(await q.locator('#help-panel').evaluate(e=>/[А-Яа-яЁё]/.test(e.innerText.replaceAll('Русский',''))),false,'untranslated guide '+key+' '+code);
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
   let phase='first';
   const live=await setup({api:n=>{
     if(phase==='failed')return n==='nightfall-openwrt'?'offline':n==='nightfall-relay'?'forbidden':null;
     const tag=n==='nightfall-openwrt'?(phase==='first'?'v1.33.8':phase==='auto'?'v1.33.10':'v1.33.9'):n==='nightfall-relay'?'v0.1.4':'v0.2.1';
     return {tag_name:tag,name:phase==='first'&&n==='nightfall-openwrt'?'<img src=x onerror=window.injected=true>':'Official release',published_at:n==='nightfall-openwrt'?'2026-12-30T14:00:00Z':n==='nightfall-relay'?'2026-12-30T15:00:00Z':'2026-12-29T10:00:00Z',html_url:'https://github.com/Nikolai752/'+n+'/releases/tag/'+tag,body:'<script>window.injected=true</script> rm -rf /',draft:false,prerelease:false};
   },doc:(url)=>url.includes('PACKAGED-INSTALLS')?'notfound':url.includes('backup-restore')?'html':null});
   await live.open();const a=live.p;await a.waitForFunction(()=>!document.querySelector('[data-refresh-releases]').disabled);
   A.equal(await a.locator('#latest-number').innerText(),'v1.33.8');
   A.equal(await a.locator('#home-news-title').innerText(),'Nightfall Relay v0.1.4');
   A.ok((await a.locator('#home-news-link').getAttribute('href')).endsWith('/nightfall-relay/releases/tag/v0.1.4'));
   await pg(a,'home');await a.locator('#home [data-go=news]').click();
   A.equal(await a.locator('#release-feed .release-card').count(),3);
   A.ok((await a.locator('#feed-nightfall-openwrt .feed-title').innerText()).includes('<img'));
   A.equal(await a.locator('#feed-nightfall-openwrt img').count(),0);
   A.equal(await a.evaluate(()=>window.injected),undefined);
   A.ok(!(await a.locator('#release-feed').innerText()).includes('rm -rf'));
   A.ok((await a.locator('#feed-nightfall-openwrt a').getAttribute('href')).startsWith('https://github.com/Nikolai752/nightfall-openwrt/releases/tag/'));
   await pg(a,'docs');A.ok((await a.locator('#docs-release-status').innerText()).includes('2 из 4'));
   A.ok(!(await a.locator('#apk-faq-summary').innerText()).includes('публичного APK-канала нет'));
   A.ok((await a.locator('#faq [data-doc="docs/PACKAGED-INSTALLS"]').getAttribute('href')).includes('/v1.33.7/'));
   A.ok(await a.locator('#faq [data-doc="docs/PACKAGED-INSTALLS"] + .doc-meta').evaluate(e=>e.dataset.state==='fallback'));
   await pg(a,'support');await tile(a,'install');
   A.ok((await a.locator('#install-link').getAttribute('href')).endsWith('/v1.33.8/README.md'));
   await choose(a,'mode',2);A.ok((await a.locator('#install-link').getAttribute('href')).endsWith('/v1.33.7/docs/PACKAGED-INSTALLS.md'));
   phase='failed';await pg(a,'home');await a.locator('#home [data-refresh-releases]').click();await a.waitForFunction(()=>!document.querySelector('[data-refresh-releases]').disabled);
   A.equal(await a.locator('#latest-number').innerText(),'v1.33.8');A.ok((await a.locator('#release-check').innerText()).includes('последняя проверка'));A.ok((await a.locator('#home-news-title').innerText()).includes('v0.1.4'));A.ok((await a.locator('#home-news-status').innerText()).includes('Не удалось'));
   phase='recovered';await a.locator('#home [data-refresh-releases]').click();await a.waitForFunction(()=>!document.querySelector('[data-refresh-releases]').disabled);A.equal(await a.locator('#latest-number').innerText(),'v1.33.9');
   await a.locator('#language summary').click();await a.locator('[data-language=en]').click();await a.waitForFunction(()=>document.querySelector('#docs-release-status').textContent.includes('2 of 4'));
   await pg(a,'docs');A.ok((await a.locator('#faq [data-doc="docs/PACKAGED-INSTALLS"]').getAttribute('href')).endsWith('PACKAGED-INSTALLS.en.md'));
   A.ok((await a.locator('#faq [data-doc="docs/PACKAGED-INSTALLS"] + .doc-meta').textContent()).includes('verified fallback'));
   A.ok(live.requests.filter(x=>x[1].includes('raw.githubusercontent')).every(x=>x[0]==='HEAD'&&!x[2]));
   phase='auto';await a.evaluate(()=>{window.realNow=Date.now;Date.now=()=>window.realNow()+6*60*1000;window.dispatchEvent(new Event('focus'))});
   await a.waitForFunction(()=>document.querySelector('#latest-number').textContent==='v1.33.10'&&!document.querySelector('[data-refresh-releases]').disabled);
   await a.evaluate(()=>{Date.now=window.realNow});record('live news, verified docs, stale retention, recovery, automatic visibility refresh, XSS, locale');
   await p.setViewportSize({width:390,height:844});await pg(p,'projects');
   await p.locator('.release-center-cta [data-release-open]').click();await p.locator('#rc-panel .rc-release-card').first().waitFor();
   A.equal(await p.locator('.view.active').getAttribute('id'),'releases');
   A.equal(await p.locator('.nav [aria-current]').getAttribute('data-go'),'projects');
   await p.locator('#rc-panel .rc-release-card button').first().click();
   await p.locator('#rc-panel .rc-asset').first().waitFor();
   A.equal(await p.locator('#rc-panel .rc-asset').count(),2);A.ok(!(await p.locator('#rc-panel').innerText()).includes('bad.apk'));
   A.ok((await p.locator('#rc-panel .rc-asset a').first().getAttribute('href')).includes('/releases/download/v1.33.7/'));
   A.equal(await p.evaluate(()=>window.injected),undefined);
   await p.locator('#rc-panel button').filter({hasText:'Читать журнал изменений'}).click();await p.waitForFunction(()=>document.querySelector('#doc-reader').hidden===false&&document.querySelector('#kb-body').getAttribute('aria-busy')==='false');
   A.ok((await p.locator('#kb-source').getAttribute('href')).endsWith('/v1.33.7/CHANGELOG.md'));
   await p.goBack();await p.locator('#rc-panel .rc-asset').first().waitFor();
   await p.goBack();await p.locator('#rc-panel .rc-release-card').first().waitFor();
   record('release center history, detail, assets and Back');
   const reader=await setup({doc:(path,method)=>method==='GET'?{body:'# Setup\n\n## Second\n\n[Read APK](docs/PACKAGED-INSTALLS.md)\n\n| Header | Value |\n|---|---|\n| x | y |\n\n```sh\necho safe\n```\n\n<script>window.injected=true</script>\n\n[unsafe](javascript:window.injected=true)'}:null});
   await reader.open();const r=reader.p;await pg(r,'docs');A.equal(await r.locator('#kb-list .kb-card').count(),29);
   await r.locator('#kb-search').fill('apk');A.ok(await r.locator('#kb-list .kb-card').count()>0);await r.locator('#kb-search').fill('');
   await r.locator('[data-doc-open=openwrt-main]').click();await r.locator('#kb-body table').waitFor();
   A.ok(await r.locator('#doc-reader').isVisible());A.equal(await r.locator('#kb-body script').count(),0);A.equal(await r.locator('#kb-body a[href^="javascript:"]').count(),0);
   A.equal(await r.locator('#kb-body code').innerText(),'echo safe');A.equal(await r.evaluate(()=>window.injected),undefined);
   await r.locator('#kb-body a').filter({hasText:'Read APK'}).click();await r.waitForFunction(()=>document.querySelector('#kb-title').textContent.includes('APK'));
   await r.goBack();await r.locator('#kb-body table').waitFor();A.ok(await r.locator('#doc-reader').isVisible());
   await r.goBack();A.ok(await r.locator('#doc-catalog').isVisible());
   await pg(r,'gallery');A.equal(await r.locator('.gallery:visible').count(),12);await r.locator('[data-gallery-filter=relay]').click();A.equal(await r.locator('.gallery:visible').count(),2);await r.locator('.gallery:visible .expand-photo').first().click();A.ok(await r.locator('#photo-dialog').isVisible());await r.keyboard.press('Escape');
   record('reader catalog, safe Markdown, crosslink, browser Back, gallery filters');
   await pg(r,'support');await tile(r,'diagnose');await r.locator('#report-model').fill('Demo Router');await r.locator('#report-openwrt').fill('24.10');await choose(r,'report-install',3);await choose(r,'symptom',3);
   await r.locator('#to-report').click();await r.locator('#report-text').fill('IP 192.0.2.50; user demo@example.test; token: sample-private-value');await r.locator('#report-version').fill('1.33.5');
   const preview=await r.locator('#report-preview').inputValue();A.ok(preview.includes('Demo Router'));A.ok(!preview.includes('192.0.2.50')&&!preview.includes('demo@example.test')&&!preview.includes('sample-private-value'));
   A.ok(reader.requests.filter(x=>x[2]||x[1].includes('sample-private-value')).length===0);
   record('wizard context, redaction, preview, no report traffic');
   // Negative reader cases and fully responsive release/document views.
   const offlineReader=await setup({doc:(path,method)=>method==='GET'?'offline':null});
   await offlineReader.open();await pg(offlineReader.p,'docs');await offlineReader.p.locator('[data-doc-open=openwrt-main]').click();
   await offlineReader.p.waitForFunction(()=>document.querySelector('#kb-body').getAttribute('aria-busy')==='false');
   A.ok((await offlineReader.p.locator('#kb-warning').innerText()).includes('Полный текст недоступен'));
   A.equal(offlineReader.requests.filter(x=>x[0]==='GET'&&x[1].includes('raw.githubusercontent')).length,1);record('offline reader local fallback and bounded GET');
   const langReader=await setup({locale:'zh-CN',doc:(path,method)=>method==='GET'&&path.endsWith('.zh-CN.md')?'notfound':null});
   await langReader.open();await pg(langReader.p,'docs');await langReader.p.locator('[data-doc-open=openwrt-main]').click();await langReader.p.waitForFunction(()=>document.querySelector('#kb-body').getAttribute('aria-busy')==='false');
   A.ok((await langReader.p.locator('#kb-source').getAttribute('href')).endsWith('README.en.md'));A.ok((await langReader.p.locator('#kb-warning').innerText()).includes('English'));record('reader missing translation fallback');
   const navLang=await setup({doc:(path,method)=>method==='GET'?{body:'# Guide\n\n[English](README.en.md)\n\n[Русский](README.md)'}:null});
   await navLang.open();await pg(navLang.p,'docs');await navLang.p.locator('[data-doc-open=openwrt-main]').click();await navLang.p.locator('#kb-body a').filter({hasText:'English'}).click();await navLang.p.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#kb-source').href.endsWith('README.en.md')&&document.querySelector('#kb-body').getAttribute('aria-busy')==='false');
   record('Markdown native language navigation');
   for(const code of ['ru','en','zh-CN']){
     await r.locator('#language summary').click();await r.locator('[data-language="'+code+'"]').click();
     for(const [w,h] of [[320,568],[390,844],[844,390],[1280,800]]){
       await r.setViewportSize({width:w,height:h});
       for(const lt of [false,true]){
         if(await r.locator('body').evaluate(e=>e.classList.contains('light'))!==lt)await r.locator('#theme').click();
         await pg(r,'projects');await r.locator('.release-center-cta [data-release-open]').click();await r.locator('#rc-panel .rc-release-card').first().waitFor();
         A.equal(await r.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('new view locale/theme/viewport');
         await r.locator('#rc-panel .rc-release-card button').first().click();await r.locator('#rc-panel .rc-asset').first().waitFor();
         A.equal(await r.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('new view locale/theme/viewport');
         await pg(r,'docs');A.equal(await r.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('new view locale/theme/viewport');
         await r.locator('[data-doc-open=openwrt-main]').click();await r.locator('#kb-body table').waitFor();
         A.equal(await r.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('new view locale/theme/viewport');
       }
     }
   }
   A.deepEqual(errors,[]);console.log(JSON.stringify({engine,version:b.version(),checks:Object.fromEntries(statuses),uncaughtErrors:errors.length},null,2));
 }finally{await b.close();srv.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

