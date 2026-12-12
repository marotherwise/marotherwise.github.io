// A plain, scrolling page for phones, where the 3D desk is too much to enjoy.
// Everything here also lives somewhere on the desk.
import { projects, contact, composeMessage } from "./portfolio.js?v=1213m";
import { contents } from "../files/index.js?v=1214e";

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
function section(en, ar, ...children) {
  return el("section", {}, both("h2", en, ar), ...children);
}
const external = url => ({ href: url, target: "_blank", rel: "noopener noreferrer" });

function setLanguage(lang) {
  root.lang = lang;
  page.dir = lang === "ar" ? "rtl" : "ltr";
  store("mo-lang", lang);
}

const page = el("main", { id: "mobile" });

page.append(
  el("header", { class: "m-hero" },
    el("h1", {}, "marotherwise"),
    both("p", "Omar Alhami · building things, thinking otherwise.", "عمر · أبني أشياء، وأفكّر على نحو آخر.")),

  el("aside", { class: "m-note" },
    both("p", "I wish you could see this on desktop.", "كنت أتمنى تشوفه على الكمبيوتر."),
    both("p", "There’s a whole desk in there: a lamp, a coffee, a floppy disk and a tiny computer that boots up.",
      "فيه مكتب كامل هناك: مصباح، وقهوة، وقرص مرن، وكمبيوتر صغير يشتغل قدامك."),
    both("a", "Open the desk anyway", "افتح المكتب على أي حال", { href: "?desk", class: "m-link" })),

  section("About", "عنّي",
    both("p", "I’m Omar. I build software, products and small tools, mostly in the open. I like AI, type, and things that work a little otherwise.",
      "أنا عمر. أبني برمجيات ومنتجات وأدوات صغيرة، وأغلبها مفتوح المصدر. أحب الذكاء الاصطناعي والخطوط والأشياء التي تعمل على نحو آخر.")),

  section("Work", "أعمالي",
    el("ul", { class: "m-list" }, ...projects.map(p => {
      const target = p.target === "repo" ? ["GitHub", "غيت هب"] : p.target === "store" ? ["Chrome Store", "متجر كروم"] : ["Open app", "افتح التطبيق"];
      return el("li", {},
        el("a", external(p.url),
          el("strong", {}, p.en[0]),
          both("small", p.en[1], p.ar[1]),
          both("p", p.en[2], p.ar[2]),
          both("span", target[0] + " ↗", target[1] + " ↗", { class: "m-go" })));
    }))),
);

const tape = contents.find(file => file.waveform);
if (tape) page.append(section("From the floppy", "من القرص",
  el("div", { class: "m-tape" },
    el("strong", { dir: "ltr" }, tape.en),
    both("small", tape.subtitle.en, tape.subtitle.ar),
    el("audio", { controls: "", preload: "none", src: tape.url }))));

const write = both("button", "Write to Omar", "اكتب لعمر", { type: "button", class: "m-button" });
write.onclick = () => composeMessage(root.lang === "ar" ? "ar" : "en");
page.append(
  section("Contact", "تواصل",
    both("p", "I’ll reply, I promise.", "أوعدك أرد عليك."),
    write,
    el("a", { href: "mailto:" + contact.email, class: "m-mail", dir: "ltr" }, contact.email),
    el("ul", { class: "m-list m-social" }, ...contact.profiles.map(p =>
      el("li", {}, el("a", external(p.url), el("strong", {}, p.name), el("small", { dir: "ltr" }, p.handle)))))),
  el("footer", {}, "marotherwise"));

root.classList.remove("desk-loading");
root.classList.add("mobile");
document.getElementById("desk").remove();
document.getElementById("top").after(page);
setLanguage(store("mo-lang") === "ar" ? "ar" : "en");
const lang = document.getElementById("lang");
lang.hidden = false;
lang.onclick = () => setLanguage(root.lang === "ar" ? "en" : "ar");
