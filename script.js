const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const nav=$("#nav"),toggle=$("#navToggle");
toggle.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.textContent=open?"×":"☰"});
$$("nav a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");toggle.textContent="☰"}));
addEventListener("scroll",()=>{const max=document.documentElement.scrollHeight-innerHeight;$("#scrollbar").style.width=(max>0?scrollY/max*100:0)+"%"});

// Full-screen photo/video viewer
const viewer=$("#viewer"),viewerBody=$("#viewerBody");
function openViewer(src,type,title){
 viewerBody.replaceChildren();
 const media=document.createElement(type==="video"?"video":"img");
 media.src=src;
 if(type==="video"){media.controls=true;media.autoplay=true;media.playsInline=true}
 else media.alt=title||"ACRORACERZ memory";
 viewerBody.append(media);$("#viewerCaption").textContent=title||"ACRORACERZ ARCHIVE";
 viewer.classList.add("open");viewer.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";
}
function closeViewer(){
 viewer.classList.remove("open");viewer.setAttribute("aria-hidden","true");
 viewerBody.querySelectorAll("video").forEach(v=>v.pause());viewerBody.replaceChildren();document.body.style.overflow="";
}
$("#viewerClose").addEventListener("click",closeViewer);
viewer.addEventListener("click",e=>{if(e.target===viewer)closeViewer()});
addEventListener("keydown",e=>{if(e.key==="Escape")closeViewer()});
function bindCard(card){
 if(card.dataset.bound==="1")return;
 card.dataset.bound="1";
 card.addEventListener("click",()=>openViewer(card.dataset.src,card.dataset.type,card.dataset.title||card.innerText.trim()));
}
$$(".open-media").forEach(bindCard);

// Gallery filters and search
let activeFilter="all";
function refreshGallery(){
 const q=$("#search").value.trim().toLowerCase();let count=0;
 $$(".gallery-card").forEach(card=>{
  const matchesType=activeFilter==="all"||card.dataset.kind===activeFilter;
  const matchesText=((card.dataset.title||"")+" "+card.innerText).toLowerCase().includes(q);
  const show=matchesType&&matchesText;card.hidden=!show;if(show)count++;
 });
 $("#noResults").hidden=count>0;
 $("#totalCount").textContent=String($$(".gallery-card").length).padStart(2,"0");
}
$$(".filter").forEach(btn=>btn.addEventListener("click",()=>{
 activeFilter=btn.dataset.filter;$$(".filter").forEach(b=>b.classList.toggle("active",b===btn));refreshGallery();
}));
$("#search").addEventListener("input",refreshGallery);

// Browser-local archive (IndexedDB): additions persist on this device/browser.
const DB="acroracerz-v4-archive",STORE="media";let db;
function connectDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"id",autoIncrement:true})};
  req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error);
 });
}
function makeAddedCard(item){
 const url=URL.createObjectURL(item.file),isVideo=item.type.startsWith("video/");
 const card=document.createElement("button");card.className="gallery-card"+(isVideo?" gallery-video":"");
 card.dataset.kind=isVideo?"video":"image";card.dataset.src=url;card.dataset.type=isVideo?"video":"image";card.dataset.title=item.name;
 const media=document.createElement(isVideo?"video":"img");media.src=url;
 if(isVideo){media.muted=true;media.preload="metadata";const play=document.createElement("i");play.textContent="▶";card.append(media,play)}
 else{media.alt=item.name;card.append(media)}
 const meta=document.createElement("span");meta.textContent="YOUR ARCHIVE / "+(isVideo?"VIDEO":"PHOTO");
 const title=document.createElement("b");title.textContent=item.name.toUpperCase()+" ↗";card.append(meta,title);
 $("#gallery").prepend(card);bindCard(card);
}
async function restoreUploads(){
 try{
  await connectDB();
  const tx=db.transaction(STORE,"readonly"),req=tx.objectStore(STORE).getAll();
  req.onsuccess=()=>{req.result.forEach(makeAddedCard);refreshGallery()};
 }catch(err){console.warn("Local archive unavailable",err)}
}
async function saveUploads(files){
 const allowed=files.filter(f=>f.type.startsWith("image/")||f.type.startsWith("video/"));
 if(!allowed.length)return;
 try{
  if(!db)await connectDB();
  for(const file of allowed){
   const tx=db.transaction(STORE,"readwrite");
   tx.objectStore(STORE).add({name:file.name,type:file.type,file,created:Date.now()});
   await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
   makeAddedCard({name:file.name,type:file.type,file});
  }
  refreshGallery();
 }catch(err){alert("Could not save the selected media in this browser. Try fewer or smaller files. "+err.message)}
}
$("#upload").addEventListener("change",async e=>{await saveUploads([...e.target.files]);e.target.value=""});
restoreUploads();