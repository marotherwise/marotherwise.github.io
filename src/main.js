const canvas = document.getElementById("gl");
// Phones get the pocket desk; ?desk opens the 3D desk anyway.
const phone = matchMedia("(pointer: coarse)").matches
  && Math.min(screen.width, screen.height) < 700
  && !new URLSearchParams(location.search).has("desk");
const root = document.documentElement;
function ready() {
  root.classList.remove("desk-loading");
  root.classList.add("desk-ready");
  document.getElementById("lang").hidden = false;
}
async function unavailable(event) {
  const error=event.detail||event;
  console.error("Desk startup",error);
  root.classList.remove("desk-ready");
  root.classList.add("desk-loading");
  const load=document.getElementById("load"), lang=root.lang==="ar"?"ar":"en";
  const tr=(en,ar)=>lang==="en"?en:ar;
  const panel=document.createElement("section");
  panel.dir=lang==="ar"?"rtl":"ltr";
  function add(tag,label,url){
    const el=document.createElement(tag);
    el.textContent=label;
    if(url){
      el.href=url;
      if(url.startsWith("https:")){el.target="_blank";el.rel="noopener noreferrer"}
    }
    panel.append(el);
    return el;
  }
  load.replaceChildren(panel);
  add("p",error.message==="WebGL 2 unavailable"?tr("WebGL 2 is unavailable.","ويب جي إل ٢ غير متاح."):tr("The 3D desk couldn’t load.","تعذّر تشغيل المكتب ثلاثي الأبعاد."));
  add("button",tr("Retry 3D","إعادة المحاولة")).onclick=()=>location.reload();
  const {projects,contact,composeMessage}=await import("./portfolio.js?v=1217k");
  add("h2",tr("Contact","تواصل"));
  add("p",tr("I’ll reply, I promise.","أوعدك أرد عليك."));
  add("a",contact.email,"mailto:"+contact.email);
  add("br","");
  add("button",tr("Write to Omar","اكتب لعمر")).onclick=()=>composeMessage(lang);
  add("br","");
  for(const p of contact.profiles)add("a",p.name,p.url);
  add("h2",tr("Work","أعمالي"));
  for(const p of projects)add("a",p[lang][0],p.url);
}
root.classList.add("desk-loading");
canvas.addEventListener("deskready", ready);
canvas.addEventListener("deskerror", unavailable);
canvas.addEventListener("webglcontextlost", unavailable);
canvas.addEventListener("webglcontextrestored", ready);
window.addEventListener("wheel", event => {
  if (event.ctrlKey || event.metaKey) event.preventDefault();
}, { passive: false });
window.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && ["+", "=", "-", "0"].includes(event.key)) event.preventDefault();
});
if (phone) import("./mobile.js?v=1216y").catch(unavailable);
else import("./desk.js?v=1218zr").catch(unavailable);
