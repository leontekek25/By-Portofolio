'use strict';
(()=>{
const LOCK='byportofolio_kunci',baca=()=>{try{return JSON.parse(localStorage.getItem(LOCK))}catch(_){return null}},tulis=v=>localStorage.setItem(LOCK,JSON.stringify(v));
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),acak=()=>crypto.getRandomValues(new Uint8Array(16));
const hash=async(p,salt)=>b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+p)));

// 1. Hapus akun: transaksinya dipindahkan, bukan ditolak
AKSI.hapusAkun=id=>{const a=D.akun.find(x=>x.id===id),lain=D.akun.filter(x=>x.id!==id);if(!lain.length)return toast('Minimal harus ada satu akun.');
form('Hapus akun '+esc(a.nama),[['ke','Pindahkan saldo awal dan transaksinya ke','select',lain[0].id,lain.map(x=>[x.id,x.nama])]],o=>{const t=D.akun.find(x=>x.id===o.ke);t.awal+=a.awal;
for(const x of D.tx){if(x.a===id)x.a=o.ke;if(x.ke===id)x.ke=o.ke}D.tx=D.tx.filter(x=>x.t!=='tf'||x.a!==x.ke);D.akun=D.akun.filter(x=>x.id!==id)});$('#dlg .p').textContent='Hapus akun'};

// 4. Investasi
const daftar=()=>{const m={};for(const t of by('out').filter(t=>t.kat==='Investasi')){const n=t.nama||t.cat||'Lainnya';m[n]=(m[n]||0)+t.n}
return Object.entries(m).map(([nama,modal])=>{const v=D.inv?.[nama];return{nama,modal,nilai:v?Math.max(0,v.n+modal-v.modal):modal}})};
function investasi(){const d=daftar(),m=d.reduce((s,x)=>s+x.modal,0),v=d.reduce((s,x)=>s+x.nilai,0),u=(a,b)=>`<b class="${a<b?'out':'in'}">${rp(a-b)} (${b?((a-b)/b*100).toFixed(1):0}%)</b>`;
return `<div class="grid">${card('Modal',`<div class="big">${rp(m)}</div>`)}${card('Nilai sekarang',`<div class="big">${rp(v)}</div>`)}${card('Untung / rugi',`<div class="big">${u(v,m)}</div>`)}</div>`+
card('Portofolio',d.map((x,i)=>`<div class="row"><span>${esc(x.nama)}<br><span class="m">Modal ${rp(x.modal)}, porsi ${v?Math.round(x.nilai/v*100):0}%</span></span><b>${rp(x.nilai)}</b>${u(x.nilai,x.modal)}${btn('nilai',i,'Perbarui nilai')}</div>`).join(''))+`<div>${btn('beli','','+ Beli investasi')}</div>`}
AKSI.beli=()=>form('Beli investasi',[['nama','Nama (misal: Emas, Reksa Dana)','text'],['n','Nominal','uang'],['a','Sumber dana','select',D.akun[0].id,opsiAkun()],['tgl','Tanggal','date',today()]],o=>{o.nama=o.nama.trim();if(!o.nama)return 'Isi nama investasi.';if(cek(o))return cek(o);D.tx.push({id:uid(),t:'out',kat:'Investasi',cat:'Beli '+o.nama,...o})});
AKSI.nilai=i=>{const x=daftar()[i];form('Nilai sekarang: '+esc(x.nama),[['n','Nilai saat ini','uang',x.nilai]],o=>{(D.inv??={})[x.nama]={n:o.n,modal:x.modal}})};

// 2. Profil, 3. Keamanan
function profil(){const p=D.profil||{},k=baca(),r=(l,v)=>`<div class="row"><span class="m">${l}</span><b>${esc(v||'Belum diisi')}</b></div>`;
return card('Profil',`<div class="avatar">${esc((D.nama.trim()[0]||'?').toUpperCase())}</div>`+r('Nama',D.nama)+r('Email',p.email)+r('Nomor HP',p.hp)+r('Pekerjaan',p.kerja)+r('Jumlah akun',String(D.akun.length))+r('Jumlah transaksi',String(D.tx.length))+btn('ubahProfil','','Ubah profil'))+
card('Keamanan',`<p class="m">Kunci tampilan di perangkat ini. Data tidak dienkripsi.</p><div class="row">${btn('pasang','',k?'Ganti sandi':'Pasang sandi')}${k?btn('jari','',k.cred?'Daftarkan ulang sidik jari':'Aktifkan sidik jari')+btn('kunci','','Kunci sekarang')+btn('lepas','','Matikan kunci'):''}</div>`)}
AKSI.ubahProfil=()=>{const p=D.profil||{};form('Ubah profil',[['nama','Nama','text',D.nama],['email','Email','email',p.email],['hp','Nomor HP','tel',p.hp],['kerja','Pekerjaan','text',p.kerja]],({nama,...o})=>{if(!nama.trim())return 'Isi nama.';D.nama=nama;D.profil=o})};
AKSI.pasang=()=>form('Sandi kunci (minimal 4 karakter)',[['s','Sandi baru','password'],['u','Ulangi sandi','password']],o=>{if(o.s.length<4)return 'Minimal 4 karakter.';if(o.s!==o.u)return 'Sandi tidak sama.';const salt=b64(acak());hash(o.s,salt).then(h=>{tulis({...baca(),salt,h});render()})});
AKSI.lepas=()=>{localStorage.removeItem(LOCK);render();toast('Kunci dimatikan')};
AKSI.jari=async()=>{try{const c=await navigator.credentials.create({publicKey:{challenge:acak(),rp:{name:'By Portofolio'},user:{id:acak(),name:'pemilik',displayName:D.nama},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'}}});tulis({...baca(),cred:b64(c.rawId)});render();toast('Sidik jari aktif')}catch(_){toast('Gagal. Perlu alamat https dan perangkat bersensor.')}};
const L=document.createElement('dialog');L.oncancel=e=>e.preventDefault();document.body.append(L);
const buka=()=>{document.body.classList.remove('terkunci');L.close()};
AKSI.kunci=()=>{const k=baca();if(!k||L.open)return;document.body.classList.add('terkunci');
L.innerHTML=`<form><h2>Aplikasi terkunci</h2><label>Sandi<input type="password" autocomplete="current-password"></label><div class="row"><button class="p">Buka</button>${k.cred?'<button type="button" id="fp">Pakai sidik jari</button>':''}</div><p class="m">Lupa sandi? Hapus data situs ini di browser, lalu masuk lagi.</p></form>`;L.showModal();
L.firstChild.onsubmit=async e=>{e.preventDefault();await hash(L.querySelector('input').value,k.salt)===k.h?buka():toast('Sandi salah.')};
const f=L.querySelector('#fp');if(f)f.onclick=async()=>{try{await navigator.credentials.get({publicKey:{challenge:acak(),allowCredentials:[{type:'public-key',id:un(k.cred)}],userVerification:'required'}});buka()}catch(_){toast('Sidik jari gagal. Pakai sandi.')}}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)AKSI.kunci()});

// 5. Bantuan
const FAQ=[['Transaksi tidak bisa dihapus','Jika piutang atau utang sudah lunas, hapus pelunasannya dulu.'],['Data tidak sama di HP dan laptop','Pastikan masuk dengan akun yang sama dan statusnya Tersinkron.'],['Bot Telegram tidak membalas','Periksa webhook dan secret di Cloudflare sesuai PANDUAN.'],['Sidik jari gagal','Buka lewat alamat https, bukan file di komputer.']];
const bantuan=()=>card('Tanya AI',`<label>Ceritakan masalahnya<input id="tanya" maxlength="500"></label>${btn('tanya','','Kirim')}<p id="jawab" style="white-space:pre-wrap"></p>`)+card('Masalah umum',FAQ.map(([q,a])=>`<details><summary>${q}</summary><p class="m">${a}</p></details>`).join(''));
AKSI.tanya=async()=>{const q=$('#tanya').value.trim(),j=$('#jawab');if(!q)return;if(!window.tanyaAI)return j.textContent='AI belum tersambung. Isi supabase-config.js dan pasang Worker sesuai PANDUAN.';j.textContent='Menjawab…';try{j.textContent=await window.tanyaAI(q)}catch(_){j.textContent='Gagal menghubungi AI. Periksa Worker dan koneksi.'}};

PAGES.push(['Investasi','trending-up'],['Profil','user'],['Bantuan AI','bot']);VIEW.push(investasi,profil,bantuan);
const s=document.createElement('style');s.textContent='.terkunci>nav,.terkunci>header,.terkunci>main,.terkunci>#dlg{visibility:hidden}.avatar{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:28px;font-weight:800;background:linear-gradient(135deg,var(--a1),var(--a2))}';document.head.append(s);
render();AKSI.kunci();
})();
