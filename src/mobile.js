import { marks } from "./desk/marks.js?v=1216w";
import { landscape } from "./desk/landscape.js";
import { stampAvatar } from "./mark.js?v=1216w";
import { projects, contact, composeMessage } from "./portfolio.js?v=1217e";
import { contents } from "../files/index.js?v=1216w";

const root = document.documentElement;
const store = (key, value) => {
  try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); }
  catch { return null; }
};

// Both languages go into the page; the stylesheet shows the active one.
function both(tag, en, ar, attrs = {}) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  const a = document.createElement("span"), b = document.createElement("span");
  a.dataset.en = ""; a.textContent = en;
  b.dataset.ar = ""; b.lang = "ar"; b.textContent = ar;
  el.append(a, b);
  return el;
}
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}
const external = url => ({ href: url, target: "_blank", rel: "noopener noreferrer" });

function setLanguage(lang) {
  root.lang = lang;
  page.dir = lang === "ar" ? "rtl" : "ltr";
  store("mo-lang", lang);
}

const page = el("main", { id: "mobile" });



const ink = "#181b17", paper = "#edf1e5", red = "#db3021";
const topBar = document.getElementById("top");
const logo = el("canvas", { width: 30, height: 25, "aria-hidden": true });
stampAvatar(logo.getContext("2d"), 0, 0, 1);
const clock = el("time", { dir: "ltr" });
function tick() {
  clock.textContent = new Date().toTimeString().slice(0, 5);
}
tick();
setInterval(tick, 10000);
topBar.prepend(el("a", { href: "#about", class: "brand" }, logo, "marotherwise"), clock);

const sky = el("button", { class: "sky", type: "button", "aria-label": "Change wallpaper / تغيير الخلفية" });
let night = store("mo-pocket-night") === "1";
function paintSky() {
  sky.replaceChildren(landscape(Number(night), ink, paper, red));
  sky.setAttribute("aria-pressed", String(night));
}
paintSky();
sky.onclick = () => {
  night = !night;
  store("mo-pocket-night", Number(night));
  paintSky();
};

const icons = {
  pin: ["....#####.....","...##rrr##....","...#rr.rr#....","...#rr.rr#....","...#rrrrr#....","....#rrr#.....",".....#r#......","......#.......","..............",".............."],
  about: ["###############","#.............#","#.###########.#","#.##.#####.##.#","#.##.#####.##.#","#.###########.#","#.###.###.###.#","#.####...####.#","#.###########.#","#..........rr.#","###############",".#...........#.",".#############."],
  work: [".######........",".#....#########",".#rrrrrrrrrrrr#",".#............#","###############","#.............#","#.#####.......#","#.............#","#..........rr.#","#..........rr.#","###############"],
  files: [".############.","#r#........#r#","#r#.....##.#r#","#r#.....##.#r#","#r##########r#","#rrrrrrrrrrrr#","#r##########r#","#r#........#r#","#r#.######.#r#","#r#........#r#","#r#.######.#r#","#r#........#r#","##############"],
  contact: ["###############","##...........##","#.#.........#.#","#..#.......#..#","#...#.....#...#","#....#rrr#....#","#....#rrr#....#","#..##.....##..#","#.#.........#.#","##...........##","###############"]
};
function icon(id) {
  const canvas = el("canvas", {width: 16, height: 14, "aria-hidden": true});
  const ctx = canvas.getContext("2d");
  const rows = icons[id] ?? marks[id];
  rows.forEach((row,y) => [...row].forEach((c,x) => {
    ctx.fillStyle = c === "#" ? ink : c === "r" ? red : paper;
    ctx.fillRect(x, y + Math.floor((14-rows.length)/2), 1, 1);
  }));
  return canvas;
}

const nav = el("nav", {"aria-label":"Desktop / سطح المكتب"});
const windows = new Map();
function panel(id, en, ar) {
  const link = el("a", {href:"#"+id}, icon(id), both("span", en, ar));
  const body = el("div", {class:"pane"});
  const section = el("section", {"aria-labelledby":"label-"+id, hidden:""},
    both("h2", en, ar, {id:"label-"+id}), body);
  windows.set(id, {link,section});
  nav.append(link);
  page.append(section);
  return body;
}
page.append(sky, nav);
const about = panel("about", "About", "عنّي");
about.append(
  both("h1", "Omar Alhami", "عمر"),
  both("strong", "building things, thinking otherwise.", "أبني أشياء، وأفكّر على نحو آخر.", {class:"tagline"}),
  both("p", "Hey, this is my desk. Most of my apps started as something I needed myself. I build mostly open source, so anyone can use them too.",
    "أهلًا، هذا مكتبي. أغلب تطبيقاتي بدأت كشيء احتجته بنفسي. أبنيها مفتوحة المصدر في الغالب، ليستفيد منها الجميع."),
  el("p", {class:"place"}, icon("pin"), both("span", "Mecca, Saudi Arabia", "مكة، السعودية")),
  el("a", {class:"note",href:"?desk"},
    el("img", {src:"assets/og.jpg",alt:""}),
    el("div", {}, both("strong","I wish you could see this on desktop.","كنت أتمنى تشوفه على الكمبيوتر."),
      both("span","Open the desk anyway ↗","افتح المكتب على أي حال ↗"))));

const work = panel("work","Work","أعمالي");
for (const project of projects) {
  const target = project.target === "repo" ? ["GitHub","غيت هب"] :
    project.target === "store" ? ["Chrome Store","متجر كروم"] : ["Open app","افتح التطبيق"];
  const details = el("details", {name:"project"},
    el("summary", {}, icon(project.icon), el("strong",{dir:"ltr"},project.en[0]), both("small",project.en[1],project.ar[1])),
    both("p",project.en[2],project.ar[2]));
  if (project.video) {
    const video = el("video",{controls:"",playsinline:"",preload:"none",poster:project.poster,src:project.video});
    details.append(video);
    details.ontoggle = () => { if (!details.open) video.pause(); };
  }
  const actions = el("div",{class:"actions"});
  if (project.site) actions.append(both("a","Website ↗","الموقع ↗",{...external(project.site),class:"action alt"}));
  actions.append(both("a",target[0]+" ↗",target[1]+" ↗",{...external(project.url),class:"action"}));
  details.append(actions);
  work.append(details);
}

const files = panel("files","My Files","ملفاتي");
const tape = contents.find(file => file.waveform);
if (tape) {
  const audio = el("audio",{preload:"metadata",src:tape.url});
  const toggle = el("button",{type:"button",class:"transport"});
  const bars = tape.waveform.map(level=> {
    const bar = el("i");
    bar.style.height = level*2+"px";
    return bar;
  });
  const seek = el("input",{type:"range",min:0,max:1000,value:0,"aria-label":"Seek / موضع التشغيل"});
  const counter = el("time");
  const player = el("div",{class:"player",dir:"ltr"},toggle,
    el("div",{class:"wave"},...bars,seek),counter);
  function updatePlayer() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const ratio = duration ? audio.currentTime/duration : 0;
    seek.disabled = !duration;
    seek.value = Math.round(1000*ratio);
    bars.forEach((bar,i)=>bar.classList.toggle("played",i<ratio*bars.length));
    const seconds = Math.floor(audio.currentTime || duration);
    counter.textContent = Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
    toggle.classList.toggle("playing",!audio.paused);
    toggle.setAttribute("aria-label",audio.paused ? "Play / تشغيل" : "Pause / إيقاف");
  }
  seek.oninput = () => { audio.currentTime = audio.duration*seek.value/1000; };
  toggle.onclick = async () => {
    if (!audio.paused) return audio.pause();
    try { await audio.play(); }
    catch { player.hidden = true; audio.controls = true; }
  };
  for (const event of ["loadedmetadata","timeupdate","play","pause","ended"])
    audio.addEventListener(event,updatePlayer);
  updatePlayer();
  files.append(el("strong",{dir:"ltr"},tape.en),both("small",tape.subtitle.en,tape.subtitle.ar),audio,player);
}
const gallery = el("div",{class:"gallery"});
for (const file of contents.filter(file=>file.preview)) {
  const picture = el("img",{alt:file.name,loading:"lazy",src:file.preview});
  picture.style.objectPosition = "50% " + 100*(file.cropY ?? .5)+"%";
  gallery.append(el("a",external(file.full || file.url),picture));
}
files.append(gallery);

const reach = panel("contact","Contact","تواصل");
const write = both("button","Write to Omar","اكتب لعمر",{type:"button",class:"action"});
write.onclick = () => composeMessage(root.lang);
reach.append(both("p","I’ll reply, I promise.","أوعدك أرد عليك."),write,
  el("a",{href:"mailto:"+contact.email,dir:"ltr",class:"email"},contact.email));
for(const profile of contact.profiles) {
  reach.append(el("a",{...external(profile.url),class:"profile"},el("strong",{},icon(profile.id),profile.name),
    el("small",{dir:"ltr"},profile.handle+" ↗")));
}

function showWindow() {
  const requested = location.hash.slice(1);
  const active = windows.has(requested) ? requested : "about";
  for(const [id,{section,link}] of windows) {
    section.hidden = id !== active;
    if(section.hidden) {
      link.removeAttribute("aria-current");
      section.querySelectorAll("audio,video").forEach(media=>media.pause());
    } else link.setAttribute("aria-current","page");
  }
  window.scrollTo(0,0);
}
window.addEventListener("hashchange", showWindow);
document.getElementById("desk").remove();
topBar.after(page);
setLanguage(store("mo-lang") === "ar" ? "ar" : "en");
const lang = document.getElementById("lang");
lang.hidden = false;
lang.onclick = () => setLanguage(root.lang === "ar" ? "en" : "ar");
root.classList.replace("desk-loading","mobile");
showWindow();
