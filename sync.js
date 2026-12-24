'use strict';
(()=>{const C=window.CFG;if(!C?.url||!C.key)return; // belum diisi: mode lokal
if(!window.supabase){toast('Supabase gagal dimuat. Periksa internet, lalu muat ulang.');return}
const sb=supabase.createClient(C.url,C.key),BASE=KEY+'_base',J=JSON.stringify,local=save;
let user,busy,timer;
const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
const eq=(a,b)=>J(sort(a))===J(sort(b));
window.merge=function m(b,l,r){if(eq(l,b))return r;if(eq(r,b)||eq(l,r))return l;
if(Array.isArray(l)&&Array.isArray(r)){const f=(a,i)=>a?.find(x=>x.id===i);return[...new Set([...r,...l].map(x=>x.id))].map(i=>m(f(b,i),f(l,i),f(r,i))).filter(Boolean)}
if(l&&r&&typeof l==='object'&&typeof r==='object'){const o={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=m(b?.[k],l[k],r[k]);if(v!==undefined)o[k]=v}return o}return l};
const status=t=>{const e=$('#sync');if(e)e.textContent=t};
const base=()=>{try{const x=JSON.parse(localStorage.getItem(BASE));return x?.u===user.id?x.d:null}catch(_){return null}};
async function sync(){if(!user||busy)return;busy=true;status('Menyimpan…');try{
for(let i=0;i<3;i++){const{data:row,error}=await sb.from('data').select('payload,updated_at').eq('user_id',user.id).maybeSingle();if(error)throw error;
let b=base(),next=D;
if(row){if(!b){if(!D.tx.length||confirm('Pakai data cloud? Pilih Batal untuk mengunggah data perangkat ini.'))next=row.payload}else next=merge(b,D,row.payload)}
if(!valid(next))throw 0;
if(!eq(next,D)){D=next;local()}
const sent=JSON.parse(J(D));
if(!row){const r=await sb.from('data').insert({user_id:user.id,payload:sent});if(r.error)continue}
else if(!eq(sent,row.payload)){const r=await sb.from('data').update({payload:sent}).eq('user_id',user.id).eq('updated_at',row.updated_at).select('user_id');if(r.error)throw r.error;if(!r.data.length)continue}
localStorage.setItem(BASE,J({u:user.id,d:sent}));status('Tersinkron');break}
}catch(e){status(navigator.onLine?'Gagal sinkron':'Offline')}busy=false}
save=()=>{local();status('Belum terkirim');clearTimeout(timer);timer=setTimeout(sync,800)};
const btnH=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;$('header').append(b);return b};
btnH('',sync).id='sync';
btnH('Keluar',async()=>{await sync();if(!eq(base(),D)&&!confirm('Ada data di perangkat ini yang belum terkirim ke cloud. Tetap keluar? Data itu akan hilang.'))return;await sb.auth.signOut();localStorage.removeItem(KEY);localStorage.removeItem(BASE);location.reload()});
btnH('Analisis AI',async()=>{if(!C.worker)return toast('Alamat Worker belum diisi.');toast('Menganalisis…');try{
const b=today().slice(0,7),ringkasan={bulan:b,pemasukan:masuk(b),pengeluaran:keluar(b),perKategori:katKeluar(b),anggaran:D.anggaran[b]||{},totalSaldo:total()};
const{data}=await sb.auth.getSession(),r=await fetch(C.worker.replace(/\/$/,'')+'/ai',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token},body:J(ringkasan)}),j=await r.json();
$('#dlg').innerHTML=`<h2>Analisis bulan ini</h2><p style="white-space:pre-wrap">${esc(j.hasil||j.error)}</p><p class="m">Periksa kembali angka penting.</p>${btn('tutup','','Tutup')}`;$('#dlg').showModal()}catch(e){toast('Analisis gagal. Periksa alamat Worker dan ALLOWED_ORIGIN.')}});
window.tanyaAI=async q=>{const{data}=await sb.auth.getSession(),r=await fetch(C.worker.replace(/\/$/,'')+'/ai',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token},body:J({tanya:q})}),j=await r.json();return j.hasil||j.error};
function login(){const d=document.createElement('dialog');d.oncancel=e=>e.preventDefault();d.innerHTML='<form><h2>Masuk</h2><label>Email<input name="email" type="email" required></label><label>Kata sandi<input name="password" type="password" required></label><button class="p">Masuk</button></form>';
document.body.append(d);$('#main').hidden=true;d.showModal();d.firstChild.onsubmit=async e=>{e.preventDefault();const{data,error}=await sb.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));if(error)return alert('Gagal masuk: '+error.message);user=data.user;d.remove();$('#main').hidden=false;sync()}}
sb.auth.getSession().then(({data})=>{user=data.session?.user;user?sync():login()});
setInterval(sync,20000);addEventListener('focus',sync);addEventListener('online',sync)})();
