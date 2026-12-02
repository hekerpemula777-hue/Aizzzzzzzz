const $ = id => document.getElementById(id);
let me = null, authMode = "login", toastTimer;
const api = async (url, options={}) => {
  const res = await fetch(url, { credentials:"same-origin", headers:{"Content-Type":"application/json", ...(options.headers||{})}, ...options });
  const type = res.headers.get("content-type") || "";
  if (!res.ok) { let data={}; try{data=type.includes("json")?await res.json():{error:"Permintaan gagal."}}catch{} throw new Error(data.error || "Permintaan gagal."); }
  return type.includes("json") ? res.json() : res;
};
function toast(msg, error=false){const e=$("toast");e.textContent=msg;e.className="toast show"+(error?" error":"");clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.className="toast",2800)}
function initials(s){return (s||"D").trim().slice(0,1).toUpperCase()}
function setUser(user){
  me=user||null;
  const name=me?(me.displayName||me.username):"Guest";
  $("welcome").textContent=me?`Halo, ${name}`:"Workspace";
  $("sideName").textContent=name;$("sideRole").textContent=me?(me.role==="admin"?"Administrator":"Member"):"Belum masuk";
  $("avatar").textContent=initials(name);$("profileAvatar").textContent=initials(name);
  $("profileHeading").textContent=name;$("profileHandle").textContent=me?"@"+me.username:"Belum masuk";
  $("displayName").value=me?me.displayName:"";$("username").value=me?me.username:"";
  $("theme").value=me?me.theme:"violet";$("themeStatus").textContent=me?me.theme:"Violet";
  $("accountStatus").textContent=me?"Aktif":"Guest";$("heroName").textContent=me?`Selamat datang kembali, ${name}.`:"Selamat datang di DevHub.";
  $("authBtn").innerHTML=me?"⇥ &nbsp; Logout":"⇥ &nbsp; Masuk / Daftar";
  document.body.dataset.theme=me?me.theme:"violet";
}
function showPage(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
$("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
function openAuth(mode="login"){authMode=mode;$("authDialog").showModal();setAuthMode(mode)}
function setAuthMode(mode){authMode=mode;document.querySelectorAll("[data-auth]").forEach(b=>b.classList.toggle("active",b.dataset.auth===mode));$("authTitle").textContent=mode==="login"?"Masuk ke DevHub":"Buat akun baru";$("authSub").textContent=mode==="login"?"Lanjutkan ke workspace kamu.":"Buat akun untuk menyimpan preferensi."; $("authSubmit").textContent=mode==="login"?"Masuk":"Daftar akun";$("authPass").value="";$("authMsg").textContent="";$("authPass").autocomplete=mode==="login"?"current-password":"new-password"}
document.querySelectorAll("[data-auth]").forEach(b=>b.onclick=()=>setAuthMode(b.dataset.auth));
$("authBtn").onclick=()=>me?logout():openAuth();$("logoutBtn").onclick=logout;$("closeAuth").onclick=()=>$("authDialog").close();
$("authForm").onsubmit=async e=>{e.preventDefault();const btn=$("authSubmit");btn.disabled=true;$("authMsg").textContent="Memproses...";
  try{if(authMode==="register"){await api("/api/auth/register",{method:"POST",body:JSON.stringify({username:$("authUser").value.trim(),password:$("authPass").value})});toast("Akun berhasil dibuat. Silakan masuk.");setAuthMode("login");}
  else{const data=await api("/api/auth/login",{method:"POST",body:JSON.stringify({username:$("authUser").value.trim(),password:$("authPass").value})});setUser(data.user);$("authDialog").close();toast("Berhasil masuk.");}
  }catch(err){$("authMsg").textContent=err.message;$("authMsg").style.color="#fda4af"}finally{btn.disabled=false}};
async function logout(){try{await api("/api/auth/logout",{method:"POST"});setUser(null);toast("Kamu sudah logout.");}catch(e){toast(e.message,true)}}
$("profileForm").onsubmit=async e=>{e.preventDefault();if(!me)return openAuth();try{const data=await api("/api/profile",{method:"PATCH",body:JSON.stringify({displayName:$("displayName").value.trim(),theme:$("theme").value})});setUser(data.user);$("profileMsg").textContent="Profil berhasil diperbarui.";toast("Pengaturan tersimpan.");}catch(err){$("profileMsg").textContent=err.message}};
$("suggestForm").onsubmit=async e=>{e.preventDefault();if(!me){openAuth();return}try{await api("/api/suggestions",{method:"POST",body:JSON.stringify({category:$("suggestCategory").value,body:$("suggestBody").value.trim()})});$("suggestBody").value="";$("suggestMsg").textContent="Terima kasih! Saran kamu sudah dikirim.";toast("Saran terkirim.");}catch(err){$("suggestMsg").textContent=err.message}};
document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>{showPage("tools");selectTool(b.dataset.tool)}));
const toolInfo={
password:["DEVELOPER UTILITY","Password generator","Buat kata sandi acak yang kuat di perangkat ini.","⌁"],
hash:["DEVELOPER UTILITY","Hash generator","Hitung digest SHA-1, SHA-256, atau SHA-512 dari teks yang kamu masukkan.","#"],
json:["DEVELOPER UTILITY","JSON formatter","Validasi dan rapikan struktur JSON.","{}"],
base64:["DEVELOPER UTILITY","Base64 encode / decode","Konversi teks UTF-8 ke Base64 atau sebaliknya.","⇄"],
uuid:["DEVELOPER UTILITY","UUID generator","Buat identifier UUID v4.","✳"],
regex:["DEVELOPER UTILITY","Regex tester","Uji regular expression terhadap teks contoh. Gunakan pola yang kamu pahami.",".*"],
timestamp:["DEVELOPER UTILITY","Timestamp converter","Konversi waktu Unix ke tanggal lokal atau sebaliknya.","◷"],
urlencode:["DEVELOPER UTILITY","URL encode / decode","Encode atau decode komponen URL.","↗"],
word:["TEXT UTILITY","Word counter","Hitung karakter, kata, dan baris.","Aa"],
case:["TEXT UTILITY","Text case converter","Ubah gaya huruf teks dengan cepat.","Aa"],
color:["DESIGN UTILITY","Color converter","Konversi HEX ke RGB dan RGB ke HEX.","◉"],
contrast:["ACCESSIBILITY","Contrast checker","Periksa rasio kontras dua warna untuk keterbacaan.","◐"],
markdown:["DEVELOPER UTILITY","Markdown preview","Pratinjau Markdown sederhana dengan output teks aman.","M↓"],
csv:["DATA UTILITY","CSV preview","Baca CSV sederhana dan tampilkan jumlah kolom serta baris.","▦"],
calc:["UTILITY","Calculator","Kalkulator aritmetika dasar. Tidak mengevaluasi kode JavaScript.","＋"],
diff:["DEVELOPER UTILITY","Text compare","Bandingkan dua teks per baris.","⇆"],
ip:["PUBLIC OSINT","Public IP lookup","Lihat metadata jaringan dari alamat IP publik. Bukan pelacak lokasi seseorang.","◎"],
dns:["PUBLIC OSINT","DNS lookup","Periksa record DNS domain publik menggunakan resolver DNS-over-HTTPS.","⌘"],
domain:["PUBLIC OSINT","Domain info","Ringkasan domain dari DNS publik. Masukkan domain yang boleh kamu periksa.","◈"],
headers:["PUBLIC OSINT","HTTP headers","Lihat header respons URL publik. Beberapa situs membatasi permintaan lintas-origin.","⇧"],
robots:["PUBLIC OSINT","Robots.txt viewer","Baca aturan robots.txt yang dipublikasikan pemilik website.","≡"],
sitemap:["PUBLIC OSINT","Sitemap viewer","Baca URL sitemap publik untuk memahami halaman yang dipublikasikan.","⌗"],
linkcheck:["PUBLIC OSINT","Link checker","Periksa apakah tautan merespons. Hasil dapat dipengaruhi CORS.","✓"],
media:["MEDIA LINKS","TikTok / YouTube link helper","Validasi dan buka tautan video. Untuk mengunduh, gunakan fitur resmi platform atau file milikmu sendiri.","▶"]
};
let activeTool="password";
const field=(label,id,placeholder="",type="text")=>`<label>${label}<input id="${id}" type="${type}" placeholder="${placeholder}"></label>`;
const area=(label,id,placeholder="")=>`<label>${label}<textarea id="${id}" placeholder="${placeholder}"></textarea></label>`;
const select=(label,id,opts)=>`<label>${label}<select id="${id}">${opts.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label>`;
const btn=(label,id="runTool")=>`<button class="btn btn-primary" type="button" id="${id}">${label}</button>`;
function selectTool(id){
 if(!toolInfo[id])return;activeTool=id;const info=toolInfo[id];$("toolGroup").textContent=info[0];$("toolTitle").textContent=info[1];$("toolDesc").textContent=info[2];$("toolSymbol").textContent=info[3];$("toolOutput").textContent="Hasil akan muncul di sini.";
 document.querySelectorAll(".tool-link").forEach(b=>b.classList.toggle("selected",b.dataset.tool===id));
 let f="";
 switch(id){
 case"password":f=select("Panjang password","pwLen",[["16","16 karakter"],["20","20 karakter"],["24","24 karakter"],["32","32 karakter"]])+`<label class="check"><input id="pwSymbols" type="checkbox" checked> Sertakan simbol</label>`+btn("Generate password");break;
 case"hash":f=area("Teks","inputText","Masukkan teks...")+select("Algoritma","hashAlg",[["SHA-256","SHA-256"],["SHA-384","SHA-384"],["SHA-512","SHA-512"],["SHA-1","SHA-1 (legacy)"]])+btn("Hitung hash");break;
 case"json":f=area("JSON input","inputText",'{"nama":"DevHub"}')+btn("Format JSON");break;
 case"base64":f=area("Teks / Base64","inputText","Masukkan teks...")+select("Aksi","baseAction",[["enc","Encode"],["dec","Decode"]])+btn("Proses");break;
 case"uuid":f=btn("Buat UUID");break;
 case"regex":f=field("Pola regex","regexPattern","contoh: ^[a-z]+$")+area("Teks uji","inputText","Teks untuk diuji")+field("Flags","regexFlags","gi")+btn("Uji regex");break;
 case"timestamp":f=field("Unix timestamp (kosong untuk sekarang)","inputText","1735689600")+btn("Konversi");break;
 case"urlencode":f=area("Teks / URL encoded","inputText","Teks yang akan dikonversi")+select("Aksi","urlAction",[["enc","Encode"],["dec","Decode"]])+btn("Konversi");break;
 case"word":case"case":case"markdown":f=area("Teks","inputText","Tulis atau tempel teks...")+ (id==="case"?select("Format","caseMode",[["upper","UPPERCASE"],["lower","lowercase"],["title","Title Case"],["sentence","Sentence case"]]):"")+btn(id==="word"?"Hitung":"Proses");break;
 case"color":f=field("HEX color","inputText","#8b5cf6")+btn("Konversi");break;
 case"contrast":f=field("Warna teks (HEX)","colorFg","#ffffff")+field("Warna latar (HEX)","colorBg","#111827")+btn("Cek kontras");break;
 case"csv":f=area("CSV input","inputText","nama,kota\\nAyu,Manado")+btn("Preview CSV");break;
 case"calc":f=field("Ekspresi matematika","inputText","(12 + 8) * 3")+btn("Hitung");break;
 case"diff":f=area("Teks A","diffA","Versi pertama")+area("Teks B","diffB","Versi kedua")+btn("Bandingkan");break;
 case"ip":f=field("Alamat IP (kosong = IP publik koneksi ini)","inputText","8.8.8.8")+btn("Lookup IP");break;
 case"dns":f=field("Domain","inputText","example.com")+select("Record","dnsType",[["A","A"],["AAAA","AAAA"],["MX","MX"],["TXT","TXT"],["NS","NS"],["CNAME","CNAME"]])+btn("Lookup DNS");break;
 case"domain":f=field("Domain publik","inputText","example.com")+btn("Periksa domain");break;
 case"headers":case"robots":case"sitemap":case"linkcheck":f=field("URL website publik","inputText","https://example.com")+btn("Periksa URL");break;
 case"media":f=field("Link TikTok / YouTube","inputText","https://...")+btn("Validasi tautan")+`<p class="muted">Tidak menghapus watermark, melewati login, atau mengakali pembatasan unduhan. Gunakan ekspor resmi kreator atau unduh dari sumber yang kamu miliki haknya.</p>`;break;
 }
 $("toolFields").innerHTML=f;
 const runBtn=$("runTool");if(runBtn)runBtn.onclick=()=>runTool(id);
}
function out(s){$("toolOutput").textContent=String(s)}
function hexToRgb(hex){const m=hex.trim().match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);if(!m)throw Error("Gunakan format HEX 6 digit, misalnya #aabbcc.");return m.slice(1).map(x=>parseInt(x,16))}
function luminance(rgb){const a=rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
async function runTool(id){
 const val=($("inputText")?.value||"").trim();
 try{
 switch(id){
 case"password":{const n=+$("pwLen").value,chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"+($("pwSymbols").checked?"!@#$%^&*()-_=+[]{}?":"");let s="";const r=crypto.getRandomValues(new Uint32Array(n));for(let x of r)s+=chars[x%chars.length];out(s);break}
 case"hash":{const bytes=await crypto.subtle.digest($("hashAlg").value,new TextEncoder().encode($("inputText").value));out([...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join(""));break}
 case"json":out(JSON.stringify(JSON.parse($("inputText").value),null,2));break;
 case"base64":out($("baseAction").value==="enc"?btoa(unescape(encodeURIComponent($("inputText").value))):decodeURIComponent(escape(atob($("inputText").value.trim()))));break;
 case"uuid":out(crypto.randomUUID());break;
 case"regex":{const re=new RegExp($("regexPattern").value,$("regexFlags").value);const matches=[...$("inputText").value.matchAll(re)];out(matches.length?matches.map(m=>`Match: ${m[0]} | index ${m.index}`).join("\n"):`Tidak ada kecocokan. Regex valid.`);break}
 case"timestamp":{const n=val?Number(val):Math.floor(Date.now()/1000);if(!Number.isFinite(n))throw Error("Timestamp tidak valid.");out(new Date(n*1000).toString()+"\nISO: "+new Date(n*1000).toISOString());break}
 case"urlencode":out($("urlAction").value==="enc"?encodeURIComponent($("inputText").value):decodeURIComponent($("inputText").value));break;
 case"word":out(`Karakter: ${$("inputText").value.length}\nKarakter tanpa spasi: ${$("inputText").value.replace(/\s/g,"").length}\nKata: ${$("inputText").value.trim()?$("inputText").value.trim().split(/\s+/).length:0}\nBaris: ${$("inputText").value? $("inputText").value.split(/\r\n|\r|\n/).length:0}`);break;
 case"case":{const t=$("inputText").value,m=$("caseMode").value;out(m==="upper"?t.toUpperCase():m==="lower"?t.toLowerCase():m==="title"?t.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()):t.charAt(0).toUpperCase()+t.slice(1).toLowerCase());break}
 case"color":{const rgb=hexToRgb(val);out(`HEX: #${rgb.map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase()}\nRGB: rgb(${rgb.join(", ")})`);break}
 case"contrast":{const a=luminance(hexToRgb($("colorFg").value)),b=luminance(hexToRgb($("colorBg").value)),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);out(`Contrast ratio: ${ratio.toFixed(2)}:1\nWCAG AA teks normal: ${ratio>=4.5?"LULUS":"BELUM LULUS"}\nWCAG AA teks besar: ${ratio>=3?"LULUS":"BELUM LULUS"}`);break}
 case"markdown":{const safe=$("inputText").value.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));out(safe.replace(/^### (.*)$/gm,"$1").replace(/^## (.*)$/gm,"$1").replace(/^# (.*)$/gm,"$1").replace(/\*\*(.*?)\*\*/g,"$1").replace(/\*(.*?)\*/g,"$1"));break}
 case"csv":{const rows=$("inputText").value.trim().split(/\r?\n/).map(x=>x.split(","));out(`Baris: ${rows.length}\nKolom header: ${(rows[0]||[]).length}\n\n`+rows.slice(0,21).map(r=>r.join("  |  ")).join("\n"));break}
 case"calc":{const expr=val;if(!/^[\d\s()+\-*/%.]+$/.test(expr))throw Error("Hanya angka dan operator matematika dasar yang diizinkan.");const tokens=expr.match(/\d+(?:\.\d+)?|[()+\-*/%]/g)||[];if(tokens.join("")!==expr.replace(/\s/g,""))throw Error("Ekspresi tidak valid.");const result=(function parse(){let i=0;function atom(){let t=tokens[i++];if(t==="("){let v=sum();if(tokens[i++]!==")")throw Error("Kurung tidak seimbang.");return v}if(t==="-")return -atom();if(t==="+")return atom();let n=Number(t);if(!Number.isFinite(n))throw Error("Angka tidak valid.");return n}function product(){let v=atom();while(["*","/","%"].includes(tokens[i])){let op=tokens[i++],n=atom();v=op==="*"?v*n:op==="/"?v/n:v%n}return v}function sum(){let v=product();while(["+","-"].includes(tokens[i])){let op=tokens[i++],n=product();v=op==="+"?v+n:v-n}return v}let v=sum();if(i!==tokens.length||!Number.isFinite(v))throw Error("Ekspresi tidak valid.");return v})();out(result);break}
 case"diff":{const a=$("diffA").value.split(/\r?\n/),b=$("diffB").value.split(/\r?\n/),n=Math.max(a.length,b.length),r=[];for(let i=0;i<n;i++)if(a[i]!==b[i])r.push(`Baris ${i+1}\n- ${a[i]??"(kosong)"}\n+ ${b[i]??"(kosong)"}`);out(r.length?r.join("\n\n"):"Tidak ada perbedaan.");break}
 case"ip":{const u=val?`https://ipwho.is/${encodeURIComponent(val)}`:"https://ipwho.is/";const d=await fetch(u).then(r=>r.json());if(!d.success)throw Error(d.message||"Lookup gagal.");out(`IP: ${d.ip}\nTipe: ${d.type}\nNegara: ${d.country}\nRegion: ${d.region}\nKota perkiraan: ${d.city}\nISP: ${d.connection?.isp||"-"}\nASN: ${d.connection?.asn||"-"}\nCatatan: data IP tidak menunjukkan alamat rumah atau identitas pemilik.`);break}
 case"dns":{const d=await fetch(`https://dns.google/resolve?name=${encodeURIComponent(val)}&type=${$("dnsType").value}`).then(r=>r.json());out(d.Answer?d.Answer.map(x=>`${x.name} TTL ${x.TTL} ${x.data}`).join("\n"):`Tidak ada record. Status DNS: ${d.Status}`);break}
 case"domain":{if(!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(val))throw Error("Masukkan nama domain yang valid.");const d=await fetch(`https://dns.google/resolve?name=${encodeURIComponent(val)}&type=A`).then(r=>r.json());out(`Domain: ${val}\nDNS status: ${d.Status}\nA records:\n${(d.Answer||[]).map(x=>x.data).join("\n")||"Tidak ditemukan"}\n\nInfo ini bersumber dari DNS publik, bukan data registran pribadi.`);break}
 case"headers":case"robots":case"sitemap":case"linkcheck":{const u=new URL(val);if(!["http:","https:"].includes(u.protocol))throw Error("Hanya URL HTTP/HTTPS.");if(id==="robots")u.pathname="/robots.txt";if(id==="sitemap")u.pathname="/sitemap.xml";let d;try{d=await fetch(u,{method:"GET"});}catch(e){throw Error("Browser atau situs membatasi CORS. Coba periksa URL secara manual.");}if(id==="headers")out(`Status: ${d.status}\n`+[...d.headers.entries()].map(x=>x.join(": ")).join("\n"));else{const t=await d.text();out(`URL: ${u.href}\nHTTP: ${d.status}\n\n${t.slice(0,6000)||"(kosong)"}`)}break}
 case"media":{const u=new URL(val);if(!/(^|\.)((youtube\.com)|(youtu\.be)|(tiktok\.com))$/i.test(u.hostname))throw Error("Tautan bukan domain TikTok atau YouTube yang dikenali.");out(`Tautan valid: ${u.href}\nPlatform: ${u.hostname.toLowerCase().includes("tiktok")?"TikTok":"YouTube"}\n\nGunakan YouTube Studio / Google Takeout atau fitur unduh resmi TikTok untuk konten milikmu. Untuk video orang lain, hormati izin kreator dan ketentuan platform.`);break}
 }
 }catch(e){out("Tidak dapat diproses: "+e.message)}
}
$("toolSearch").addEventListener("input",e=>{const q=e.target.value.toLowerCase();document.querySelectorAll(".tool-link").forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q));document.querySelectorAll(".tool-category").forEach(c=>{let n=c.nextElementSibling,visible=false;while(n&& !n.classList.contains("tool-category")){if(n.classList.contains("tool-link")&&!n.hidden)visible=true;n=n.nextElementSibling}c.hidden=!visible})});
async function init(){try{const d=await api("/api/me");setUser(d.user)}catch{setUser(null)}selectTool("password")}
init();
