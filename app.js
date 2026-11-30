const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let records=[], findings=[];
const aliases={time:["timestamp","datetime","date","waktu","tanggal","created_at","time"],user:["operator","admin","username","user","actor","nama operator","oleh"],action:["activity","action","event","aktivitas","aksi","jenis aktivitas","detail"],detail:["details","description","keterangan","catatan","komentar"],old:["old_value","before","saldo_lama","nilai_lama","rekening_lama","data_lama"],new:["new_value","after","saldo_baru","nilai_baru","rekening_baru","data_baru"],ip:["ip","ip_address","alamat_ip"],affected:["affected user","affected_user","pemain terdampak"],type:["tipe","type","log type"]};
function norm(s){return String(s??"").replace(/^\uFEFF/,"").toLowerCase().trim().replace(/[\s_-]+/g,"")}
function classify(s){let x=String(s||"").toLowerCase();
if(/login|sign.?in|masuk/.test(x))return"Login";
if(/logout|sign.?out|keluar/.test(x))return"Logout";
if(/withdrawal|withdraw|penarikan|automatic withdrawal|transfer to automatic/.test(x))return"Penarikan / Withdrawal";
if(/deposit|setoran/.test(x))return"Deposit";
if(/saldo|balance/.test(x))return"Perubahan saldo";
if(/hapus|delete|remove/.test(x))return"Hapus data";
if(/rekening|nama bank|nomor rekening|bank account/.test(x))return"Perubahan rekening";
if(/password|kata sandi/.test(x))return"Perubahan password";
if(/status pemain|lock|unlock/.test(x))return"Perubahan status pemain";
if(/perbarui|update|edit|ubah|modify/.test(x))return"Edit data pemain";
if(/tambah pemain|create player|add player/.test(x))return"Tambah pemain";
return"Lainnya"}

function parseCSV(text){let rows=[],row=[],v="",q=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){v+='"';i++}else q=!q}else if(c===','&&!q){row.push(v);v=""}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);if(row.some(x=>x.trim()))rows.push(row);row=[];v=""}else v+=c}row.push(v);if(row.some(x=>x.trim()))rows.push(row);return rows}
function getCol(headers,key){let opts=aliases[key].map(norm);return headers.findIndex(h=>opts.includes(norm(h)))}
function parseDate(v){if(!v)return null;let d=new Date(v);if(!isNaN(d))return d;let m=String(v).match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(.*)$/);if(m)return new Date(`${m[3]}-${m[2]}-${m[1]}${m[4]||""}`);return null}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function analyze(rows){let h=rows[0]||[],idx={};for(let k in aliases)idx[k]=getCol(h,k);
if(idx.action<0){toast("Kolom aktivitas tidak ditemukan. Kolom Detail pada log kamu sudah didukung.");return}
records=rows.slice(1).map((r,i)=>{let val=k=>idx[k]>=0?(r[idx[k]]||"").trim():"";
let action=val("action"), sourceType=val("type"), affected=val("affected"), comment=val("detail");
let details=[sourceType?("Tipe: "+sourceType):"",affected?("Affected User: "+affected):"",comment?("Komentar: "+comment):""].filter(Boolean).join(" | ");
let old="",neu="";let change=action.match(/:([^:,]+):\[([^\]]*)\]\s*->\s*\[([^\]]*)\]/);if(change){old=change[2];neu=change[3]}
return {id:i+1,time:val("time"),date:parseDate(val("time")),user:val("user")||"Tidak diketahui",affected,action,category:classify(action),detail:details||action,old:val("old")||old,new:val("new")||neu,ip:val("ip"),sourceType,raw:r}}).filter(x=>x.time||x.action||x.user);
findings=[];records.forEach(r=>{
if(!r.date)findings.push({type:"Waktu tidak valid / kosong",desc:"Catatan ini tidak memiliki waktu yang dapat dibaca.",r});
if(r.user==="Tidak diketahui")findings.push({type:"Identitas operator tidak tersedia",desc:"Nama operator tidak ditemukan pada baris log ini.",r});
if(["Edit data pemain","Hapus data","Perubahan rekening","Perubahan password","Perubahan status pemain","Tambah pemain"].includes(r.category))findings.push({type:r.category+" terdeteksi",desc:`Log mencatat: ${r.action}. Periksa otorisasi dan bukti pada sistem sumber.`,r});
if(r.old&&r.new&&r.old!==r.new)findings.push({type:"Nilai sebelum dan sesudah berbeda",desc:`Perubahan dari "${r.old}" menjadi "${r.new}". Pastikan perubahan sesuai otorisasi.`,r});
});
let sorted=records.filter(x=>x.date).slice().sort((a,b)=>a.date-b.date);for(let i=1;i<sorted.length;i++)if(sorted[i].date<sorted[i-1].date)findings.push({type:"Urutan waktu tidak konsisten",desc:"Periksa zona waktu atau urutan ekspor log.",r:sorted[i]});
render()}

function render(){let today=new Date().toDateString();$("#statTotal").textContent=records.length;$("#statOperators").textContent=new Set(records.map(x=>x.user).filter(x=>x!=="Tidak diketahui")).size;$("#statFindings").textContent=findings.length;$("#statToday").textContent=records.filter(x=>x.date&&x.date.toDateString()===today).length;$("#sideFindings").textContent=findings.length;
let cats=["Login","Logout","Penarikan / Withdrawal","Deposit","Perubahan rekening","Perubahan password","Perubahan status pemain","Edit data pemain","Hapus data","Lainnya"];let counts=cats.map(c=>[c,records.filter(r=>r.category===c).length]);let max=Math.max(1,...counts.map(x=>x[1]));$("#categoryBars").innerHTML=records.length?counts.map(([n,v])=>`<div class="bar-row"><span>${n}</span><div class="bar-track"><div class="bar-fill" style="width:${v/max*100}%"></div></div><b>${v}</b></div>`).join(""):'Belum ada data untuk dianalisis.';
let recent=records.slice().sort((a,b)=>(b.date?.getTime()||0)-(a.date?.getTime()||0)).slice(0,5);$("#recentList").innerHTML=recent.length?recent.map(r=>`<div class="recent-item"><span class="dot"></span><div><b>${escapeHTML(r.category)} · ${escapeHTML(r.user)}</b><small>${escapeHTML(r.time)} — ${escapeHTML(r.detail||r.action)}</small></div></div>`).join(""):'Impor file log untuk melihat aktivitas.';
renderTable();renderFindings()}
function filtered(){let q=$("#searchInput").value.toLowerCase(),t=$("#typeFilter").value,d=$("#dateFilter").value;return records.filter(r=>(!q||[r.user,r.action,r.detail,r.ip].join(" ").toLowerCase().includes(q))&&(!t||r.category===t)&&(!d||(r.date&&r.date.toISOString().slice(0,10)===d)))}
function renderTable(){let arr=filtered();$("#logCount").textContent=`${arr.length} dari ${records.length} catatan`;$("#logTable").innerHTML=arr.length?arr.slice().reverse().map(r=>`<tr><td>${escapeHTML(r.time||"—")}</td><td><b>${escapeHTML(r.user)}</b>${r.ip?`<small>${escapeHTML(r.ip)}</small>`:""}</td><td>${escapeHTML(r.category)}<small>${escapeHTML(r.action)}</small></td><td>${escapeHTML(r.detail||"—")}${r.old||r.new?`<small>${escapeHTML(r.old)} → ${escapeHTML(r.new)}</small>`:""}</td><td><span class="status ${["Edit transaksi","Edit data pemain","Hapus data","Perubahan rekening","Perubahan password","Perubahan status pemain","Tambah pemain"].includes(r.category)?"review":""}">${["Edit transaksi","Edit data pemain","Hapus data","Perubahan rekening","Perubahan password","Perubahan status pemain","Tambah pemain"].includes(r.category)?"Perlu diperiksa":"Tercatat"}</span></td></tr>`).join(""):'<tr><td colspan="5" class="empty-cell">Tidak ada catatan sesuai filter.</td></tr>'}
function renderFindings(){$("#findingList").innerHTML=findings.length?findings.map(f=>`<article class="finding"><h3>⚑ ${escapeHTML(f.type)}</h3><p>${escapeHTML(f.desc)}</p><div class="meta">${escapeHTML(f.r.time||"Waktu tidak tersedia")} · ${escapeHTML(f.r.user)} · ${escapeHTML(f.r.action)}</div></article>`).join(""):'<div class="panel empty-state">Tidak ada temuan dari aturan pemeriksaan yang aktif.</div>'}
function toast(s){let t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function csvEscape(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function download(name,content,type="text/csv;charset=utf-8"){let a=document.createElement("a"),url=URL.createObjectURL(new Blob(["\ufeff"+content],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function exportRows(rows,name){let data=[["Waktu","Operator","Aktivitas","Kategori","Detail","Nilai lama","Nilai baru","IP"],...rows.map(r=>[r.time,r.user,r.action,r.category,r.detail,r.old,r.new,r.ip])];download(name,data.map(row=>row.map(csvEscape).join(",")).join("\r\n"))}
function openFile(){ $("#fileInput").click()}
$("#uploadTop").onclick=$("#uploadMain").onclick=openFile;
$("#fileInput").addEventListener("change",async e=>{let f=e.target.files[0];if(!f)return;if(!f.name.toLowerCase().endsWith(".csv")){toast("Versi ini menerima file CSV.");return}let txt=await f.text();let rows=parseCSV(txt);if(rows.length<2){toast("File CSV kosong atau format tidak terbaca.");return}analyze(rows);toast(`${records.length} baris log berhasil diproses.`);e.target.value=""});
$$(".nav").forEach(b=>b.onclick=()=>showView(b.dataset.view));$$("[data-go]").forEach(b=>b.onclick=()=>showView(b.dataset.go));
function showView(v){$$(".view").forEach(x=>x.classList.toggle("active",x.id===v));$$(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view===v));$("#pageTitle").textContent=({dashboard:"Dashboard Audit",logs:"Log Aktivitas",findings:"Temuan Audit",guide:"Panduan Data Audit"})[v]}
["searchInput","typeFilter","dateFilter"].forEach(id=>$("#"+id).addEventListener("input",renderTable));$("#clearFilters").onclick=()=>{$("#searchInput").value=$("#typeFilter").value=$("#dateFilter").value="";renderTable()};
$("#exportFindings").onclick=()=>{if(!findings.length){toast("Belum ada temuan untuk diekspor.");return}let rows=[["Jenis temuan","Waktu","Operator","Aktivitas","Keterangan"],...findings.map(f=>[f.type,f.r.time,f.r.user,f.r.action,f.desc])];download("temuan-audit.csv",rows.map(r=>r.map(csvEscape).join(",")).join("\r\n"))};
$("#downloadSample").onclick=()=>download("contoh-log-audit.csv","timestamp,operator,activity,details,old_value,new_value,ip\r\n2026-11-30 08:15:00,admin01,login,Login berhasil,,,192.168.1.10\r\n2026-11-30 09:20:00,op02,perubahan saldo,Saldo akun berubah,1000000,500000,192.168.1.11\r\n2026-11-30 10:05:00,admin01,hapus data,Menghapus transaksi TRX-001,,,192.168.1.10");
if("serviceWorker"in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
