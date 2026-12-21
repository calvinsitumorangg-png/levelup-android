/* Level Up Planner: login Supabase + sinkronisasi realtime dua arah. Dimuat setelah script utama. */
(function(){
const CFG=window.CFG||{},sb=CFG.url&&CFG.key&&window.supabase?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
let U=null,Q={},SNAP={},ch=null,busy=false,tm=null,lastErr='',lo=false,mode='in',em='';
const LS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},LW=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const strip=r=>r.map(({last,...x})=>x),isD=k=>k.startsWith('done:')||k.startsWith('mood:');
function keysOf(s){const o={name:s.name||'',habits:s.habits||[],tasks:s.tasks||[],courses:s.courses||[],assign:s.assign||[],books:s.books||[],rem:strip(s.rem||[]),wl:!!s.wl};for(const d in s.done)o['done:'+d]=s.done[d];for(const d in s.mood)o['mood:'+d]=s.mood[d];return o}
const snapOf=s=>{const o={},k=keysOf(s);for(const x in k)o[x]=JSON.stringify(k[x]);return o};
const n=()=>Object.keys(Q).length;
function label(){if(!sb)return 'Tersimpan otomatis';if(!navigator.onLine)return 'Offline'+(n()?' \u00b7 '+n()+' tertunda':'');if(busy)return 'Menyinkronkan...';if(lastErr)return 'Gagal sinkron, mencoba lagi';return n()?n()+' tertunda':'Tersinkron \u2713'}
function paint(){const e=document.getElementById('sv');if(e)e.textContent=label();const c=document.getElementById('cst');if(c)c.textContent=label()}
const sched=()=>{clearTimeout(tm);tm=setTimeout(flush,700)};
/* dipanggil save() sebelum menulis ke localStorage: deteksi key yang berubah dan masukkan ke antrean */
window.onSave=function(){if(!U)return;S._ts=S._ts||{};const now=Date.now(),cur=snapOf(S);let c=false;
for(const k in cur)if(SNAP[k]!==cur[k]){S._ts[k]=now;Q[k]={ts:now,del:false};c=true}
for(const k in SNAP)if(!(k in cur)){S._ts[k]=now;Q[k]={ts:now,del:true};c=true}
SNAP=cur;if(c){LW(K+'.q',Q);sched()}paint()};
async function flush(){if(!sb||!U||busy||!navigator.onLine)return paint();const ks=Object.keys(Q);if(!ks.length)return paint();busy=true;paint();
try{const cur=keysOf(S);for(let i=0;i<ks.length;i+=100){const rows=ks.slice(i,i+100).map(k=>({user_id:U.id,key:k,value:Q[k].del?null:cur[k]??null,deleted:!!Q[k].del,ts:Q[k].ts}));
const {error}=await sb.from('records').upsert(rows,{onConflict:'user_id,key'});if(error)throw error;rows.forEach(r=>{if(Q[r.key]&&Q[r.key].ts===r.ts)delete Q[r.key]})}lastErr=''}
catch(e){lastErr=String(e.message||e)}finally{LW(K+'.q',Q);busy=false;paint()}
if(!lastErr&&n())sched();if(lastErr)setTimeout(flush,15000)}
/* terapkan data dari cloud: hanya jika lebih baru (last-write-wins per key) */
function apply(r){S._ts=S._ts||{};const k=r.key,ts=Number(r.ts);if(!(ts>(S._ts[k]||0)))return false;const v=r.deleted?null:r.value;
if(isD(k)){const m=k[0]=='d'?'done':'mood',d=k.slice(5);S[m]=S[m]||{};if(v==null)delete S[m][d];else S[m][d]=v}
else if(k=='rem'){const old=Object.fromEntries((S.rem||[]).map(x=>[x.id,x]));S.rem=(v||[]).map(x=>({...x,last:(old[x.id]||{}).last||''}))}
else if(['name','habits','tasks','courses','assign','books','wl'].includes(k))S[k]=v==null?(k=='name'?'':k=='wl'?false:[]):v;else return false;
S._ts[k]=ts;const nk=keysOf(S);if(k in nk)SNAP[k]=JSON.stringify(nk[k]);else delete SNAP[k];if(Q[k]&&Q[k].ts<=ts)delete Q[k];return true}
function after(){LW(K,S);LW(K+'.q',Q);const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render(true);paint()}
async function pull(){if(!sb||!U||!navigator.onLine)return;try{let from=0,c=false;for(;;){const {data,error}=await sb.from('records').select('key,value,deleted,ts').eq('user_id',U.id).order('key').range(from,from+999);if(error)throw error;data.forEach(r=>{if(apply(r))c=true});if(data.length<1000)break;from+=1000}if(c)after();lastErr=''}catch(e){lastErr=String(e.message||e)}paint()}
const unsub=()=>{if(ch&&sb){sb.removeChannel(ch);ch=null}};
function sub(){unsub();ch=sb.channel('rec-'+U.id).on('postgres_changes',{event:'*',schema:'public',table:'records',filter:'user_id=eq.'+U.id},p=>{if(p.new&&p.new.key&&apply(p.new))after()}).subscribe(s=>{if(s==='SUBSCRIBED')pull().then(flush)})}
function enter(u){U=u;K='lvlup.v1.u.'+u.id;let s=LS(K),seed=false;if(!s){s=LS('lvlup.v1');seed=!!s}
S=s||dflt();['courses','assign','books','rem','tasks','habits'].forEach(k=>S[k]=S[k]||[]);S.mood=S.mood||{};S.done=S.done||{};S._ts=S._ts||{};Q=LS(K+'.q')||{};SNAP=snapOf(S);
if(seed){for(const x in keysOf(S)){S._ts[x]=1;Q[x]={ts:1,del:false}}LW(K,S);LW(K+'.q',Q)}
const o=document.getElementById('au');o&&o.remove();sel=TD();render();sub();paint()}
function leave(){unsub();U=null;Q={};SNAP={};K='lvlup.v1.guest';S=dflt();render();showAuth()}
async function logout(){await flush();if(n()&&!lo){lo=true;render(true);return}lo=false;unsub();try{localStorage.removeItem(K);localStorage.removeItem(K+'.q')}catch(e){}await sb.auth.signOut({scope:'local'})}
function showAuth(){let o=document.getElementById('au');if(!o){o=document.createElement('div');o.id='au';o.className='au';document.body.append(o)}drawAuth()}
function drawAuth(msg,load,info){const o=document.getElementById('au');if(!o)return;
o.innerHTML=`<div class="aw"><div class="lv" style="font-size:40px">\u26a1</div><h2 style="font-size:22px;margin:4px 0 2px">Level Up Planner</h2><p class="mu" style="margin:0 0 16px">${load?'Memuat sesi...':mode=='in'?'Masuk untuk menyinkronkan progresmu':'Buat akun baru'}</p>${load?'':`<input id="ae" type="email" autocomplete="email" placeholder="Email" value="${esc(em)}"><input id="apw" type="password" autocomplete="${mode=='in'?'current-password':'new-password'}" placeholder="Password (minimal 6 karakter)" style="margin-top:8px"><div class="mu" style="min-height:22px;margin:8px 0;color:${info?'var(--ac2)':'var(--bad)'}">${esc(msg||'')}</div><button class="btn" id="ab" style="width:100%">${mode=='in'?'Masuk':'Daftar'}</button><button class="btn g" id="at" style="width:100%;margin-top:8px">${mode=='in'?'Belum punya akun? Daftar':'Sudah punya akun? Masuk'}</button>`}</div>`;
if(!load){$('#ab').onclick=submit;$('#at').onclick=()=>{em=$('#ae').value;mode=mode=='in'?'up':'in';drawAuth()};$('#apw').onkeydown=e=>{if(e.key=='Enter')submit()}}}
async function submit(){em=$('#ae').value.trim();const p=$('#apw').value;if(!em||p.length<6)return drawAuth('Isi email dan password (minimal 6 karakter).');
if(!navigator.onLine)return drawAuth('Tidak ada internet. Login pertama kali butuh koneksi.');
const b=$('#ab');b.disabled=true;b.textContent='Memproses...';
try{if(mode=='in'){const {error}=await sb.auth.signInWithPassword({email:em,password:p});if(error)throw error}
else{const {data,error}=await sb.auth.signUp({email:em,password:p});if(error)throw error;if(!data.session){mode='in';return drawAuth('Akun dibuat. Cek email untuk konfirmasi, lalu masuk.',0,1)}}}
catch(x){drawAuth(x.message||'Terjadi kesalahan, coba lagi.')}}
window.acctCard=function(){if(!sb)return '<div class="c"><h2>Akun dan cloud</h2><p class="mu" style="margin:0">Sinkronisasi cloud belum dikonfigurasi, jadi aplikasi berjalan lokal. Isi config.js dengan URL dan anon key Supabase untuk mengaktifkannya.</p></div>';
return `<div class="c"><h2>Akun dan cloud</h2><p style="margin:0 0 4px">${esc(U?U.email:'')}</p><p class="mu" style="margin:0 0 12px">Status: <b id="cst">${label()}</b></p><div class="row"><button class="btn g" data-a="cs">Sinkronkan</button><button class="btn r" data-a="clo">${lo?'Ada data belum tersinkron. Ketuk lagi untuk keluar':'Keluar'}</button></div></div>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!sb)return;if(b.dataset.a=='cs')pull().then(flush);else if(b.dataset.a=='clo')logout()});
const st=document.createElement('style');st.textContent='.au{position:fixed;inset:0;z-index:50;background:var(--bg);display:grid;place-items:center;padding:calc(20px + env(safe-area-inset-top,0px)) 20px 20px;overflow:auto}.aw{width:100%;max-width:380px;text-align:center}';document.head.append(st);
if(sb){showAuth();drawAuth('',1);
sb.auth.onAuthStateChange((ev,s)=>{setTimeout(()=>{if(s&&s.user){if(!U||U.id!==s.user.id)enter(s.user)}else if(ev==='SIGNED_OUT'){U?leave():drawAuth()}else if(ev==='INITIAL_SESSION')drawAuth()},0)});
setTimeout(()=>{if(!U&&document.querySelector('#au .aw p')?.textContent=='Memuat sesi...')drawAuth()},5000);
const go=()=>pull().then(flush);addEventListener('online',()=>{paint();go()});addEventListener('offline',paint);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)go()});setInterval(()=>{if(U&&!document.hidden){flush()}},30000)}
})();
