const github = "https://github.com/marotherwise";

const media = name => ({
  video: new URL(`../assets/videos/${name}.mp4`, import.meta.url).href,
  poster: new URL(`../assets/videos/${name}.jpg`, import.meta.url).href,
});

export const projects = [
  {
    m: 5, voice: "p5", icon: "map", ...media("map-animation"), target: "repo", url: github + "/map-animation",
    en: ["Map Animation", "Windows · Maps", "Make animated route videos with offline maps and English or Arabic labels. A local MCP lets AI drive it."],
    ar: ["Map Animation", "ويندوز · خرائط", "اصنع فيديوهات متحركة للمسارات بخرائط تشتغل بدون إنترنت وتسميات عربية أو إنجليزية مع خادم MCP محلي للذكاء الاصطناعي"],
  },
  {
    m: 0, voice: "p0", icon: "sharp", ...media("sharp"), target: "repo", url: github + "/sharp",
    en: ["Sharp", "Windows · Notes", "A notes app of about 200 KB. Notes save as plain Markdown, and AI stays optional."],
    ar: ["Sharp", "ويندوز · ملاحظات", "تطبيق ملاحظات بحجم ٢٠٠ كيلوبايت تقريبًا تُحفظ الملاحظات بصيغة ماركداون عادية وفيه ذكاء اصطناعي اختياري"],
  },
  {
    m: 3, voice: "p3", icon: "marker", ...media("highlighter-plus"), target: "repo", url: github + "/Highlighter-Plus",
    site: "https://marotherwise.github.io/Highlighter-Plus/",
    // Mostly white pages: skip the screen glow so they do not clip.
    natural: true,
    en: ["Highlighter Plus", "Chrome · Extension", "Highlight text on any page in five colors. It’s already on the Chrome Web Store."],
    ar: ["Highlighter Plus", "كروم · إضافة", "ظلّل النصوص في أي صفحة بخمسة ألوان الإضافة متوفرة على متجر كروم"],
  },
  {
    m: 2, voice: "p2", icon: "prayer", ...media("prayertray"), target: "repo", url: github + "/PrayerTray",
    en: ["PrayerTray", "Windhawk · Windows", "The next prayer time sits right beside the Windows clock. Click for today’s times."],
    ar: ["PrayerTray", "ويندهوك · ويندوز", " أضافة وقت الصلاة الجاية جنب الساعة مباشرة وتقدر تضغط عليها لعرض مواقيت صلوات اليوم كاملة"],
  },
];

export const contact = {
  email: "hi@marotherwise.com",
  profiles: [
    { id: "github", name: "GitHub", handle: "@marotherwise", url: github },
    { id: "instagram", name: "Instagram", handle: "@marotherwise", url: "https://www.instagram.com/marotherwise/" },
    { id: "x", name: "X", handle: "@marotherwise", url: "https://x.com/marotherwise" },
    { id: "bluesky", name: "Bluesky", handle: "@marotherwise.bsky.social", url: "https://bsky.app/profile/marotherwise.bsky.social" },
  ],
};

export function composeMessage(lang) {
  mail.blur();
  form.noValidate=false;
  email.type="email";
  dialog.classList.remove("in-desk");
  dialog.dir=lang==="ar"?"rtl":"ltr";
  if(!dialog.open)dialog.showModal();
  dialog.querySelector("input").focus();
}

export function registerDeskLanguage(toggle) {
  document.getElementById("lang").addEventListener("click", toggle);
}

const dialog=document.getElementById("compose");
const form=document.getElementById("letter");
const {email,message}=form.elements;
const status=form.querySelector("output");
const send=form.querySelector('button[type="submit"]');
const templates=[
  {en:["Ask me","Hi Omar, I have a question about "],ar:["اسألني","أهلًا عمر عندي سؤال عن "]},
  {en:["Collab","Hi Omar, I’d love to collaborate on "],ar:["نتعاون","أهلًا عمر أحب نتعاون في "]},
  {en:["Say hi","Hi Omar, I stopped by your desk and wanted to say hello!"],ar:["سلّم عليّ","أهلًا عمر مرّيت على مكتبك وحبيت أسلّم عليك!"]}
];
let intro="";
const validator=document.createElement("input");
validator.type="email";
validator.required=true;
export const mail={
  email,message,templates,
  get busy(){return send.disabled},
  get feedback(){return status.value},
  get field(){return document.activeElement===email?email:document.activeElement===message?message:null},
  focus(field=email){
    if(!dialog.open){
      dialog.classList.add("in-desk");
      form.noValidate=true;
      email.type="text";
      email.inputMode="email";
      dialog.show();
    }
    field.focus({preventScroll:true});
  },
  blur(){if(dialog.classList.contains("in-desk")&&dialog.open)dialog.close()},
  select(i,lang){
    if(send.disabled)return;
    const draft=message.value;
    const tail=draft.startsWith(intro)?draft.slice(intro.length):draft;
    intro=templates[i][lang][1];
    if(tail&&!intro.endsWith(" "))intro+="\n";
    message.value=intro+tail;
    status.value="";
    this.focus(message);
    message.setSelectionRange(message.value.length,message.value.length);
  },
  submit(){form.requestSubmit()}
};
for(const [i,t] of templates.entries()){
  const button=document.createElement("button");
  button.type="button";
  for(const lang of ["en","ar"]){
    const span=document.createElement("span");
    span.dataset[lang]="";
    span.textContent=t[lang][0];
    button.append(span);
  }
  button.onclick=()=>mail.select(i,document.documentElement.lang);
  document.getElementById("starters").append(button);
}
document.getElementById("recipient").textContent=contact.email;
document.getElementById("dismiss").onclick=()=>dialog.close();
form.oninput=()=>{status.value=""};
form.onsubmit=async event=>{
  event.preventDefault();
  if(send.disabled)return;
  const tr=(en,ar)=>document.documentElement.lang==="ar"?ar:en;
  validator.value=email.value.trim();
  if(!validator.validity.valid){
    status.value=tr("Enter a valid email.","اكتب بريدًا صالحًا");
    email.focus();
    return;
  }
  if(!message.value.trim()){
    status.value=tr("Write a message first.","اكتب رسالتك أولًا");
    message.focus();
    return;
  }
  email.readOnly=message.readOnly=send.disabled=true;
  status.value=tr("Sending…","جارٍ الإرسال");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
    const response=await fetch("https://formsubmit.co/ajax/"+contact.email,{
      method:"POST", headers:{"Content-Type":"application/json",Accept:"application/json"},
      signal:controller.signal,
      body:JSON.stringify({email:validator.value,message:message.value.trim(),_subject:"A message from the marotherwise desk"})
    });
    const result=await response.json();
    if(response.ok&&(result.success===true||result.success==="true")){
      form.reset();intro="";
      status.value=tr("Message sent. Thanks for writing!","تم الإرسال شكرًا لرسالتك!");
    }else if(/activat/i.test(result.message)){
      status.value=tr("Delivery pending activation.","بانتظار تفعيل البريد");
    }else throw new Error("Message rejected");
  }catch{
    status.value=tr("Delivery unconfirmed. Draft kept.","تعذّر تأكيد الإرسال بقيت المسودة");
  }finally{
    clearTimeout(timeout);
    email.readOnly=message.readOnly=send.disabled=false;
  }
};
