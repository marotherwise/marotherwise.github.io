// The desk: the three.js scene, camera and scroll stops, the CRT screen, sound and input.
// three.js itself is in src/vendor/three.js.

import { createAfterglow, roomLight } from "./desk/afterglow.js?v=1216w";
import { createInputAudio } from "./desk/input-audio.js";
import { createMachineAudio } from "./desk/room.js?v=1212x";
import { createDeskVoice } from "./desk/voice.js?v=1218c";
import { atMark, stampMark } from "./mark.js?v=1216w";
import { createOS, PHOTO_ALPHA, VIDEO_ALPHA } from "./desk/os.js?v=1218a";
import { applyPrint, threshold } from "./desk/print.js";
import { drawProject } from "./models/project-models.js?v=1216w";
import { createDeskAssets } from "./desk/assets.js?v=1218zv";
import { buildMouse, createMouseMotion } from "./desk/mouse.js?v=1216w";
import { keyboardLayout } from "./desk/input.js";
import { createHands } from "./desk/hands.js?v=1218zv";
import { createIdleMotion } from "./desk/idle.js?v=1215o";
import { createDiskAudio, createFloppy } from "./desk/floppy.js?v=1212w";
import { createGlasses } from "./desk/glasses.js?v=1216w";
import { createButtonPress } from "./desk/press.js?v=1218zv";
import { createCoffee, createCoffeeAudio } from "./desk/coffee.js?v=1215k";
import { contact, projects, registerDeskLanguage } from "./portfolio.js?v=1217k";
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HalfFloatType,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshSurfaceSampler,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  RoomEnvironment,
  RoundedBoxGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "./vendor/three.js";
var SCREEN_W = 400;
var SCREEN_H = 300;
var screenScale = 1;
var screenCanvas = document.createElement("canvas");
screenCanvas.width = 400 * 1;
screenCanvas.height = 300 * 1;
var screenCtx = screenCanvas.getContext("2d", {
  willReadFrequently: true,
});
screenCtx.setTransform(1, 0, 0, 1, 0, 0);
screenCtx.imageSmoothingEnabled = false;
var INK_DARK = [16, 18, 16];
var INK_LIGHT = [226, 232, 222];
var INK_RED = [214, 52, 34];
var BLACK = "#000";
var WHITE = "#fff";
var RED = "#f00";
var FONT = "'Readex Pro Variable','Readex Pro',sans-serif";
var storage = (i, t) => {
  try {
    if (t === undefined) return localStorage.getItem(i);
    localStorage.setItem(i, t);
  } catch {
    return null;
  }
};
var state = {
  L: storage("mo-lang") === "ar" ? "ar" : "en",
  mode: "off",
  t0: 0,
  soundOn: storage("mo-sound") !== "off",
  musicOn: storage("mo-music") ? storage("mo-music") !== "off" : true,
  clear: storage("mo-clear") === "on",
  bright: 0,
};
var prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
var clamp01 = (i) => Math.max(0, Math.min(1, i));
var hash01 = (i) => (
  (i = i ^ 61 ^ (i >>> 16)),
  (i = Math.imul(i, 9)),
  (i ^= i >>> 4),
  (i = Math.imul(i, 668265261)),
  ((i ^ (i >>> 15)) >>> 0) / 4294967296
);
var isArabic = () => state.L === "ar";
var strings = {
  en: {
    menu: "Omar A.",
    about: "About this computer",
    soundOn: "Sound: on",
    soundOff: "Sound: off",
    musicOn: "Music: on",
    musicOff: "Music: off",
    clearOn: "Clear text: on",
    clearOff: "Clear text: off",
    off: "Shut down",
    work: "Work",
    aboutme: "About me",
    notes: "Notes",
    contact: "Contact",
    copy: "Copy",
    copied: "Copied",
    aboutTxt:
      "Hey, this is my desk. Most of my apps started as something I needed myself. I build mostly open source, so anyone can use them too.",
    pcTitle: "marotherwise OS 1.0",
    pcTxt: "Memory: mostly ideas. Built by Omar, one pixel at a time.",
    elsewhere: "Elsewhere",
    booting: "starting up",
    scroll: "scroll",
    sound: "music",
  },
  ar: {
    menu: "\u0639\u0645\u0631",
    about: "\u0639\u0646 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632",
    soundOn: "\u0627\u0644\u0635\u0648\u062A: \u064A\u0639\u0645\u0644",
    soundOff: "\u0627\u0644\u0635\u0648\u062A: \u0645\u063A\u0644\u0642",
    musicOn: "\u0627\u0644\u0645\u0648\u0633\u064A\u0642\u0649: \u062A\u0639\u0645\u0644",
    musicOff: "\u0627\u0644\u0645\u0648\u0633\u064A\u0642\u0649: \u0645\u063A\u0644\u0642\u0629",
    clearOn: "\u0646\u0635 \u0648\u0627\u0636\u062D: \u064A\u0639\u0645\u0644",
    clearOff: "\u0646\u0635 \u0648\u0627\u0636\u062D: \u0645\u063A\u0644\u0642",
    off: "\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062A\u0634\u063A\u064A\u0644",
    work: "\u0623\u0639\u0645\u0627\u0644\u064A",
    aboutme: "\u0639\u0646\u0651\u064A",
    notes: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    contact: "\u062A\u0648\u0627\u0635\u0644",
    copy: "\u0646\u0633\u062E",
    copied: "\u062A\u0645 \u0627\u0644\u0646\u0633\u062E",
    aboutTxt:
      "أهلًا، هذا مكتبي. أغلب تطبيقاتي بدأت كشيء احتجته بنفسي. أبنيها مفتوحة المصدر في الغالب، ليستفيد منها الجميع.",
    pcTitle: "marotherwise OS 1.0",
    pcTxt:
      "\u0627\u0644\u0630\u0627\u0643\u0631\u0629: \u0623\u0641\u0643\u0627\u0631 \u0641\u064A \u0627\u0644\u063A\u0627\u0644\u0628. \u0628\u0646\u0627\u0647 \u0639\u0645\u0631\u060C \u0628\u0643\u0633\u0644\u064B\u0627 \u0628\u0643\u0633\u0644\u064B\u0627.",
    elsewhere: "\u0641\u064A \u0623\u0645\u0627\u0643\u0646 \u0623\u062E\u0631\u0649",
    booting: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0634\u063A\u064A\u0644",
    scroll: "\u0645\u0631\u0651\u0631",
    sound: "\u0627\u0644\u0635\u0648\u062A",
  },
};
var workProjects = projects;
var notes = [
  {
    en: [
      "Rule #1",
      "Pinned",
      "Make it work. Make it nice. Then stop touching it.",
    ],
    ar: [
      "\u0627\u0644\u0642\u0627\u0639\u062F\u0629 \u0631\u0642\u0645 \u0661",
      "\u0645\u062B\u0628\u0651\u062A\u0629",
      "\u062E\u0644\u0651\u0647 \u064A\u0634\u062A\u063A\u0644. \u062E\u0644\u0651\u0647 \u062D\u0644\u0648. \u0648\u0628\u0639\u062F\u064A\u0646 \u0644\u0627 \u062A\u0644\u0645\u0633\u0647.",
    ],
  },
  {
    en: [
      "Why mar?",
      "Jan 2026",
      "The @ already looks like an O, so why write a second one? @mar is Omar. Most good ideas are an ordinary thing with one piece moved. Think otherwise.",
    ],
    ar: [
      "\u0644\u064A\u0634 mar\u061F",
      "\u064A\u0646\u0627\u064A\u0631 \u0662\u0660\u0662\u0666",
      "\u0639\u0644\u0627\u0645\u0629 @ \u0634\u0643\u0644\u0647\u0627 \u0623\u0635\u0644\u064B\u0627 \u0632\u064A \u062D\u0631\u0641 O\u060C \u0641\u0644\u064A\u0634 \u0623\u0643\u062A\u0628\u0647 \u0645\u0631\u062A\u064A\u0646\u061F \u200E@mar\u200E \u0647\u064A Omar. \u0623\u063A\u0644\u0628 \u0627\u0644\u0623\u0641\u0643\u0627\u0631 \u0627\u0644\u062D\u0644\u0648\u0629 \u0634\u064A \u0639\u0627\u062F\u064A \u062A\u062D\u0631\u0651\u0643 \u0645\u0646\u0647 \u062C\u0632\u0621 \u0648\u0627\u062D\u062F. \u0641\u0643\u0651\u0631 \u0628\u0637\u0631\u064A\u0642\u0629 \u062B\u0627\u0646\u064A\u0629.",
    ],
  },
  {
    en: [
      "Why open source",
      "Oct 2025",
      "Code I share gets better than code I keep. Also, strangers fix my typos.",
    ],
    ar: [
      "\u0644\u064A\u0634 \u0645\u0641\u062A\u0648\u062D \u0627\u0644\u0645\u0635\u062F\u0631\u061F",
      "\u0623\u0643\u062A\u0648\u0628\u0631 \u0662\u0660\u0662\u0665",
      "\u0627\u0644\u0643\u0648\u062F \u0627\u0644\u0644\u064A \u0623\u0634\u0627\u0631\u0643\u0647 \u064A\u0635\u064A\u0631 \u0623\u062D\u0633\u0646 \u0645\u0646 \u0627\u0644\u0644\u064A \u0623\u062E\u0628\u064A\u0647 \u0639\u0646\u062F\u064A. \u0648\u0628\u0639\u062F\u064A\u0646 \u0641\u064A\u0647 \u0646\u0627\u0633 \u0645\u0627 \u0623\u0639\u0631\u0641\u0647\u0645 \u064A\u0635\u0644\u0651\u062D\u0648\u0646 \u0623\u062E\u0637\u0627\u0626\u064A \u0627\u0644\u0625\u0645\u0644\u0627\u0626\u064A\u0629.",
    ],
  },
];
var voiceLines = {
  desk: {
    en: "Okay, where was I?",
    ar: "طيب، وين وصلت؟",
  },
  work: {
    en: "Which one was I working on again?",
    ar: "أي واحد كنت أشتغل عليه؟",
  },
  about: {
    en: "I should probably update this.",
    ar: "شكلي لازم أحدّث ذا الكلام.",
  },
  notes: {
    en: "Let’s see what I wrote in here.",
    ar: "خلّيني أشوف إيش كنت كاتب هنا.",
  },
  contact: {
    en: "Let’s check today’s emails… maybe someone sent me something.",
    ar: "خلّينا نشيّك على إيميلات اليوم... يمكن أحد أرسل لي شي.",
  },
  copied: {
    en: "Got it.",
    ar: "تمام.",
    repeat: true,
  },
  p0: {
    en: "I should put all my notes in here.",
    ar: "لازم أجمع ملاحظاتي كلها هنا.",
  },
  p2: {
    en: "How long till the next prayer?",
    ar: "كم باقي على الصلاة؟",
  },
  p3: {
    en: "I always end up using yellow.",
    ar: "كل مرة أرجع للأصفر.",
  },
  p5: {
    en: "That drive looks a lot shorter on the map.",
    ar: "المشوار على الخريطة شكله أقصر بكثير.",
  },
  note: {
    en: "I remember writing this. I have no idea what it means.",
    ar: "أَذْكُر إني كتبتها، بس وش كنت أقصد؟",
  },
  idle: {
    en: "What was I gonna do?",
    ar: "وش كنت بسوي؟",
  },
  toAr: {
    en: "خليني أرجع للعربي.",
    ar: "خليني أرجع للعربي.",
    repeat: true,
  },
  toEn: {
    en: "English is easier for this.",
    ar: "إنقليزي أسهل.",
    repeat: true,
  },
  pc: {
    en: "How old is this thing now?",
    ar: "كم صار عمره الحين؟",
  },
  off: {
    en: "Yeah… that's enough for today.",
    ar: "خلاص، يكفي كذا اليوم.",
    repeat: true,
  },
  mug: {
    en: "I wonder if it's still warm.",
    ar: "يارب تكون للحين دافية.",
  },
  emptyCup: {
    en: "That's it? I just filled this thing.",
    ar: "خلصت؟ توني معبّي الكوب.",
    repeat: true,
  },
  mug2: {
    en: "Yeah, one more sip.",
    ar: "إِيه، رشفة بس.",
  },
  lamp: {
    en: "Let's see if that's any better.",
    ar: "خليني أشوف... كذا أحسن؟",
  },
  disk: {
    en: "Oh, man. I forgot I had this.",
    ar: "يا ساتر، نسيت إن ذا الشي عندي.",
  },
  power: {
    en: "Come on, boot up.",
    ar: "يلا عاد، اشتغل.",
  },
  glassesOn: {
    en: "Ah, now I can actually read.",
    ar: "أخيرًا صرت أشوف.",
  },
  glassesOff: {
    en: "My eyes need a break anyway.",
    ar: "عيوني تبغى راحة أصلًا.",
  },
  filmAsk: {
    en: "Grab a snack, it's three minutes.",
    ar: "جيب لك شي تاكله، ترا ثلاثه دقايق.",
  },
  filmDone: {
    en: "Too much? …Yeah, a little much.",
    ar: "زودتها؟ …إيه، زودتها شوي.",
  },
  corny: {
    en: "ah that was corny I'm ngl...",
    ar: "آه، كانت بايخة، ما عليه...",
    repeat: true,
  },
  gift: {
    en: "This was a gift, actually. They know me pretty well.",
    ar: "ترى هذي هدية. واضح يعرفون ذوقي.",
    repeat: true,
  },
  note2: {
    en: "Oh, that's why I left it there.",
    ar: "إِيه، عشان كذا خليتها هنا.",
  },
  keys: {
    en: "I love the sound of these keys.",
    ar: "أحب صوت الكيبورد.",
  },
};
var audioCtx = null;
var masterGain;
var sfxBus;
var musicGain;
let diskAudio = null;
let coffeeAudio = null;
let inputAudio = null;
let deskVoice = null;
let updateMachineAudio = null;
let roomLevel;
let listening = false;
function listenToFile(on) {
  if (on === listening) return;
  listening = on;
  if (on) {
    lineQueue.length = 0;
    if (currentLine) stopSpeaking(performance.now());
    deskVoice?.cancelCough();
    if (state.soundOn && state.L === "en") deskVoice?.prepareReaction();
  }
  if (roomLevel)
    roomLevel.gain.setTargetAtTime(on ? 0.045 : 1, audioCtx.currentTime, on ? 0.09 : 0.4);
}
function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  audioCtx = new Context();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = state.soundOn ? 1 : 0;
  roomLevel = audioCtx.createGain();
  masterGain.connect(roomLevel);
  roomLevel.connect(audioCtx.destination);
  sfxBus = audioCtx.createGain();
  sfxBus.gain.value = 0.9;
  sfxBus.connect(masterGain);
  musicGain = audioCtx.createGain();
  musicGain.gain.value = state.musicOn ? 0.45 : 0;
  musicGain.connect(masterGain);
  try {
    deskVoice = createDeskVoice(audioCtx, masterGain);
    if (state.soundOn) {
      deskVoice.prepare(state.L);
      if (currentLine && !currentLine.a && performance.now() - currentLine.t < 400)
        currentLine.a = deskVoice.play(currentLine.lang, currentLine.id, currentLine.text);
      setMusicDuck(!!currentLine);
    }
  } catch (error) {
    console.warn("Voice playback unavailable", error);
  }
  try {
    diskAudio = createDiskAudio(audioCtx, sfxBus, camera, floppyRig, computer);
  } catch (error) {
    console.warn("Floppy audio unavailable", error);
  }
  try {
    coffeeAudio = createCoffeeAudio(audioCtx, sfxBus, mug, camera);
  } catch (error) {
    console.warn("Coffee audio unavailable", error);
  }
  try {
    inputAudio = createInputAudio(audioCtx, sfxBus, camera, mouseModel);
  } catch (error) {
    console.warn("Input audio unavailable", error);
  }
  try {
    updateMachineAudio = createMachineAudio(audioCtx, masterGain, computer, camera);
  } catch (error) {
    console.warn("Machine audio unavailable", error);
  }
  return audioCtx;
}
function playTone(i, t, e = {}) {
  if (!audioCtx || !state.soundOn) return;
  let n = audioCtx.currentTime + (e.delay || 0);
  let s = audioCtx.createOscillator();
  let r = audioCtx.createGain();
  s.type = e.type || "square";
  s.frequency.setValueAtTime(i, n);
  if (e.to) s.frequency.exponentialRampToValueAtTime(e.to, n + t);
  let a = e.vol ?? 0.05;
  r.gain.setValueAtTime(0, n);
  r.gain.linearRampToValueAtTime(a, n + (e.att || 0.004));
  r.gain.exponentialRampToValueAtTime(1e-4, n + t);
  s.connect(r);
  r.connect(e.bus || sfxBus);
  s.start(n);
  s.stop(n + t + 0.02);
}
function playNoise(i, t = {}) {
  if (!audioCtx || !state.soundOn) return;
  let e = audioCtx.currentTime + (t.delay || 0);
  let n = Math.max(1, Math.floor(audioCtx.sampleRate * i));
  let s = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  let r = s.getChannelData(0);
  for (let h = 0; h < n; h++) r[h] = Math.random() * 2 - 1;
  let a = audioCtx.createBufferSource();
  let o = audioCtx.createBiquadFilter();
  let l = audioCtx.createGain();
  a.buffer = s;
  o.type = t.ft || "bandpass";
  o.frequency.value = t.f || 2e3;
  o.Q.value = t.q || 0.8;
  let c = t.vol ?? 0.05;
  l.gain.setValueAtTime(t.att ? 0 : c, e);
  if (t.att) l.gain.linearRampToValueAtTime(c, e + t.att);
  l.gain.exponentialRampToValueAtTime(1e-4, e + i);
  a.connect(o);
  o.connect(l);
  l.connect(sfxBus);
  a.start(e);
}
var lastHoverSound = 0;
var sfx = {
  // Glasses: a wrist swish, then both hinges snapping open a beat apart.
  hingeSnap: () => {
    playNoise(0.09, { f: 1400, q: 0.6, vol: 0.035, att: 0.03 });
    for (const [delay, pitch] of [[0.035, 1], [0.062, 0.86]]) {
      playNoise(0.018, { f: 5200 * pitch, q: 2.5, vol: 0.09, delay });
      playTone(3100 * pitch, 0.022, { type: "triangle", vol: 0.04, delay });
    }
  },
  // Folding is softer: two dull ticks as the temples close.
  hingeFold: () => {
    for (const [delay, pitch] of [[0, 1], [0.07, 0.9]]) {
      playNoise(0.014, { f: 3600 * pitch, q: 2, vol: 0.06, delay });
      playTone(1900 * pitch, 0.016, { type: "triangle", vol: 0.025, delay });
    }
  },
  click: () => {
    playTone(1100, 0.03, {
      vol: 0.05,
    });
    playNoise(0.02, {
      f: 4e3,
      vol: 0.03,
    });
  },
  hover: () => {
    let i = performance.now();
    if (!(i - lastHoverSound < 70)) {
      lastHoverSound = i;
      playTone(1900, 0.012, {
        vol: 0.015,
      });
    }
  },
  open: () => {
    playTone(330, 0.09, {
      to: 990,
      vol: 0.05,
    });
    playTone(660, 0.06, {
      delay: 0.07,
      vol: 0.04,
    });
  },
  close: () => {
    playTone(880, 0.08, {
      to: 260,
      vol: 0.045,
    });
  },
  error: () => {
    playTone(140, 0.16, {
      vol: 0.06,
    });
    playTone(110, 0.16, {
      delay: 0.12,
      vol: 0.06,
    });
  },
  menu: () =>
    playTone(700, 0.025, {
      vol: 0.035,
    }),
  blip: (i) =>
    playTone(260 + (i % 9) * 28, 0.035, {
      type: "square",
      vol: 0.028,
    }),
  chime: () => {
    [349.2, 440, 523.3, 659.3, 784].forEach((i, t) => {
      playTone(i, 1.6, {
        type: "triangle",
        delay: t * 0.045,
        vol: 0.07,
      });
      playTone(i * 2.005, 0.9, {
        type: "sine",
        delay: t * 0.045,
        vol: 0.02,
      });
    });
  },
  crt: () => {
    playNoise(0.12, {
      f: 120,
      ft: "lowpass",
      vol: 0.12,
    });
    playTone(60, 0.35, {
      type: "sine",
      vol: 0.12,
    });
    playTone(15e3, 1.2, {
      type: "sine",
      vol: 0.006,
      att: 0.3,
    });
  },
  copy: () => {
    playNoise(0.03, {
      f: 3e3,
      vol: 0.04,
    });
    playTone(1320, 0.05, {
      delay: 0.04,
      vol: 0.04,
    });
  },
  drop: () =>
    playTone(240, 0.05, {
      vol: 0.035,
    }),
  lamp: () => {
    playNoise(0.03, {
      f: 1800,
      q: 3,
      vol: 0.12,
    });
    playTone(90, 0.06, {
      type: "triangle",
      vol: 0.05,
    });
  },
  power: () => {
    playNoise(0.025, {
      f: 1200,
      q: 2,
      vol: 0.1,
    });
  },
  paper: () =>
    playNoise(0.12, {
      f: 3500,
      q: 0.6,
      vol: 0.05,
    }),
};
var music = {
  step: 0,
  next: 0,
  timer: 0,
};
var MUSIC_SCALE = [0, 3, 5, 7, 10];
var MUSIC_PATTERN = [0, 0, 5, 3, 0, 0, 7, 5];
function startMusic() {
  if (!audioCtx || music.timer) return;
  music.next = audioCtx.currentTime + 0.1;
  let i = 60 / 92 / 2;
  music.timer = setInterval(() => {
    for (; music.next < audioCtx.currentTime + 0.15; ) {
      let t = music.step;
      let e = Math.floor(t / 8) % 8;
      let n = 110 * Math.pow(2, MUSIC_PATTERN[e] / 12);
      let s = music.next - audioCtx.currentTime;
      if (
        (t % 4 === 0 &&
          playTone(n, i * 3.6, {
            type: "triangle",
            delay: s,
            vol: 0.09,
            bus: musicGain,
          }),
        t % 2 === 0 || hash01(t * 7) > 0.55)
      ) {
        let r = MUSIC_SCALE[Math.floor(hash01(t * 13 + e) * 5)];
        let a = hash01(t * 3 + 1) > 0.7 ? 4 : 2;
        playTone(n * a * Math.pow(2, r / 12), i * 0.9, {
          type: "square",
          delay: s,
          vol: 0.018,
          bus: musicGain,
        });
      }
      music.step++;
      music.next += i;
    }
  }, 25);
}
function setMusicDuck(i) {
  if (musicGain && audioCtx)
    musicGain.gain.setTargetAtTime(
      state.musicOn ? (i ? 0.055 : 0.24) : 0,
      audioCtx.currentTime,
      0.12,
    );
}
var fillRect = (i, t, e, n, s = BLACK) => {
  screenCtx.fillStyle = s;
  screenCtx.fillRect(Math.round(i), Math.round(t), Math.round(e), Math.round(n));
};
var strokeRect = (i, t, e, n, s = BLACK) => {
  fillRect(i, t, e, 1, s);
  fillRect(i, t + n - 1, e, 1, s);
  fillRect(i, t, 1, n, s);
  fillRect(i + e - 1, t, 1, n, s);
};
var plot = (i, t, e = BLACK) => fillRect(i, t, 1, 1, e);
function drawLine(i, t, e, n, s = BLACK) {
  i |= 0;
  t |= 0;
  e |= 0;
  n |= 0;
  let r = Math.abs(e - i);
  let a = -Math.abs(n - t);
  let o = i < e ? 1 : -1;
  let l = t < n ? 1 : -1;
  let c = r + a;
  screenCtx.fillStyle = s;
  for (let h = 0; h < 4e3 && (screenCtx.fillRect(i, t, 1, 1), !(i === e && t === n)); h++) {
    let f = 2 * c;
    if (f >= a) {
      c += a;
      i += o;
    }
    if (f <= r) {
      c += r;
      t += l;
    }
  }
}
function drawCircle(i, t, e, n = BLACK) {
  let s = e;
  let r = 0;
  let a = 1 - e;
  for (screenCtx.fillStyle = n; s >= r; ) {
    for (let [o, l] of [
      [s, r],
      [r, s],
      [-r, s],
      [-s, r],
      [-s, -r],
      [-r, -s],
      [r, -s],
      [s, -r],
    ])
      screenCtx.fillRect(i + o, t + l, 1, 1);
    r++;
    if (a < 0) a += 2 * r + 1;
    else {
      s--;
      a += 2 * (r - s) + 1;
    }
  }
}
function drawText(i, t, e, n = {}) {
  let s = n.s || 11;
  return (
    (screenCtx.font = `${n.w || 600} ${s}px ${FONT}`),
    (screenCtx.direction = n.dir || (state.L === "ar" ? "rtl" : "ltr")),
    (screenCtx.textAlign = n.a || "left"),
    (screenCtx.textBaseline = "alphabetic"),
    (screenCtx.fillStyle = n.c || BLACK),
    screenCtx.fillText(i, Math.round(t), Math.round(e)),
    screenCtx.measureText(i).width
  );
}
function measureText(i, t = 11, e = 600) {
  return (
    (screenCtx.font = `${e} ${t}px ${FONT}`),
    (screenCtx.direction = state.L === "ar" ? "rtl" : "ltr"),
    screenCtx.measureText(i).width
  );
}
function wrapText(i, t, e = 11, n = 600) {
  let s = i.split(" ");
  let r = [];
  let a = "";
  for (let o of s) {
    let l = a ? a + " " + o : o;
    if (measureText(l, e, n) > t && a) {
      r.push(a);
      a = o;
    } else a = l;
  }
  return (a && r.push(a), r);
}
var screenReveal = 1;
function quantizeScreen() {
  // At clear-text density the screen shader maps colours to the inks instead:
  // reading 800x600 pixels back every frame costs too much.
  if (screenScale > 1 && screenReveal >= 1) return;
  let i = screenCtx.getImageData(0, 0, screenCanvas.width, screenCanvas.height);
  let t = i.data;
  for (let e = 0, n = 0; e < t.length; e += 4, n++) {
    let s = t[e];
    let r = t[e + 1];
    let a = t[e + 2];
    let o;
    if (screenReveal < 1 && hash01(n * 3 + 7) > screenReveal) o = INK_DARK;
    else if (t[e + 3] === PHOTO_ALPHA || t[e + 3] === VIDEO_ALPHA) continue;
    else if (s > 150 && r < 110 && a < 110) o = INK_RED;
    else o = s * 0.3 + r * 0.59 + a * 0.11 < 140 ? INK_DARK : INK_LIGHT;
    t[e] = o[0];
    t[e + 1] = o[1];
    t[e + 2] = o[2];
    t[e + 3] = 255;
  }
  screenCtx.putImageData(i, 0, 0);
}
var pointer = {
  x: -99,
  y: -99,
  seen: false,
  touch: false,
  down: false,
};
var deskUI = createOS({
  ctx: screenCtx,
  state: state,
  strings: strings,
  projects: workProjects,
  notes: notes,
  contact,
  pointer: pointer,
  sound: sfx,
  say: say,
  text: drawText,
  measure: measureText,
  wrap: wrapText,
  box: fillRect,
  line: drawLine,
  outline: strokeRect,
  model: drawProjectModel,
  diskMounted: () => floppy.mounted,
  // The disk and the glasses both need the left hand.
  ejectDisk: () => floppy.requestEject(Math.max(performance.now(), glassesMotion.freeAt)),
  listenToFile,
  toggleSound: toggleSound,
  toggleMusic: toggleMusic,
  toggleClear: () => toggleClear(),
  shutdown: shutDown,
  storage: storage,
  editor: () => scratch,
  drawEditor: drawScratch,
  reduced: prefersReducedMotion,
});
const openApp = deskUI.open;
const activeApp = deskUI.active;
const closeApp = deskUI.close;
var currentLine = null;
var nextLineAt = 0;
var spokenLines = {};
var lineQueue = [];
var lineListeners = [];
var SHORT_LINES = {
  keys: 1,
  idle: 1,
  desk: 1,
};
var lineReadTime = (i) => Math.max(1300, Math.min(2600, 500 + i * 30));
var lineHoldTime = (i) => Math.max(2800, i * 55);
// Each line plays once per language, so switching language hears it again once.
function spokenKey(id) {
  return state.L + "-" + id;
}
function say(id) {
  const line = voiceLines[id];
  if (
    listening ||
    !line ||
    (spokenLines[spokenKey(id)] && !line.repeat) ||
    currentLine?.id === id ||
    lineQueue[0]?.id === id
  )
    return;
  const now = performance.now();
  const small = !!SHORT_LINES[id]; // A new action can replace an unspoken thought, never an ongoing one.
  if (!currentLine && !lineQueue.length && now >= nextLineAt) return speak(id);
  if (small && lineQueue.length) return;
  lineQueue.length = 0;
  lineQueue.push({
    id,
    small,
    at: now,
  });
}
function speak(id) {
  const line = voiceLines[id];
  if (!line) return;
  spokenLines[spokenKey(id)] = 1;
  const lang = state.L;
  const text = line[lang];
  const a = state.soundOn ? deskVoice?.play(lang, id, text) : null;
  currentLine = {
    lang,
    id,
    text,
    t: performance.now(),
    shown: 0,
    a,
    done: 0,
    small: !!SHORT_LINES[id],
  };
  setMusicDuck(true);
  lineListeners.forEach((fn) => fn(text, id));
}
function stopSpeaking(now) {
  deskVoice?.stop();
  currentLine = null;
  nextLineAt = now + (lineQueue.length ? 420 : 0);
  setMusicDuck(false);
}
function updateSpeech(now) {
  // Skip a remark if the interaction that prompted it has already passed.
  const next = lineQueue[0];
  if (next) {
    const front = activeApp()?.id;
    const readingNote = next.id === "note" && front?.startsWith("n:");
    const copyingEmail = next.id === "copied" && front === "contact";
    const relevant = copyingEmail || readingNote || next.id === "gift" || front === next.id || front?.replace(":", "") === next.id;
    const lifetime =
      relevant || !state.soundOn || state.L === "ar" ? 6000 : next.small ? 5000 : 2400;
    if (now - next.at > lifetime) lineQueue.length = 0;
  }
  if (!currentLine) {
    if (lineQueue.length && now >= nextLineAt) speak(lineQueue.shift().id);
    return;
  }
  const voice = currentLine.a;
  const elapsed = now - currentLine.t;
  if (voice && !voice.ended) {
    if ((!voice.started && elapsed > 900) || audioCtx.state === "closed" || elapsed > 9000)
      deskVoice.stop();
    else {
      deskVoice.look(lookX);
      if (voice.started) currentLine.shown = Math.min(currentLine.text.length, voice.advance());
      return;
    }
  }
  // Sound off, failed download or browser autoplay restriction.
  currentLine.shown = voice?.started
    ? currentLine.text.length
    : Math.max(currentLine.shown, Math.min(currentLine.text.length, Math.floor(elapsed * 0.034)));
  if (currentLine.shown < currentLine.text.length) return;
  if (!currentLine.done) currentLine.done = now;
  const hold = voice?.started
    ? lineQueue.length
      ? 540
      : 950
    : lineQueue.length
      ? lineReadTime(currentLine.text.length) *
        (currentLine.small && !lineQueue[0].small ? 0.65 : 1)
      : lineHoldTime(currentLine.text.length);
  if (now - currentLine.done > hold) stopSpeaking(now);
}
var getCurrentLine = () => currentLine;
var CURSOR_SPRITE = [
  "#",
  "##",
  "#-#",
  "#--#",
  "#---#",
  "#----#",
  "#-----#",
  "#------#",
  "#-------#",
  "#----####",
  "#-#--#",
  "##.#--#",
  "#..#--#",
  "....#--#",
  "....#--#",
  ".....##",
];
function drawCursor() {
  if (!pointer.seen || deskUI.hideCursor) return;
  let i = pointer.x;
  let t = pointer.y;
  CURSOR_SPRITE.forEach((e, n) =>
    [...e].forEach((s, r) => {
      if (s === "#") plot(i + r, t + n, BLACK);
      else if (s === "-") plot(i + r, t + n, WHITE);
    }),
  );
}
function drawProjectModel(index, x, y, radius, yaw, pitch) {
  if (!drawProject(screenCtx, index, x, y, radius, yaw, pitch))
    drawCircle(x | 0, y | 0, (radius * 0.8) | 0);
}
function screenPointer(type, x, y, touch) {
  pointer.x = x;
  pointer.y = y;
  pointer.touch = !!touch;
  const point = {
    x,
    y,
  };
  if (type === "up" || type === "cancel") {
    pointer.down = false;
    deskUI.up(type === "up");
    return;
  }
  if (state.mode !== "desk") return;
  if (type === "move") {
    deskUI.move(point);
    return;
  }
  pointer.down = true;
  deskUI.down(point);
}
function screenKey(event) {
  return deskUI.key(event);
}
var languageListeners = [];
function toggleLanguage() {
  typingCount = 0;
  lineQueue.length = 0;
  if (currentLine) stopSpeaking(performance.now());
  state.L = isArabic() ? "en" : "ar";
  storage("mo-lang", state.L);
  document.documentElement.lang = state.L;
  document.documentElement.dir = "ltr";
  sfx.click();
  if (state.mode === "desk") say(state.L === "ar" ? "toAr" : "toEn");
  languageListeners.forEach((i) => i());
}
function toggleSound() {
  if (state.soundOn) deskUI.pauseFile();
  state.soundOn = !state.soundOn;
  deskUI.syncVideoSound();
  storage("mo-sound", state.soundOn ? "on" : "off");
  ensureAudio();
  if (masterGain) masterGain.gain.value = state.soundOn ? 1 : 0;
  if (state.soundOn) sfx.click();
  if (!state.soundOn) deskVoice?.stop();
  languageListeners.forEach((i) => i());
}
function toggleMusic() {
  state.musicOn = !state.musicOn;
  storage("mo-music", state.musicOn ? "on" : "off");
  ensureAudio();
  if (state.musicOn) startMusic();
  setMusicDuck(!!currentLine);
  updateControls();
}
function shutDown() {
  say("off");
  sfx.close();
  setMode("shutdown");
}
var setMode = (i) => {
  state.mode = i;
  state.t0 = performance.now();
};
function setPower(i) {
  if (i) {
    if (state.mode === "off" || state.mode === "shutdown") {
      setMode("boot");
      ensureAudio();
      sfx.crt();
    }
  } else {
    setMode("off");
    deskUI.reset();
  }
}
document.documentElement.lang = state.L;
document.documentElement.dir = "ltr";
function drawScreen(i) {
  updateSpeech(performance.now());
  let t = i - state.t0;
  if (state.mode === "off")
    return drawScreen.wasOff
      ? false
      : (fillRect(0, 0, 400, 300, BLACK),
        quantizeScreen(),
        (drawScreen.wasOff = 1),
        (state.bright = 0),
        true);
  if (
    ((drawScreen.wasOff = 0),
    state.mode === "boot" &&
      ((state.bright = clamp01(t / 300)),
      deskUI.boot(t),
      t > 500 && (drawScreen.chimed || ((drawScreen.chimed = 1), sfx.chime())),
      t > 2300 && (setMode("desk"), (screenReveal = 0), (drawScreen.chimed = 0), finishStartup())),
    state.mode === "desk" || state.mode === "shutdown")
  ) {
    state.bright = 1;
    deskUI.draw(i);
    if (screenReveal < 1) screenReveal = Math.min(1, screenReveal + 1 / 24);
  }
  if (state.mode === "shutdown") {
    let e = clamp01(t / 700);
    if (e > 0.02) {
      let n = Math.max(1, Math.round(300 * (1 - Math.min(1, e * 1.6))));
      let s = Math.max(2, Math.round(400 * (e < 0.62 ? 1 : 1 - (e - 0.62) / 0.38)));
      screenCtx.fillStyle = BLACK;
      screenCtx.fillRect(0, 0, 400, 300);
      fillRect((400 - s) / 2, (300 - n) / 2, s, n, WHITE);
    }
    if (t > 1300) {
      deskUI.reset();
      setMode("off");
    }
  }
  return (drawCursor(), quantizeScreen(), true);
}
function openFromDesk(i) {
  if (state.mode === "desk")
    openApp(i, {
      x: 400 / 2 - 10,
      y: 280,
      w: 20,
      h: 10,
    });
}
var byId = (i) => document.getElementById(i);
var saturate = (i) => Math.max(0, Math.min(1, i));
var easeInOutCubic = (i) => (i < 0.5 ? 4 * i * i * i : 1 - Math.pow(-2 * i + 2, 3) / 2);
var smoothstep = (i, t, e) => {
  let n = saturate((e - i) / (t - i));
  return n * n * (3 - 2 * n);
};
var lerp = (i, t, e) => i + (t - i) * e;
var vec3 = (i, t, e) => new Vector3(i, t, e);
var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
var glCanvas = byId("gl");
var renderer = makeDeskRenderer();
function makeDeskRenderer() {
  const opts = {
    antialias: true,
    powerPreference: "high-performance",
  };
  const context =
    glCanvas.getContext("webgl2", opts) ||
    glCanvas.getContext("webgl2", {
      antialias: false,
    });
  if (!context) throw new Error("WebGL 2 unavailable");
  return new WebGLRenderer({
    canvas: glCanvas,
    context,
    antialias: context.getContextAttributes()?.antialias,
  });
}
const deskPixelRatio = Math.min(2, devicePixelRatio || 1);
renderer.setPixelRatio(deskPixelRatio);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
var scene = new Scene();
var BACKGROUND = new Color(723465);
scene.background = BACKGROUND;
scene.fog = new Fog(723465, 26, 60);
var pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0;
var camera = new PerspectiveCamera(58, 1, 0.1, 200);
var textureRefreshers = [];
function paintTexture(i, t, e, n = {}) {
  let s = document.createElement("canvas");
  s.width = i;
  s.height = t;
  e(s.getContext("2d"), i, t);
  let r = new CanvasTexture(s);
  let a = () => {
    if (!n.pixel) return;
    let o = s.getContext("2d");
    let l = o.getImageData(0, 0, s.width, s.height);
    let c = l.data;
    for (let h = 0; h < c.length; h += 4) {
      let f = c[h];
      let u = c[h + 1];
      let d = c[h + 2];
      let g =
        f > 150 && u < 110 && d < 110
          ? [214, 52, 34]
          : f * 0.3 + u * 0.59 + d * 0.11 < 140
            ? [16, 18, 16]
            : [226, 232, 222];
      c[h] = g[0];
      c[h + 1] = g[1];
      c[h + 2] = g[2];
      c[h + 3] = 255;
    }
    o.putImageData(l, 0, 0);
  };
  return (
    a(),
    n.pixel && (r.magFilter = NearestFilter),
    textureRefreshers.push(
      (r.userData.redraw = () => {
        let o = s.getContext("2d");
        o.setTransform(1, 0, 0, 1, 0, 0);
        o.clearRect(0, 0, s.width, s.height);
        e(o, i, t);
        a();
        r.needsUpdate = true;
      }),
    ),
    (r.colorSpace = SRGBColorSpace),
    n.repeat && ((r.wrapS = r.wrapT = RepeatWrapping), r.repeat.set(...n.repeat)),
    (r.anisotropy = 4),
    r
  );
}
var materials = {
  keyboardWhite: new MeshStandardMaterial({
    color: 0xfafafa,
    roughness: 0.55,
  }),
  key: new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
  }),
  dark: new MeshStandardMaterial({
    color: 1776152,
    roughness: 0.7,
  }),
  pad: new MeshStandardMaterial({
    color: 2237739,
    roughness: 0.9,
  }),
};
var room = new Group();
scene.add(room);
var computer = new Group();
scene.add(computer);
var COMPUTER_POS = vec3(0.3, 2.35, 9.6);
computer.position.copy(COMPUTER_POS);
computer.rotation.y = Math.PI;
const studio = createDeskAssets({
  Mesh: Mesh,
  Geometry: BufferGeometry,
  Attribute: BufferAttribute,
  Material: MeshStandardMaterial,
  Basic: MeshBasicMaterial,
  Cylinder: CylinderGeometry,
  RoundedBox: RoundedBoxGeometry,
  Box: BoxGeometry,
  Plane: PlaneGeometry,
  Instances: InstancedMesh,
  Matrix: Matrix4,
  Vector: Vector3,
  Point: Vector2,
  Lathe: LatheGeometry,
  Torus: TorusGeometry,
  Circle: CircleGeometry,
  Tube: TubeGeometry,
  Curve: CatmullRomCurve3,
  Sphere: SphereGeometry,
  DoubleSide: DoubleSide,
  texture: paintTexture,
});
const {
  base: computerBase,
  caseFront: caseFront,
  rear: caseRear,
  power: powerButton,
  led: powerLed,
  glass: screenGlass,
  driveLight,
  ejectButton,
} = studio.computer(computer);
var screenTexture = new CanvasTexture(screenCanvas);
screenTexture.colorSpace = SRGBColorSpace;
screenTexture.magFilter = NearestFilter;
screenTexture.minFilter = LinearMipmapLinearFilter;
screenTexture.anisotropy = 8;
// Clear text (the desk glasses) redraws the same 400x300 layout at twice the
// pixel density, so letters keep their shape instead of breaking into blocks.
const clearInk = { value: 0 };
function setScreenScale(scale) {
  if (scale === screenScale) return;
  screenScale = scale;
  clearInk.value = scale > 1 ? 1 : 0;
  screenCanvas.width = 400 * scale;
  screenCanvas.height = 300 * scale;
  screenCtx.setTransform(scale, 0, 0, scale, 0, 0);
  screenCtx.imageSmoothingEnabled = false;
  screenTexture.dispose();
  screenTexture.needsUpdate = true;
  drawScreen.wasOff = 0;
  const paper = noteTexture.image;
  paper.width = paper.height = 96 * scale;
  noteTexture.dispose();
  noteTexture.userData.redraw();
}
var screenGeometry = new PlaneGeometry(2.72, 2.04, 28, 21);
{
  let i = screenGeometry.attributes.position;
  for (let t = 0; t < i.count; t++) {
    let e = i.getX(t);
    let n = i.getY(t);
    i.setZ(t, 0.07 - (e * e + n * n) * 0.02);
  }
  screenGeometry.computeVertexNormals();
}
var screenMaterial = new MeshBasicMaterial({
  map: screenTexture,
  color: 0,
  toneMapped: false,
  transparent: true,
  opacity: 0,
  blending: NoBlending,
});
// The low-resolution UI is also the visibility mask for the smooth photo layer.
// Both use the same curved screen UVs, including during camera movement.
const photoTexture = new CanvasTexture(deskUI.photoLayer);
photoTexture.colorSpace = SRGBColorSpace;
let photoVersion = 0;
// Keep the decoded frame on the GPU. Only the 400x300 visibility mask
// passes through the OS canvas, so window chrome and the cursor still occlude it.
const videoMap = { value: null };
const filmColor = { value: 0 };
const videoGain = { value: 1 };
const afterglow = createAfterglow(videoMap, reducedMotion);
const videoRect = { value: new Float32Array([0, 0, 1, 1]) };
let videoStamp;
function updateVideoTexture(surface) {
  // 1: the film in full colour. 2: work videos, mostly colour with a hint of print.
  filmColor.value = surface?.film === "soft" ? 2 : surface?.film ? 1 : 0;
  videoGain.value = surface?.natural ? 1 / 1.1 : 1;
  if (videoMap.value && videoMap.value.image !== surface?.source) {
    videoMap.value.dispose();
    videoMap.value = null;
  }
  if (!surface) return;
  const { source, stamp, x, y, width, height } = surface;
  if (!videoMap.value) {
    const texture = new CanvasTexture(source);
    if (source instanceof HTMLVideoElement) {
      // Use Three's video upload path. Frame invalidation is driven by the decoder below.
      texture.isVideoTexture = true;
      texture.update = () => {};
    }
    texture.generateMipmaps = false;
    texture.minFilter = texture.magFilter = LinearFilter;
    videoMap.value = texture;
  } else if (stamp !== videoStamp) {
    videoMap.value.needsUpdate = true;
  }
  videoStamp = stamp;
  videoRect.value.set([x, y, width, height]);
}
screenMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.photoMap = { value: photoTexture };
  shader.uniforms.videoMap = videoMap;
  shader.uniforms.filmColor = filmColor;
  shader.uniforms.videoGain = videoGain;
  shader.uniforms.clearInk = clearInk;
  shader.uniforms.videoRect = videoRect;
  shader.fragmentShader = `
    uniform sampler2D photoMap;
    uniform sampler2D videoMap;
    uniform float filmColor;
    uniform float videoGain;
    uniform vec4 videoRect;
    uniform float clearInk;
    // The same three inks as quantizeScreen, with a soft step so letters keep
    // their anti-aliased edges.
    vec3 inked(vec3 rgb) {
      vec3 c = sRGBTransferOETF(vec4(rgb, 1.)).rgb * 255.;
      vec3 ink = c.r > 150. && c.g < 110. && c.b < 110. ? vec3(214., 52., 34.)
        : mix(vec3(16., 18., 16.), vec3(226., 232., 222.), smoothstep(110., 170., dot(c, vec3(.3, .59, .11))));
      return sRGBTransferEOTF(vec4(ink / 255., 1.)).rgb;
    }
    // Seen from afar, mipmaps blend thin letters into greys: keep those tones
    // instead of snapping them to paper, or the text vanishes.
    vec3 inkedFar(vec3 rgb, vec2 uv) {
      vec2 tex = uv * vec2(800., 600.);
      float texels = max(length(dFdx(tex)), length(dFdy(tex)));
      vec3 c = sRGBTransferOETF(vec4(rgb, 1.)).rgb * 255.;
      vec3 tone = c.r > 150. && c.g < 110. && c.b < 110. ? vec3(214., 52., 34.)
        : mix(vec3(16., 18., 16.), vec3(226., 232., 222.), clamp(dot(c, vec3(.3, .59, .11)) / 255., 0., 1.));
      vec3 far = sRGBTransferEOTF(vec4(tone / 255., 1.)).rgb;
      return mix(inked(rgb), far, smoothstep(1.2, 2.4, texels));
    }
    // Use the My Files print pattern at display resolution to prevent moiré when scaled.
    vec3 printedVideo(vec2 screenUV) {
      vec2 pos = vec2(screenUV.x, 1.0 - screenUV.y) * vec2(400., 300.) - videoRect.xy;
      vec2 uv = pos / videoRect.zw;
      vec3 rgb = texture2D(videoMap, vec2(uv.x, 1.0 - uv.y)).rgb;
      if (filmColor > .5 && filmColor < 1.5) return sRGBTransferEOTF(vec4(rgb, 1.)).rgb;
      const float dots[16] = float[16](${threshold.map(n => n.toFixed(1)).join(", ")});
      ivec2 cell = ivec2(mod(floor(gl_FragCoord.xy), 4.0));
      float cutoff = (dots[cell.y * 4 + cell.x] + 0.5) / 16.0;
      float tone = pow(dot(rgb, vec3(.30, .59, .11)) * (255.0 / 205.0), .79);
      float level = .44 * tone + .56 * float(tone > cutoff);
      float green = max(0., rgb.g - max(rgb.r, rgb.b)) * 1.7;
      vec3 printColor = (vec3(16., 18., 16.) + vec3(210., 214., 206.) * level) / 255.;
      printColor += vec3(0., green, -green);
      // Work videos (filmColor 2) keep most of their colour under a light print.
      vec3 filtered = clamp(mix(rgb, printColor, filmColor > 1.5 ? .2 : .66), 0., 1.);
      return sRGBTransferEOTF(vec4(filtered, 1.)).rgb;
    }
  ` + shader.fragmentShader.replace(
    "#include <map_fragment>",
    `vec4 ui = texture2D(map, vMapUv);
     // The screen glows at 1.1 when on; videoGain undoes that for very white videos.
     if (ui.a < .74) diffuseColor.rgb *= printedVideo(vMapUv) * videoGain;
     else if (ui.a < .99) diffuseColor.rgb *= texture2D(photoMap, vMapUv).rgb;
     else diffuseColor.rgb *= clearInk > .5 ? inkedFar(ui.rgb, vMapUv) : ui.rgb;`,
  );
};
var screenMesh = new Mesh(screenGeometry, screenMaterial);
screenMesh.position.set(0, 2.6, 1.42);
screenMesh.userData.kind = "screen";
computer.add(screenMesh);
var screenSheen = new Mesh(
  screenGeometry,
  new MeshStandardMaterial({
    color: 0,
    roughness: 0.22,
    metalness: 0,
    transparent: true,
    opacity: 0.07,
    envMapIntensity: 0.8,
  }),
);
screenSheen.position.set(0, 2.6, 1.43);
computer.add(screenSheen);
var decalMaterial = (i) =>
  new MeshBasicMaterial({
    map: i,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    blending: NoBlending,
    side: DoubleSide,
  });
var decalMaterials = [];
var noteTexture = paintTexture(
  96,
  96,
  (i, t, e) => {
    // Drawn at the screen's pixel density, so the glasses sharpen it too.
    i.setTransform(screenScale, 0, 0, screenScale, 0, 0);
    i.fillStyle = "#fff";
    i.fillRect(0, 0, t, e);
    i.fillStyle = "#f00";
    i.fillRect(0, 0, t, 6);
    i.fillStyle = "#000";
    i.textAlign = "center";
    i.font = "700 14px 'Readex Pro Variable', sans-serif";
    i.fillText("building", t / 2, 27);
    i.fillText("things.", t / 2, 44);
    i.fillText("thinking", t / 2, 66);
    i.fillText("otherwise.", t / 2, 83);
    i.fillRect(0, e - 1, t, 1);
    i.fillRect(0, 0, 1, e);
    i.fillRect(t - 1, 0, 1, e);
  },
  {
    pixel: 1,
  },
);
var note = new Mesh(new PlaneGeometry(0.48, 0.48), decalMaterial(noteTexture));
decalMaterials.push(note.material);
note.position.set(1.574, 1.275, 1.476);
note.rotation.z = 0.08;
note.userData.kind = "note";
computer.add(note);
var HOMES = {
  kb: [0.5, 2.35, 4.9],
  mouse: [-3.3, 2.35, 4.9],
  mug: [-3.45, 2.35, 6.4],
};
var keyboard = new Group();
scene.add(keyboard);
keyboard.position.set(...HOMES.kb);
keyboard.rotation.x = -0.05;
var keyboardCase = new Mesh(new RoundedBoxGeometry(4.64, 0.24, 1.59, 3, 0.06), materials.keyboardWhite);
keyboardCase.position.y = 0.12;
keyboardCase.castShadow = keyboardCase.receiveShadow = true;
keyboard.add(keyboardCase);
keyboardCase.userData.kind = "keyboard";
const strap = studio.keyCase(keyboard, materials.keyboardWhite);
// Follow the curved fabric in world space, including keyboard tilt.
function strapPoint(fraction) {
  const vertices = strap.geometry.attributes.position;
  const row = vertices.count / 2;
  const column = Math.round((row - 1) * fraction);
  const point = vec3().fromBufferAttribute(vertices, column);
  point.lerp(vec3().fromBufferAttribute(vertices, column + row), 0.5);
  return strap.localToWorld(point);
}
const strapCenter = strapPoint(0.5);
const strapStart = strapPoint(0.26);
const strapEnd = strapPoint(0.06);
let gift = null;
function leaveGift() {
  if (!gift || gift.leaving) return;
  gift.leaving = true;
  if (lineQueue[0]?.id === "gift") lineQueue.shift();
}
function updateGift(now, dt) {
  if (!gift) return;
  const seconds = Math.max(0, (now - gift.start) / 1000);
  if (seconds > 3 && currentLine?.id !== "gift" && lineQueue[0]?.id !== "gift") leaveGift();
  if (gift.leaving) {
    gift.phase = Math.max(0, gift.phase - dt / 0.85);
    if (!gift.phase) gift = null;
    return;
  }
  gift.phase = Math.min(1, seconds / 1.12);
  if (!gift.spoken && seconds >= 0.85) {
    gift.spoken = true;
    say("gift");
  }
  gift.point.copy(strapStart).lerp(strapEnd, smoothstep(1.22, 2.12, seconds));
  gift.point.y += 0.075 * smoothstep(2.2, 2.7, seconds);
}
const keyList = keyboardLayout();
const deck = new Mesh(new RoundedBoxGeometry(4.47, 0.035, 1.53, 3, 0.016), materials.dark);
deck.position.y = 0.235;
deck.receiveShadow = true;
keyboard.add(deck);
const capShape = new RoundedBoxGeometry(0.27, 0.125, 0.27, 2, 0.023);
const vertices = capShape.attributes.position;
for (let i = 0; i < vertices.count; i++) {
  const taper = 1 - 0.16 * (vertices.getY(i) / 0.125 + 0.5);
  vertices.setX(i, vertices.getX(i) * taper);
  vertices.setZ(i, vertices.getZ(i) * taper);
}
capShape.computeVertexNormals();
// Slightly darker cap skirts delineate the sculpted rows in the 1-bit pass.
const keyTones = new Float32Array(vertices.count * 3);
for (let i = 0; i < vertices.count; i++) {
  const t = smoothstep(-0.064, 0.062, vertices.getY(i));
  keyTones.fill(0.26 + 0.74 * t, 3 * i, 3 * i + 3);
}
materials.key.vertexColors = true;
capShape.setAttribute("color", new BufferAttribute(keyTones, 3));
const keyMesh = new InstancedMesh(capShape, materials.key, keyList.length);
keyMesh.userData.kind = "keyboard";
keyMesh.castShadow = keyMesh.receiveShadow = true;
keyboard.add(keyMesh);
keyboard.userData.keys = keyMesh;
const capTop = 0.37;
const travel = 0.044;
for (const key of keyList) {
  key.sx = key.width / 0.27;
  keyMesh.setMatrixAt(
    key.i,
    new Matrix4().compose(
      vec3(key.x, capTop - 0.0625, key.z),
      new Quaternion(),
      vec3(key.sx, 1, 1),
    ),
  );
  const tint = key.width > 0.3 && key.code !== "Space" ? 0xe9ebec : 0xffffff;
  keyMesh.setColorAt(key.i, new Color(tint));
  key.home = keyboard.localToWorld(vec3(key.x, capTop + 0.025, key.z)).toArray();
  key.press = keyboard.localToWorld(vec3(key.x, capTop - travel + 0.004, key.z)).toArray();
  if (key.code === "Space") key.press[0] += 0.34;
}
var mousePad = new Mesh(new BoxGeometry(2.1, 0.03, 1.95), materials.pad);
mousePad.position.set(HOMES.mouse[0], 2.365, HOMES.mouse[2]);
mousePad.receiveShadow = true;
scene.add(mousePad);
const backdrop = studio.desk(room, mousePad);
studio.bookshelf(room);
const portraitFrame = new Group();
room.add(portraitFrame);
const frameScale = 0.8;
portraitFrame.scale.setScalar(frameScale);
portraitFrame.position.set(-5.08, 2.35 + 0.73 * frameScale, 7.87);
portraitFrame.rotation.set(-0.25, Math.PI - 0.52, 0, "YXZ");
const printMaterial = decalMaterial(null);
const portrait = studio.portrait(portraitFrame, printMaterial);
decalMaterials.push(printMaterial);
const minto = new Image();
minto.onload = () => {
  printMaterial.map = paintTexture(550, 424, (ctx, width, height) => {
    const paper = "#e2e8de", ink = "#101210";
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = ink;
    ctx.fillRect(19, 19, 512, 342);
    // Frame Minto and the perch without stretching the vertical original.
    const w = minto.naturalWidth;
    ctx.drawImage(minto, 0, minto.naturalHeight * 0.40, w, w * 2 / 3, 20, 20, 510, 340);
    const print = ctx.getImageData(20, 20, 510, 340);
    applyPrint(print);
    ctx.putImageData(print, 20, 20);
    ctx.font = "bold 30px monospace";
    ctx.fillText("MINTO", 211, 403);
    ctx.fillStyle = "#d63422";
    ["0110110","1111111","1111111","0111110","0011100","0001000"].forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === "1") ctx.fillRect(311+x*4, 381+y*4, 4, 4);
    });
  });
  printMaterial.needsUpdate = true;
};
minto.onerror = () => {
  minto.onerror = null;
  minto.src = new URL("../assets/minto-preview.jpg", import.meta.url).href;
};
minto.src = new URL("../assets/minto.JPG", import.meta.url).href;
var mouseRig = new Group();
scene.add(mouseRig);
var MOUSE_REST = vec3(HOMES.mouse[0], 2.38, HOMES.mouse[2]);
mouseRig.position.copy(MOUSE_REST);
const mouseModel = buildMouse(mouseRig, {
  Mesh: Mesh,
  Group: Group,
  Geometry: BufferGeometry,
  Attribute: BufferAttribute,
  Material: MeshStandardMaterial,
  Cylinder: CylinderGeometry,
  RoundedBox: RoundedBoxGeometry,
  Instances: InstancedMesh,
  Matrix: Matrix4,
});
const mouseMotion = createMouseMotion(mouseModel, () => (state.soundOn ? inputAudio : null));
const cableGeometry = (x, z) =>
  new TubeGeometry(
    new CatmullRomCurve3([
      vec3(x, 2.469, z + 0.71),
      vec3(x, 2.448, z + 0.92),
      vec3(-2.61, 2.39, 6.13),
      vec3(-2.2, 2.39, 7),
      vec3(-1.6, 2.4, 8.2),
    ]),
    48,
    0.021,
    6,
  );
const mouseCable = new Mesh(cableGeometry(HOMES.mouse[0], HOMES.mouse[2]), materials.dark);
scene.add(mouseCable);
mouseCable.userData.at = [HOMES.mouse[0], HOMES.mouse[2]];
var mug = new Group();
scene.add(mug);
mug.position.set(...HOMES.mug);
function cupFoley(kind, level) {
  if (state.soundOn) coffeeAudio?.play(kind, level);
}
const coffee = createCoffee(mug, studio.cup(mug), {
  reach: (first) => say(first ? "mug" : "mug2"),
  pickup: (level) => cupFoley("pickup", level),
  sip: (last) => cupFoley("sip", last ? 0 : 1),
  lower: (level) => cupFoley("lower", level),
  land: (level) => cupFoley("land", level),
  pour: () => cupFoley("pour", 0),
  empty: () => say("emptyCup"),
});
const updateSteam = studio.steam(room);
var lamp = new Group();
scene.add(lamp);
const LAMP_POS = vec3(4.47, 2.35, 8.3);
lamp.position.copy(LAMP_POS);
const { bulb: lampBulb, liner: lampLiner, button: lampButton, source: lampSource } = studio.lamp(lamp);
var floppyRig = new Group();
scene.add(floppyRig);
var FLOPPY_REST = {
  p: vec3(3.8, 2.376, 6.18),
  r: Math.PI + 0.35,
};
decalMaterials.push(studio.disk(floppyRig, decalMaterial));
floppyRig.position.copy(FLOPPY_REST.p);
floppyRig.rotation.y = FLOPPY_REST.r;
var glassesRig = new Group();
scene.add(glassesRig);
glassesRig.position.set(2.75, 2.35, 7.2);
glassesRig.rotation.y = Math.PI - 0.42;
glassesRig.scale.setScalar(1.25);
const glasses = studio.glasses(glassesRig);
// The frame leaves the cloth's rig so the hand can carry it in world space.
glassesRig.updateWorldMatrix(true, true);
scene.attach(glasses.frame);
const glassesMotion = createGlasses(glasses, camera, {
  worn: state.clear,
  screenDistance: () => camera.position.distanceTo(screenCenter),
  wear: (on) => {
    state.clear = on;
    setScreenScale(on ? 2 : 1);
    storage("mo-clear", on ? "on" : "off");
    say(on ? "glassesOn" : "glassesOff");
  },
  tap: () => sfx.click(),
  snap: () => sfx.hingeSnap(),
  fold: () => sfx.hingeFold(),
});
setScreenScale(state.clear ? 2 : 1);
function toggleClear() {
  if (floppyBusy() || gift || pressBusy()) return;
  if (glassesMotion.begin(performance.now())) sfx.click();
}
const floppyBusy = () => !floppy.onDesk && !floppy.mounted;
[powerButton, powerLed].forEach((i) => (i.userData.kind = "power"));
const powerPress = createButtonPress(powerButton, { push: [0, 0, 1], sink: [0, 0, -0.021] });
// The lamp's switch sits on top of its base: the finger presses down on it.
const lampPress = createButtonPress(lampButton, { push: [0, -1, 0], sink: [0, -0.02, 0], face: 0.03, pace: 1.18, bend: [0.075, 0, 0.055] });
const pressBusy = () => powerPress.busy || lampPress.busy;
function toggleLamp() {
  lampOn = !lampOn;
  sfx.lamp();
  say("lamp");
}
// The button toggles: off or shutting down turns it on, on shuts it down.
function togglePower() {
  sfx.power();
  if (state.mode === "off" || state.mode === "shutdown") {
    setPower(true);
    say("power");
  } else shutDown();
}
var fadeMaterials = [];
computer.traverse((i) => {
  if (i.isMesh && i !== screenMesh && i !== screenSheen && i !== screenGlass && i !== note) {
    i.material = i.material.clone();
    i.material.transparent = true;
    fadeMaterials.push(i.material);
  }
});
var hemiLight = new HemisphereLight(10465476, 2365198, 0);
scene.add(hemiLight);
var lampLight = new SpotLight(16768962, 0, 28, 0.99, 0.72, 1.45);
lampLight.position.copy(lampSource);
lampLight.target.position.set(0.68, 2.35, 5.73);
scene.add(lampLight, lampLight.target);
lampLight.castShadow = true;
lampLight.shadow.mapSize.set(1024, 1024);
lampLight.shadow.bias = -4e-4;
lampLight.shadow.radius = 4;
lampLight.shadow.camera.near = 1;
lampLight.shadow.camera.far = 30;
var screenGlow = new PointLight(14281432, 0, 16, 1.3);
screenGlow.position.set(0.3, 4.9, 7.4);
scene.add(screenGlow);
var keyLight = new DirectionalLight(10269392, 0);
keyLight.position.set(-8, 12, 18);
scene.add(keyLight);
var rimLight = new DirectionalLight(16769728, 0);
rimLight.position.set(6, 10, -4);
scene.add(rimLight);
var lampOn = true;
var lampLevel = 0;
var coffeePhase = 0;
var handsRig = new Group();
scene.add(handsRig);
var wordmark = null;
var WORDMARK_POINTS = 10300;
function buildWordmark() {
  let i = document.createElement("canvas");
  let t = 1e3;
  let e = 220;
  i.width = t;
  i.height = e;
  let n = i.getContext("2d");
  n.fillStyle = "#000";
  n.font = "700 150px 'Readex Pro Variable', sans-serif";
  n.textAlign = "center";
  n.textBaseline = "middle";
  n.font =
    "700 " +
    Math.min(150, Math.floor(131000 / n.measureText("marotherwise").width)) +
    "px 'Readex Pro Variable', sans-serif";
  const width = 90, gap = 9;
  const labelWidth = n.measureText("marotherwise").width;
  const left = (t - labelWidth - width - gap) / 2;
  const cx = left + width / 2;
  const glyph = n.measureText("o");
  const cy = e / 2 + 6 + (glyph.actualBoundingBoxDescent - glyph.actualBoundingBoxAscent) / 2;
  n.fillText("marotherwise", t / 2 + (width + gap) / 2, e / 2 + 6);
  let s = n.getImageData(0, 0, t, e).data;
  let r = [];
  for (let p = 0; p < e; p += 2)
    for (let y = 0; y < t; y += 2)
      if (s[(p * t + y) * 4 + 3] > 128) r.push([y / t - 0.5, 0.5 - p / e]);
  computer.updateMatrixWorld(true);
  let o = [computerBase, caseFront, caseRear].map((p) => {
    let y = p.geometry.clone();
    return (
      y.applyMatrix4(p.matrix),
      {
        s: new MeshSurfaceSampler(new Mesh(y)).build(),
        a: p === caseFront ? 0.55 : p === computerBase ? 0.3 : 0.15,
      }
    );
  });
  let l = new Float32Array(WORDMARK_POINTS * 3);
  let c = new Float32Array(WORDMARK_POINTS * 3);
  let h = new Float32Array(WORDMARK_POINTS * 3);
  let f = new Float32Array(WORDMARK_POINTS);
  let u = vec3();
  let d = r.map((p, y) => [p, Math.random()]).sort((p, y) => p[0][0] - y[0][0]);
  for (let p = 0; p < WORDMARK_POINTS; p++) {
    let y = d[Math.floor((p / WORDMARK_POINTS) * d.length)][0];
    c[p * 3] = y[0];
    c[p * 3 + 1] = y[1];
    c[p * 3 + 2] = 0;
    let E = Math.random();
    (E < 0.55 ? o[1] : E < 0.85 ? o[0] : o[2]).s.sample(u);
    h[p * 3] = u.x;
    h[p * 3 + 1] = u.y;
    h[p * 3 + 2] = u.z;
    f[p] = (p / WORDMARK_POINTS) * 0.35 + Math.random() * 0.1;
  }
  let g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(l, 3));
  let v = new PointsMaterial({
    color: 15525590,
    size: 2.5 * renderer.getPixelRatio(),
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  wordmark = new Points(g, v);
  wordmark.frustumCulled = false;
  scene.add(wordmark);
  wordmark.userData = {
    A: c,
    B: h,
    D: f,
    markLayout: { x: cx / t - .5, y: (e / 2 - cy) / t, size: width / t },
  };
  let m = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: paintTexture(atMark[0].length, atMark.length, ctx => stampMark(ctx, 0, 0, 1)),
      alphaTest: 0.5,
      toneMapped: false,
      transparent: true,
    }),
  );
  m.material.map.magFilter = NearestFilter;
  scene.add(m);
  wordmark.userData.mark = m;
}
var CLOSE_EYE = vec3(0, 7.301, 2.33);
var CLOSE_TARGET = vec3(0.2, 2.55, 7.6);
var FAR_EYE = vec3(0.3, 5.6, -3.2);
var FAR_TARGET = vec3(0.3, 4.4, 9.3);
var screenCenter = vec3();
function getScreenCenter() {
  return (
    screenMesh.updateWorldMatrix(true, false),
    screenCenter.setFromMatrixPosition(screenMesh.matrixWorld)
  );
}
let controlsWidth = 182;
let controlsHeight = 64;
const controls = byId("top");
new ResizeObserver(() => {
  const bounds = controls.getBoundingClientRect();
  controlsWidth = bounds.width;
  controlsHeight = bounds.bottom;
}).observe(controls);
function placeCamera(i, t, e) {
  // Reserve the header only if the focused CRT would extend behind it.
  const n = getScreenCenter();
  const s = MathUtils.degToRad(camera.fov);
  const r = 2 * Math.atan(Math.tan(s / 2) * camera.aspect);
  const header =
    (innerWidth - innerHeight * 1.24) / 2 < controlsWidth
      ? Math.min(0.32, controlsHeight / innerHeight)
      : 0;
  // Leave a stable caption margin so the camera stays still between lines.
  const footer = Math.min(0.18, Math.max(0.051, (innerWidth < 620 ? 60 : 44) / innerHeight));
  const height = Math.min(0.9, 1 - footer - header);
  const a = Math.max(1.02 / Math.tan(s / 2) / height, 1.36 / Math.tan(r / 2) / 0.95);
  if (camera.aspect > 0.88) n.y += (1.02 * (header - footer)) / height;
  // Ease back just enough to see the light escape around the monitor.
  const room = afterglow.distance * smoothstep(.9, 1.55, camera.aspect);
  let o = vec3(n.x, n.y, n.z - a * (1 + room * .37));
  let l = saturate((1 - camera.aspect) / 0.5);
  let c = CLOSE_EYE.clone().add(vec3(0.12 * l, 0.53 + 1.2 * l, -1.14 - 2.65 * l));
  let h = CLOSE_TARGET.clone().add(vec3(0.05 * l, 0.62 - 0.64 * l, -0.6 * l));
  let f = smoothstep(0.3, 0.52, i);
  let u = Math.max(
    smoothstep(0.8, 0.98, i),
    (camera.aspect < 1 ? 0.9 : HOVER_ZOOM) * easeInOutCubic(hoverZoom),
  );
  let d = FAR_EYE.clone().lerp(c, f);
  let g = FAR_TARGET.clone().lerp(h, f);
  d.lerp(o, u);
  g.lerp(n, u);
  let v = 1 - u;
  g.x += (t - 0.5) * -0.9 * f * v;
  g.y += (0.5 - e) * 0.55 * f * v;
  if (!reducedMotion) d.y += Math.sin(performance.now() / 1700) * 0.02 * f * v;
  if (inspectView > 1e-3) {
    const w = easeInOutCubic(inspectView);
    const p = inspected.getWorldPosition(vec3());
    const q = inspected.getWorldDirection(vec3());
    if (q.dot(d.clone().sub(p)) < 0) q.negate();
    const dist = inspected === portrait
      ? frameScale * Math.max(.96 / Math.tan(s / 2), 1.12 / Math.tan(r / 2))
      : Math.max(0.4 / Math.tan(s / 2), 0.35 / Math.tan(r / 2));
    d.lerp(p.clone().addScaledVector(q, dist), w);
    g.lerp(p, w);
  }
  if (gift && !reducedMotion) {
    const lean = smoothstep(0, 0.93, gift.phase);
    const distance = Math.max(1, 0.8 / camera.aspect);
    d.lerp(strapCenter.clone().addScaledVector(vec3(-0.65, 2.35, -1.55), distance), lean);
    g.lerp(strapCenter, lean);
  }
  camera.position.copy(d);
  camera.lookAt(g);
}
var raycaster = new Raycaster();
var pointerNdc = new Vector2();
var hoverKind = null;
var pointerInside = false;
var pointerX = 0.5;
var pointerY = 0.5;
var lookX = 0.5;
var lookY = 0.5;
var hoverZoom = 0;
var inspectView = 0;
var inspectTarget = 0;
let inspected = note;
var pointerOnScreen = false;
var touchOnScreen = false;
var HOVER_ZOOM = 0.62;
var pickTargets = () => [
  strap,
  screenMesh,
  note,
  ...portraitFrame.children,
  keyboardCase,
  keyboard.userData.keys,
  ...mouseModel.targets,
  ...mug.children,
  ...lamp.children,
  ...(floppy.onDesk ? floppyRig.children : []),
  ...glasses.parts.filter((part) => part.parent.visible),
  powerButton,
  powerLed,
];
ejectButton.userData.kind = "eject";
ejectButton.material = ejectButton.material.clone();
const ejectScreen = vec3();
function pick(i) {
  let t = glCanvas.getBoundingClientRect();
  // The real button is only a few pixels high at desk distance.
  if (floppy.canEject()) {
    ejectButton.getWorldPosition(ejectScreen).project(camera);
    const x = i.clientX - t.left - ((1 + ejectScreen.x) * t.width) / 2;
    const y = i.clientY - t.top - ((1 - ejectScreen.y) * t.height) / 2;
    const touch = i.pointerType === "touch";
    if (Math.abs(x) < (touch ? 23 : 16) && Math.abs(y) < (touch ? 21 : 10))
      return {
        object: ejectButton,
      };
  }
  return (
    pointerNdc.set(
      ((i.clientX - t.left) / t.width) * 2 - 1,
      -((i.clientY - t.top) / t.height) * 2 + 1,
    ),
    raycaster.setFromCamera(pointerNdc, camera),
    raycaster.intersectObjects(pickTargets(), false)[0] || null
  );
}
var deskActive = () => view > 0.44;
function screenPoint(i) {
  return {
    x: Math.floor(i.uv.x * 400),
    y: Math.floor((1 - i.uv.y) * 300),
  };
}
glCanvas.addEventListener("pointermove", (i) => {
  if (i.pointerType === "mouse" && deskActive() && (i.movementX || i.movementY))
    mouseUntil = performance.now() + 1550;
  if (mouseDrag === i.pointerId) {
    pointer.seen = true;
    screenPointer(
      "move",
      Math.max(0, Math.min(399, pointer.x + i.movementX)),
      Math.max(0, Math.min(299, pointer.y + i.movementY)),
    );
    return;
  }
  let t = glCanvas.getBoundingClientRect();
  pointerX = (i.clientX - t.left) / t.width;
  pointerY = (i.clientY - t.top) / t.height;
  pointerInside = true;
  let e = deskActive() ? pick(i) : null;
  let n = e && e.object.userData.kind;
  let live = n === "screen" && state.mode !== "off" && stage === stops.length - 1;
  if ((i.pointerType === "mouse" && (pointerOnScreen = live), live)) {
    let s = screenPoint(e);
    pointer.seen = i.pointerType === "mouse";
    screenPointer("move", s.x, s.y, i.pointerType !== "mouse");
  } else pointer.seen = false;
  if (n !== hoverKind) {
    if (n && (n !== "screen" || !live)) sfx.hover();
    hoverKind = n;
  }
  glCanvas.style.cursor = live ? "none" : n ? "pointer" : "default";
});
glCanvas.addEventListener("pointerleave", () => {
  pointerInside = false;
  pointer.seen = false;
  hoverKind = null;
  pointerOnScreen = false;
});
var pressHit = null;
glCanvas.addEventListener("contextmenu", (event) => {
  if (deskActive()) event.preventDefault();
});
glCanvas.addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey || event.metaKey || !event.deltaY || view < 0.24) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const now = performance.now();
    mouseUntil = now + 1550;
    mouseMotion.scroll(event.deltaY * unit);
  },
  {
    passive: true,
  },
);
glCanvas.addEventListener("mousedown", (event) => {
  if (!deskActive() || (event.button !== 0 && event.button !== 2)) return;
  if (event.button === 0 && pressHit?.object.userData.kind === "keyboard") return;
  const now = performance.now();
  mouseUntil = now + 1550;
  event.preventDefault();
  ensureAudio();
  mouseMotion.button(event.button === 2 ? 1 : 0, true);
});
addEventListener("mouseup", (event) => {
  if (event.button === 0 || event.button === 2)
    mouseMotion.button(event.button === 2 ? 1 : 0, false);
});
var outsideTap = null;
glCanvas.addEventListener("pointerdown", (i) => {
  if (i.button !== 0) return;
  if (i.pointerType !== "mouse") i.preventDefault();
  // mousedown keeps focus where it is, so hand keys back to the desk after a top-bar click.
  if (document.activeElement?.closest("#top,#srnav")) document.activeElement.blur();
  ensureAudio();
  if (state.musicOn) startMusic();
  byId("hint").classList.add("heard");
  let t = deskActive() ? pick(i) : null;
  if (gift) {
    leaveGift();
    pressHit = null;
    return;
  }
  if (inspectTarget && t?.object.userData.kind !== inspected.userData.kind) {
    inspectTarget = 0;
    if (inspected === note) sfx.paper();
    pressHit = null;
    return;
  }
  if (
    stage === stops.length - 1 &&
    !["screen", "power", "eject", "floppy", "note"].includes(t && t.object.userData.kind)
  ) {
    outsideTap = {
      x: i.clientX,
      y: i.clientY,
    };
    pressHit = null;
    return;
  }
  if (
    ((pressHit = t),
    i.pointerType !== "mouse" && (touchOnScreen = !!t && t.object.userData.kind === "screen"),
    !t)
  )
    return;
  let e = t.object.userData.kind;
  if (e === "keyboard") {
    mouseUntil = 0;
    onCap(t);
    return;
  }
  mouseUntil = performance.now() + 1550;
  if (i.pointerType !== "mouse") mouseMotion.button(0, true);
  if (e === "mouse") {
    mouseHeld = true;
    mouseDrag = i.pointerId;
    glCanvas.setPointerCapture(i.pointerId);
    pointer.seen = true;
    screenPointer("down", pointer.x < 0 ? 200 : pointer.x, pointer.y < 0 ? 150 : pointer.y);
    return;
  }
  if (e === "screen") {
    if (state.mode === "off") {
      setPower(true);
      return;
    }
    if (stage < stops.length - 1) {
      pressHit = null;
      mouseMotion.button(0, false);
      stepStage(1);
      return;
    }
    let n = screenPoint(t);
    mouseHeld = true;
    glCanvas.setPointerCapture(i.pointerId);
    screenPointer("down", n.x, n.y, i.pointerType !== "mouse");
    return;
  }
  useObject(e, t);
});
addEventListener("pointerup", (i) => {
  if (outsideTap) {
    let d = Math.hypot(i.clientX - outsideTap.x, i.clientY - outsideTap.y);
    outsideTap = null;
    pressHit = null;
    if (d < 12 && i.target === glCanvas) stepStage(-1);
    return;
  }
  if (pressHit && pressHit.object.userData.kind === "screen") {
    let t = pick(i);
    if (t && t.object.userData.kind === "screen") {
      let e = screenPoint(t);
      screenPointer("up", e.x, e.y);
    } else screenPointer("cancel", pointer.x, pointer.y);
  }
  pressHit = null;
});
const scratch = document.getElementById("scratch");
const legends = buildKeyLegends();
function buildKeyLegends() {
  const atlas = document.createElement("canvas");
  atlas.width = 1536;
  atlas.height = 480;
  const ctx = atlas.getContext("2d");
  const positions = [];
  const uv = [];
  const indices = [];
  const short = {
    Escape: "Esc",
    Backspace: "Backspace",
    ControlLeft: "Ctrl",
    ControlRight: "Ctrl",
    MetaLeft: "◆",
    MetaRight: "◆",
    ShiftLeft: "Shift",
    ShiftRight: "Shift",
    CapsLock: "Caps",
    BracketLeft: "[",
    BracketRight: "]",
    Equal: "=",
    Minus: "−",
    Semicolon: ";",
    Quote: "'",
    Period: ".",
    Comma: ",",
    Slash: "/",
    Backslash: "\\",
    Space: "",
  };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const key of keyList) {
    const col = key.i % 16;
    const row = Math.floor(key.i / 16);
    const text = short[key.code] ?? key.code.replace(/^(Key|Digit)|Left$|Right$/g, "");
    ctx.fillStyle = "#100e0c";
    ctx.font = (text.length > 1 ? "bold 40px" : "bold 58px") + " Arial";
    ctx.fillText(text, col * 96 + 48, row * 96 + 47, 88);
    if (text === "F" || text === "J") ctx.fillRect(col * 96 + 33, row * 96 + 81, 30, 6);
    const v = positions.length / 3;
    key.legend = v;
    for (const [dx, dz] of [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, 1],
    ])
      positions.push(key.x + dx * 0.109 * key.sx, capTop + 0.002, key.z + dz * 0.109);
    uv.push(
      col / 16,
      1 - (row + 1) / 5,
      (col + 1) / 16,
      1 - (row + 1) / 5,
      (col + 1) / 16,
      1 - row / 5,
      col / 16,
      1 - row / 5,
    );
    indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const geo = new BufferGeometry();
  const attr = new BufferAttribute(new Float32Array(positions), 3);
  geo.setAttribute("position", attr);
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(indices);
  keyboard.add(
    new Mesh(
      geo,
      new MeshBasicMaterial({
        map: new CanvasTexture(atlas),
        alphaTest: 0.36,
        toneMapped: false,
      }),
    ),
  );
  return attr;
}
const held = new Map();
const caps = new Map(keyList.map((key) => [key.code, key]));
const taps = new Map();
const hands = createHands(handsRig, caps, studio.cuffMaterial, {
  Geometry: BufferGeometry,
  Attribute: BufferAttribute,
  Mesh: Mesh,
  Material: MeshStandardMaterial,
  Vector: Vector3,
  Quaternion: Quaternion,
});

const layer = {
  ArrowUp: "KeyI",
  ArrowLeft: "KeyJ",
  ArrowDown: "KeyK",
  ArrowRight: "KeyL",
  Delete: "Backspace",
  Backquote: "Escape",
};
let nextFn = false;
let nextShift = false;
let capsLock = false;
let mouseDrag = null;
let mouseHeld = false;
let mouseUntil = 0;
let rightUntil = 0;
const activeFingers = {
  L: Array(5),
  R: Array(5),
};
const idleMotion = createIdleMotion();
function interruptIdle() {
  const now = performance.now();
  idleMotion.reset();
  deskVoice?.cancelCough();
  coffee.interruptIdle(now);
  if (currentLine?.id === "idle") stopSpeaking(now);
}
for (const event of ["pointermove", "pointerdown", "pointerup", "keydown", "keyup", "wheel", "blur", "focus"]) {
  window.addEventListener(event, interruptIdle, { capture: true, passive: true });
}
document.addEventListener("visibilitychange", interruptIdle);

function animateHands(time, dt, disk, cover, idlePose) {
  activeFingers.L.fill(null);
  activeFingers.R.fill(null);
  for (const [key, until] of taps) {
    if (
      time >= until &&
      (key.offset >= travel - 0.0001 || time >= until + 180 || coffee.drinking)
    ) {
      taps.delete(key);
      if (![...held.values()].includes(key)) keyDepth(key, false);
    } else activeFingers[key.side][key.finger] = key;
  }
  for (const key of held.values()) activeFingers[key.side][key.finger] = key;
  // The right hand lives on the mouse. It only crosses to the keyboard for
  // keys on the right half and stays a moment between keystrokes, unless
  // the mouse moves, scrolls or clicks: then it goes straight back.
  const typing = activeFingers.R.some(Boolean);
  if (typing) rightUntil = time + 1200;
  const mousing = performance.now() < mouseUntil;
  const onMouse =
    coffee.drinking || mouseHeld || mouseMotion.busy || (!typing && (mousing || time >= rightUntil));
  if (disk || cover?.lift || gift) {
    for (const key of activeFingers.L) if (key) keyDepth(key, 0);
    activeFingers.L.fill(null);
  }
  hands.L.update(activeFingers.L, dt, false, MOUSE_REST, mouseMotion, mug, 0, disk, cover, idlePose, gift);
  hands.R.update(activeFingers.R, dt, onMouse, MOUSE_REST, mouseMotion, mug, coffeePhase);
  // Let the key travel with the last part of the downstroke. A rapid tap
  // still gets a complete stroke even when the next frame arrives late.
  for (const hand of [hands.L, hands.R]) {
    for (const finger of hand.rig.fingers) {
      const key = finger.key;
      if (!key) continue;
      const distance = finger.current[1] - key.press[1];
      keyDepth(key, saturate(1 - distance / travel) * smoothstep(0.93, 1, hand.transfer));
    }
  }
}
function openScratch() {
  openApp("scratch");
  scratch.focus({
    preventScroll: true,
  });
}
function drawScratch(win, x, y, w, h, scratch = document.getElementById("scratch")) {
  const value = scratch.value;
  const width = w - 20;
  const caret =
    scratch.selectionDirection === "backward" ? scratch.selectionStart : scratch.selectionEnd;
  // Keep UTF-16 offsets for native selection, including pasted emoji.
  if (win.value !== value || win.lineWidth !== width || win.lang !== state.L) {
    const lines = [];
    let start = 0;
    let line = "";
    for (const ch of value) {
      if (ch === "\n" || (line && measureText(line + ch, 12) > width)) {
        const space = ch === "\n" ? -1 : line.lastIndexOf(" ");
        const split = space > 0 ? space + 1 : line.length;
        lines.push({
          start,
          line: line.slice(0, split),
        });
        start += split + (ch === "\n" ? 1 : 0);
        line = line.slice(split);
      }
      if (ch !== "\n") line += ch;
    }
    lines.push({
      start,
      line,
    });
    Object.assign(win, {
      lines,
      value,
      lineWidth: width,
      lang: state.L,
    });
  }
  const count = Math.max(1, Math.floor((h - 8) / 17));
  const lines = win.lines;
  const current = lines.findIndex((r) => caret <= r.start + r.line.length);
  win.first = Math.max(0, Math.min(win.first || 0, current, lines.length - count));
  if (current >= win.first + count) win.first = current - count + 1;
  const visible = lines.slice(win.first, win.first + count);
  const left = x + 10;
  for (const [row, { start, line }] of visible.entries()) {
    const top = y + 5 + row * 17;
    const rtl = /^[^A-Za-z]*[\u0600-\u06ff]/.test(line) || (!line && isArabic());
    const at = (n) =>
      Math.round(left + (rtl ? width : 0) + (rtl ? -1 : 1) * measureText(line.slice(0, n), 12));
    const first = Math.max(0, scratch.selectionStart - start);
    const last = Math.min(line.length, scratch.selectionEnd - start);
    drawText(line, at(0), top + 12, {
      s: 12,
      dir: rtl ? "rtl" : "ltr",
      a: rtl ? "right" : "left",
    });
    if (first < last) {
      screenCtx.globalCompositeOperation = "difference";
      fillRect(Math.min(at(first), at(last)), top, Math.abs(at(first) - at(last)), 16, WHITE);
      screenCtx.globalCompositeOperation = "source-over";
    }
    if (
      row + win.first === current &&
      document.activeElement === scratch &&
      scratch.selectionStart === scratch.selectionEnd
    )
      fillRect(at(caret - start), top, 2, 15, RED);
    visible[row].at = at;
  }
  win.hits.push({
    x,
    y,
    w,
    h,
    fn: (p) => {
      scratch.focus({
        preventScroll: true,
      });
      if (!Number.isFinite(p?.x)) return;
      const row =
        visible[Math.max(0, Math.min(visible.length - 1, Math.floor((p.y - y - 5) / 17)))];
      let best = 0;
      let dist = Infinity;
      for (let j = 0; j <= row.line.length; ) {
        const next = Math.abs(row.at(j) - p.x);
        if (next < dist) {
          dist = next;
          best = j;
        }
        j += row.line.codePointAt(j) > 65535 ? 2 : 1;
      }
      scratch.setSelectionRange(row.start + best, row.start + best);
    },
  });
}
function keyDepth(key, depth) {
  const offset = travel * depth;
  if (key.offset === offset) return;
  key.offset = offset;
  const matrix = new Matrix4().compose(
    vec3(key.x, capTop - 0.0625 - offset, key.z),
    new Quaternion(),
    vec3(key.sx, 1, 1),
  );
  for (let i = key.legend; i < key.legend + 4; i++) legends.setY(i, capTop + 0.002 - offset);
  legends.needsUpdate = true;
  keyboard.userData.keys.setMatrixAt(key.i, matrix);
  keyboard.userData.keys.instanceMatrix.needsUpdate = true;
}
let typingCount = 0, lastTypedAt = 0;
function pressKey(key, source) {
  if (!key || held.has(source)) return;
  if (state.mode === "desk" && state.L === "en" && !spokenLines[spokenKey("keys")] &&
      /^(Key[A-Z]|Digit[0-9]|Space)$/.test(key.code)) {
    const now = performance.now();
    typingCount = now - lastTypedAt < 1200 ? typingCount + 1 : 1;
    lastTypedAt = now;
    if (typingCount >= 5) {
      typingCount = 0;
      say("keys");
    }
  }
  if (state.soundOn && ![...held.values()].includes(key)) inputAudio?.key(key, true);
  held.set(source, key);
  if (!mouseHeld) mouseUntil = 0;
  key.offset = undefined;
  taps.set(key, performance.now() + 98 + (key.side === "R" ? 125 * (1 - hands.R.transfer) : 0));
}
function releaseKey(source) {
  const key = held.get(source);
  held.delete(source);
  if (key && ![...held.values()].includes(key)) {
    if (state.soundOn) inputAudio?.key(key, false);
    if (!taps.has(key)) keyDepth(key, false);
  }
}
function dispatchDeskKey(event) {
  if (inspectTarget && event.key === "Escape") {
    inspectTarget = 0;
    if (inspected === note) sfx.paper();
    return true;
  }
  if (deskUI.cinemaOpen || deskUI.menu) return deskUI.key(event);
  const win = activeApp();
  if (event.key === "Escape" && win?.expanded) {
    win.expanded = false;
    return true;
  }
  if (event.key === "Escape" && win) {
    closeApp(win);
    return true;
  }
  if (win?.video && event.key === " ") {
    if (!event.repeat) deskUI.toggleVideo(win);
    return true;
  }
  if (win?.file?.waveform && event.key === " ") {
    if (!event.repeat) deskUI.toggleFile();
    return true;
  }
  if (win?.id === "scratch" && document.activeElement === scratch) return false;
  if (
    win?.hits.length &&
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"].includes(event.key)
  ) {
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const count = win.hits.length;
    if (event.key === "Enter") win.hits[win.keyboardIndex ?? 0].fn(true);
    else
      win.keyboardIndex =
        ((win.keyboardIndex ?? (back ? 0 : -1)) + (back ? -1 : 1) + count) % count;
    return true;
  }
  if (event.key.length === 1) {
    openScratch();
    scratch.setRangeText(event.key, scratch.selectionStart, scratch.selectionEnd, "end");
    return true;
  }
  screenKey(event);
  return ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Enter", "Escape"].includes(event.key);
}
addEventListener("keydown", (event) => {
  if (gift) {
    leaveGift();
    if (event.key === "Escape") return;
  }
  if (!deskActive() || event.target.closest?.("#top,#srnav") || event.defaultPrevented) return;
  ensureAudio();
  const mapped = layer[event.code];
  if (mapped) pressKey(caps.get("Fn"), "Fn:" + event.code);
  pressKey(caps.get(mapped ?? event.code), event.code);
  if (activeApp()?.id === "mail" && state.mode === "desk" && !deskUI.menu) {
    if (!event.isComposing && deskUI.mailKey(event)) event.preventDefault();
    return;
  }
  if (
    event.target.closest?.("#compose") ||
    state.mode !== "desk" ||
    event.ctrlKey ||
    event.metaKey ||
    event.isComposing
  )
    return;
  if (event.altKey) {
    if (!event.repeat && ["KeyL", "KeyM"].includes(event.code)) {
      event.preventDefault();
      if (event.code === "KeyL") toggleLanguage();
      else toggleSound();
    }
    return;
  }
  if (dispatchDeskKey(event)) event.preventDefault();
});
addEventListener("keyup", (event) => {
  releaseKey(event.code);
  releaseKey("Fn:" + event.code);
});
function releasePointer(event) {
  if (event?.pointerType !== "mouse") mouseMotion.button(0, false);
  if (mouseDrag !== null || pressHit?.object.userData.kind === "screen")
    screenPointer(event?.type === "pointerup" ? "up" : "cancel", pointer.x, pointer.y);
  mouseDrag = null;
  mouseHeld = false;
  pressHit = null;
  releaseKey("pointer");
}
addEventListener("pointerup", releasePointer);
glCanvas.addEventListener("pointercancel", (event) => {
  mouseMotion.reset();
  releasePointer(event);
});
glCanvas.addEventListener("lostpointercapture", releasePointer);
addEventListener("blur", () => {
  for (const source of held.keys()) releaseKey(source);
  for (const key of taps.keys()) keyDepth(key, false);
  taps.clear();
  mouseMotion.reset();
  nextFn = nextShift = false;
  releasePointer();
});
function onCap(hit) {
  const key = keyList.find((k) => k.i === hit.instanceId);
  if (!key) return;
  pressKey(key, "pointer");
  if (key.code === "Fn") {
    nextFn = !nextFn;
    return;
  }
  if (key.code.startsWith("Shift")) {
    nextShift = !nextShift;
    return;
  }
  if (key.code === "CapsLock") {
    capsLock = !capsLock;
    return;
  }
  let value = key.code.replace(/^Key|^Digit/, "");
  if (key.code === "Space") value = " ";
  if (value.length === 1) value = value.toLowerCase();
  const special = {
    Comma: ",",
    Period: ".",
    Slash: "/",
    Semicolon: ";",
    Quote: "'",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Backquote: "`",
    Backslash: "\\",
  };
  value = special[key.code] ?? value;
  if (nextFn) {
    const command = Object.keys(layer).find((code) => layer[code] === key.code);
    if (command) value = command === "Backquote" ? String.fromCharCode(96) : command;
    nextFn = false;
  }
  if (key.code.startsWith("Key") && value.length === 1) {
    if (nextShift !== capsLock) value = value.toUpperCase();
  } else if (nextShift && value.length === 1) {
    const symbols = "1234567890-=[];,./" + String.fromCharCode(39, 92, 96);
    const shifted = "!@#$%^&*()_+{}:<>?" + String.fromCharCode(34, 124, 126);
    value = shifted[symbols.indexOf(value)] ?? value;
  }
  nextShift = false;
  if (state.mode !== "desk") return;
  const isMail = activeApp()?.id === "mail";
  if (
    isMail &&
    deskUI.mailKey({
      key: value,
    })
  )
    return;
  if (activeApp()?.id === "scratch" || isMail) {
    const scratch = isMail
      ? deskUI.mail.field || deskUI.mail.message
      : document.getElementById("scratch");
    if (scratch.readOnly) return;
    scratch.focus({
      preventScroll: true,
    });
    if (value.startsWith("Arrow")) {
      const delta = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowDown: 1,
      }[value];
      let cursor = scratch.selectionEnd;
      if (value === "ArrowUp" || value === "ArrowDown") {
        const lines = scratch.value.split("\n");
        const prefix = scratch.value.slice(0, cursor).split("\n");
        const row = Math.max(0, Math.min(lines.length - 1, prefix.length - 1 + delta));
        cursor =
          lines.slice(0, row).reduce((sum, line) => sum + line.length + 1, 0) +
          Math.min(prefix.at(-1).length, lines[row].length);
      } else cursor = Math.max(0, cursor + delta);
      scratch.setSelectionRange(cursor, cursor);
    } else if (value === "Backspace" || value === "Delete") {
      const start = scratch.selectionStart;
      const end = scratch.selectionEnd;
      scratch.setRangeText(
        "",
        start === end && value === "Backspace" ? Math.max(0, start - 1) : start,
        start === end && value === "Delete" ? end + 1 : end,
        "end",
      );
    } else if (value.length === 1 || value === "Enter")
      scratch.setRangeText(
        value === "Enter" ? "\n" : value,
        scratch.selectionStart,
        scratch.selectionEnd,
        "end",
      );
    else if (!isMail)
      dispatchDeskKey({
        key: value,
      });
    if (isMail)
      scratch.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
  } else
    dispatchDeskKey({
      key: value,
    });
}
const floppy = createFloppy(floppyRig, FLOPPY_REST, computer, driveLight, ejectButton, {
  sound: (kind) => {
    if (state.soundOn) diskAudio?.play(kind);
  },
  load() {
    if (state.mode === "off" || state.mode === "shutdown") setPower(true);
    say("disk");
  },
  ready: () => state.mode === "desk",
  open: () => openFromDesk("files"),
});
function useObject(i) {
  if (i === "strap") {
    if (stage !== 1 || glide || coffee.drinking || held.size || listening || glassesMotion.busy ||
        (!floppy.onDesk && !floppy.mounted) || deskVoice?.coughPose()?.lift) return;
    if (state.soundOn && state.L === "en") deskVoice?.prepareGift();
    gift = { start: performance.now(), phase: 0, point: strapStart.clone(), leaving: false };
  } else if (i === "mug") coffee.begin(performance.now());
  else if (i === "lamp") {
    // The left hand presses the switch when it is free; otherwise the click does.
    if (pressBusy()) return;
    const handFree = handsRig.visible && !floppyBusy() && !glassesMotion.busy && !gift;
    if (!handFree || !lampPress.begin(performance.now(), toggleLamp)) toggleLamp();
  } else if (i === "floppy") {
    if (!glassesMotion.busy && !pressBusy()) floppy.begin(performance.now());
  }
  else if (i === "glasses") toggleClear();
  else if (i === "eject") deskUI.eject();
  else if (i === "power") {
    // The left hand presses it when it is free; otherwise the click does.
    if (pressBusy()) return;
    const handFree = handsRig.visible && !floppyBusy() && !glassesMotion.busy && !gift;
    if (!handFree || !powerPress.begin(performance.now(), togglePower)) togglePower();
  } else if (i === "portrait") {
    inspected = portrait;
    inspectTarget = inspectTarget ? 0 : 1;
  } else if (i === "note") {
    inspected = note;
    sfx.paper();
    note.userData.wig = performance.now();
    inspectTarget = inspectTarget ? 0 : 1;
    if (inspectTarget) say("note2");
  }
}
var view = 0;
var scrollTarget = 0;
var poweredOn = false;
var greeted = false;
var lastScrollBlip = 0;
function readScroll() {
  let i = document.documentElement.scrollHeight - innerHeight;
  scrollTarget = i > 0 ? saturate(scrollY / i) : 0;
}
addEventListener("scroll", readScroll, {
  passive: true,
});
// The page moves in three stops instead of free scrolling: the room, the
// desk, and the screen. One wheel flick, swipe, Page key or click on the PC
// glides to the next stop; further input waits until the glide has settled.
const stops = [0, 0.62, 1];
let stage = 0;
let glide = null;
let quietUntil = 0;
const scrollRange = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
function nearestStage() {
  let best = 0;
  stops.forEach((s, k) => {
    if (Math.abs(s - scrollTarget) < Math.abs(stops[best] - scrollTarget)) best = k;
  });
  return best;
}
// Where the camera actually moves between two stops. The rest of each
// stretch changes nothing on screen, so the glide spends all its time here.
const bands = [
  [0.02, 0.52],
  [0.8, 0.98],
];
function goStage(next) {
  inspectTarget = 0;
  if (next <= 0) scratch.blur();
  next = Math.max(0, Math.min(stops.length - 1, next));
  const from = scrollRange() ? scrollY / scrollRange() : 0;
  const to = stops[next];
  stage = next;
  if (Math.abs(to - from) < 1e-4) return;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  let [a, b] = [low, high];
  for (const [l, h] of bands)
    if (h > low && l < high) {
      a = Math.max(low, l);
      b = Math.min(high, h);
      break;
    }
  if (to < from) [a, b] = [b, a];
  const span = Math.abs(b - a);
  glide = {
    from,
    to,
    a,
    b,
    start: performance.now(),
    duration: 1000 + 1100 * Math.min(1, span / 0.5),
  };
  quietUntil = Infinity;
  const put = (x) => {
    scrollTo(0, x * scrollRange());
    readScroll();
    view = scrollTarget;
  };
  put(a);
  const step = (now) => {
    if (!glide) return;
    const t = Math.min(1, (now - glide.start) / glide.duration);
    // Smootherstep: no jolt as the camera sets off or arrives.
    const e = t * t * t * (t * (t * 6 - 15) + 10);
    put(t < 1 ? glide.a + (glide.b - glide.a) * e : glide.to);
    if (t < 1) requestAnimationFrame(step);
    else {
      glide = null;
      quietUntil = performance.now() + 450;
    }
  };
  requestAnimationFrame(step);
}
function stepStage(direction) {
  if (gift) return leaveGift();
  if (inspectTarget) {
    inspectTarget = 0;
    if (inspected === note) sfx.paper();
    return;
  }
  const now = performance.now();
  if (glide || now < quietUntil) {
    if (!glide) quietUntil = now + 380;
    return;
  }
  goStage(stage + direction);
}
addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (Math.abs(event.deltaY) < 4) return;
    stepStage(event.deltaY > 0 ? 1 : -1);
  },
  {
    passive: false,
  },
);
let swipeY = null;
addEventListener(
  "touchstart",
  (event) => {
    swipeY =
      event.touches.length === 1 && !event.target.closest?.("#top,#srnav,button,a,textarea")
        ? event.touches[0].clientY
        : null;
  },
  {
    passive: true,
  },
);
addEventListener(
  "touchmove",
  (event) => {
    if (swipeY !== null && !pressHit) event.preventDefault();
  },
  {
    passive: false,
  },
);
addEventListener(
  "touchend",
  (event) => {
    if (audioCtx?.state === "suspended" && state.soundOn) ensureAudio();
    if (swipeY === null || pressHit || mouseHeld) {
      swipeY = null;
      return;
    }
    const dy = swipeY - event.changedTouches[0].clientY;
    swipeY = null;
    if (Math.abs(dy) > 40) stepStage(dy > 0 ? 1 : -1);
  },
  {
    passive: true,
  },
);
addEventListener(
  "keydown",
  (event) => {
    if (event.target.closest?.("textarea,input,button")) return;
    const atDesk = deskActive();
    const down = event.key === "PageDown" || (!atDesk && [" ", "ArrowDown"].includes(event.key));
    const up = event.key === "PageUp" || (!atDesk && event.key === "ArrowUp");
    if (!down && !up) return;
    event.preventDefault();
    if (state.soundOn) ensureAudio();
    stepStage(down ? 1 : -1);
  },
  true,
);
addEventListener("resize", () => {
  if (!glide) scrollTo(0, stops[stage] * scrollRange());
});
addEventListener("load", () => {
  readScroll();
  stage = nearestStage();
  scrollTo(0, stops[stage] * scrollRange());
});
function resize() {
  let i = innerWidth;
  let t = innerHeight;
  renderer.setSize(i, t, false);
  camera.aspect = i / t;
  let e = i / t;
  camera.fov =
    e < 1
      ? Math.min(92, 2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(36)) / e)))
      : 58;
  camera.updateProjectionMatrix();
  readScroll();
}
addEventListener("resize", resize);
var renderStyle = {
  mode: +(new URLSearchParams(location.search).get("style") ?? 1),
};
if (Number.isNaN(renderStyle.mode)) renderStyle.mode = 1;
var asciiTarget = new WebGLRenderTarget(4, 4, {
  type: HalfFloatType,
  depthBuffer: true,
});
var glyphAtlas = (() => {
  let i = " .:-=+*#%@";
  let n = document.createElement("canvas");
  n.width = 24 * i.length;
  n.height = 36;
  let s = n.getContext("2d");
  s.fillStyle = "#000";
  s.fillRect(0, 0, n.width, 36);
  s.fillStyle = "#fff";
  s.font = `700 ${36 * 0.78}px ui-monospace, Menlo, Consolas, monospace`;
  s.textAlign = "center";
  s.textBaseline = "middle";
  [...i].forEach((a, o) => s.fillText(a, o * 24 + 24 / 2, 36 / 2 + 1));
  let r = new CanvasTexture(n);
  return ((r.minFilter = r.magFilter = LinearFilter), (r.generateMipmaps = false), r);
})();
var asciiMaterial = new ShaderMaterial({
  toneMapped: false,
  depthTest: false,
  depthWrite: false,
  uniforms: {
    ...afterglow.uniforms,
    tSrc: {
      value: asciiTarget.texture,
    },
    tGlyph: {
      value: glyphAtlas,
    },
    res: {
      value: new Vector2(1, 1),
    },
    mode: {
      value: 0,
    },
    px: {
      value: 1,
    },
    exposure: {
      value: 1.05,
    },
  },
  vertexShader:
    "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `
  uniform sampler2D tSrc, tGlyph; uniform vec2 res; uniform int mode; uniform float px, exposure; varying vec2 vUv;
  vec3 aces(vec3 x){ x *= exposure * .6; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  vec3 srgb(vec3 c){ return pow(c, vec3(1./2.2)); }
  vec3 src(vec2 uv){ return srgb(aces(texture2D(tSrc, uv).rgb)); }
  float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
  float bayer(vec2 a){ return (b2(.25 * a) * .25 + b2(.5 * a)) * .25 + b2(a); }
  bool red(vec3 c){ return c.r > .34 && c.r > 2.48 * c.g && c.r > 2.48 * c.b; }
  ${roomLight}
  void main(){
    vec2 fc = gl_FragCoord.xy; vec3 col; vec4 raw = texture2D(tSrc, vUv);
    if (raw.a < .5) { gl_FragColor = vec4(pow(clamp(raw.rgb, 0., 1.), vec3(1./2.2)), 1.); return; }
    vec3 INK = vec3(.063,.07,.063), PAPER = vec3(.89,.91,.87), CREAM = vec3(.93,.9,.84);
    if (mode == 1) { /* 1-bit */
      float pitch = max(1., floor(px * 1.25)); vec2 c = floor(fc / pitch); vec2 uv = (c + .5) * pitch / res; vec3 s = src(uv); float L = lum(s);
      vec2 e = vec2(pitch) / res; float lx = lum(src(uv + vec2(e.x,0.))) - lum(src(uv - vec2(e.x,0.))), ly = lum(src(uv + vec2(0.,e.y))) - lum(src(uv - vec2(0.,e.y)));
      float edge = length(vec2(lx, ly)); L = smoothstep(.072, .865, L);
      float d = bayer(c) + .0078125;
      L *= 1. - .79 * smoothstep(.15,.6,edge) * (1. - smoothstep(.1,.7,L));
      bool on = L <= d;
      col = red(s) ? (d < smoothstep(.16,.87,s.r) ? vec3(.84,.2,.13) : INK) : (on ? INK : PAPER);
      // Keep the strap's ink pattern and use yellow for the paper pixels.
      if (!on && s.r > .55 && s.g > .72*s.r && s.b < .22*s.g)
        col = vec3(1., .8, .071);
    } else if (mode == 2) { /* ASCII */
      vec2 cell = vec2(8., 13.) * px; vec2 c = floor(fc / cell); vec2 uv = (c + .5) * cell / res; vec3 s = src(uv);
      float L = clamp(pow(lum(s), 1.7) * 1.25, 0., .999); float gi = floor(L * 10.); vec2 f = fract(fc / cell);
      float g = texture2D(tGlyph, vec2((gi + f.x) / 10., 1. - f.y)).r; vec3 tint = mix(CREAM, s * 1.4, .25);
      col = red(s) ? vec3(.9,.25,.15) * g : tint * g;
    } else if (mode == 3) { /* pixel game */
      vec2 c = floor(fc / (4.*px)); vec2 uv = (c + .5) * 4. * px / res; vec3 s = src(uv); float lv = 6.;
      col = floor(s * lv + bayer(c) * .9) / lv; col = mix(col, col * vec3(1.02,.98,1.06), .5);
    } else if (mode == 4) { /* dot matrix */
      vec2 cell = vec2(4.) * px; vec2 c = floor(fc / cell); vec2 uv = (c + .5) * cell / res; vec3 s = src(uv); float L = smoothstep(.05, .85, lum(s));
      vec2 e = cell / res; float lx = lum(src(uv + vec2(e.x,0.))) - lum(src(uv - vec2(e.x,0.))), ly = lum(src(uv + vec2(0.,e.y))) - lum(src(uv - vec2(0.,e.y)));
      bool on = L < bayer(c) * .95 || length(vec2(lx,ly)) > .14; float d = length(fract(fc / cell) - .5) * cell.x; float dot_ = 1. - smoothstep(1.2*px, 1.8*px, d);
      col = mix(PAPER, red(s) ? vec3(.84,.2,.13) : INK, on ? dot_ : 0.);
    } else col = src(vUv);
    if (spill > 0.) col = projectFilm(col, vUv);
    gl_FragColor = vec4(col, 1.);
  }`,
});
var asciiScene = new Scene();
var asciiCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
{
  let i = new Mesh(new PlaneGeometry(2, 2), asciiMaterial);
  i.frustumCulled = false;
  asciiScene.add(i);
}
// At the final zoom the camera is fixed. Keep the room in asciiTarget and
// repaint only the curved CRT until the view changes or the player closes.
let cachedRoom = false;
let sampleStart = 0, sampleFrames = 0;
let previewRatio = deskPixelRatio;
function adjustPlaybackResolution(focused, playing) {
  if (!focused) {
    previewRatio = deskPixelRatio;
    sampleStart = 0;
    if (renderer.getPixelRatio() !== deskPixelRatio) renderer.setPixelRatio(deskPixelRatio);
    return;
  }
  // Measure the idle preview so slower devices can start at a sustainable size.
  const target = playing ? previewRatio : deskPixelRatio;
  if (renderer.getPixelRatio() !== target) {
    renderer.setPixelRatio(target);
    sampleStart = 0;
  }
  const now = performance.now();
  if (!sampleStart) {
    sampleStart = now;
    sampleFrames = 0;
    return;
  }
  sampleFrames++;
  if (now - sampleStart < 1000) return;
  const fps = 1000 * sampleFrames / (now - sampleStart);
  sampleStart = now;
  sampleFrames = 0;
  if (fps >= 28) return;
  const ratio = renderer.getPixelRatio();
  const floor = Math.max(480 / innerWidth, 360 / innerHeight);
  const next = Math.max(floor, ratio * Math.sqrt(fps / 34));
  if (next < ratio - .05) previewRatio = next;
}
function render() {
  const fixedView = view === 1 && deskUI.videoSurface && !afterglow.moving && inspectView < .001;
  adjustPlaybackResolution(fixedView, deskUI.videoSurface?.source.paused === false);
  screenSheen.visible = !renderStyle.mode && !afterglow.active;
  if (screenSheen.visible) {
    cachedRoom = false;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    return;
  }
  let i = renderer.domElement.width;
  let t = renderer.domElement.height;
  if (asciiTarget.width !== i || asciiTarget.height !== t) {
    asciiTarget.setSize(i, t);
    cachedRoom = false;
  }
  asciiMaterial.uniforms.res.value.set(i, t);
  asciiMaterial.uniforms.mode.value = renderStyle.mode;
  asciiMaterial.uniforms.px.value = renderer.getPixelRatio();
  afterglow.render(renderer, camera, screenMesh, asciiCamera, deskUI.videoSurface);
  renderer.setRenderTarget(asciiTarget);
  renderer.setClearAlpha(1);
  const canCacheRoom = fixedView && !glassesMotion.busy;
  if (canCacheRoom && cachedRoom) {
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(screenMesh, camera);
    renderer.autoClear = true;
  } else {
    renderer.render(scene, camera);
    cachedRoom = Boolean(canCacheRoom);
  }
  renderer.setRenderTarget(null);
  renderer.render(asciiScene, asciiCamera);
} // Everything the room hides until the camera turns toward the desk is drawn
// once, out of sight, while the page loads: its shaders compile and its
// textures and shadows upload now instead of stalling the first glide.
function warmScene() {
  const hidden = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  try {
    renderer.compile(scene, camera);
    scene.traverse((o) => {
      const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of list)
        for (const k in m) {
          const t = m[k];
          if (t && t.isTexture) renderer.initTexture(t);
        }
    });
    for (const at of [stops[1], 1]) {
      placeCamera(at, 0.5, 0.5);
      renderer.render(scene, camera);
    }
  } finally {
    hidden.forEach((o) => (o.visible = false));
    placeCamera(0, 0.5, 0.5);
  }
}
var lastFrame = performance.now();
function frame(i) {
  const elapsed = Math.max(0, (i - lastFrame) / 1000);
  let t = Math.min(0.05, elapsed);
  lastFrame = i;
  view += (scrollTarget - view) * (reducedMotion ? 1 : -Math.expm1(-6 * elapsed));
  if (Math.abs(scrollTarget - view) < 1e-4) view = scrollTarget;
  lookX += (pointerX - lookX) * Math.min(1, t * 5);
  lookY += (pointerY - lookY) * Math.min(1, t * 5);
  let e = smoothstep(0.06, 0.3, view);
  computer.rotation.y = Math.PI + (1 - e) * -0.75;
  computer.position.y = COMPUTER_POS.y + (1 - e) * 1.2;
  let n = smoothstep(0.22, 0.3, view);
  computer.visible = n > 0.001;
  fadeMaterials.forEach((g) => {
    g.opacity = n;
    g.depthWrite = n > 0.5;
    g.transparent = n < 1;
  });
  screenGlass.visible = screenMesh.visible = n > 0.2;
  note.visible = n > 0.6;
  let s = smoothstep(0.215, 0.352, view);
  lampLevel += ((lampOn ? 1 : 0.08) * s - lampLevel) * Math.min(1, t * 6);
  backdrop.color.setScalar(0.29 * e + 0.71 * s);
  lampLiner.emissiveIntensity = 0.29 * lampLevel;
  lampLight.intensity = 23 * lampLevel;
  lampBulb.material.color.setRGB(
    1 * lampLevel + 0.05,
    0.94 * lampLevel + 0.04,
    0.8 * lampLevel + 0.03,
  );
  hemiLight.intensity = 0.93 * s;
  keyLight.intensity = 1.22 * (1 - s * 0.48) * e;
  rimLight.intensity = 1.14 * s;
  scene.environmentIntensity = 0.12 * s + 0.05;
  let r = view > 0.22;
  if (
    ((room.visible = r),
    [keyboard, mousePad, mouseRig, mouseCable, mug, lamp, glassesRig].forEach((g) => (g.visible = r)),
    wordmark)
  ) {
    let g = wordmark.userData;
    let v = wordmark.geometry.attributes.position.array;
    let m = smoothstep(0.07, 0.3, view);
    wordmark.material.size =
      Math.max(1.65, Math.min(innerHeight * 0.0031, innerWidth * 0.0022)) *
      renderer.getPixelRatio();
    wordmark.visible = view < 0.33;
    wordmark.material.opacity = 1 - smoothstep(0.26, 0.32, view);
    placeCamera(0, 0.5, 0.5);
    let p = camera.position.clone();
    let y = vec3();
    let E = camera.up.clone();
    camera.getWorldDirection(y);
    let S = vec3().crossVectors(y, E).normalize();
    let A = vec3().crossVectors(S, y).normalize();
    let w = 18 * Math.tan(MathUtils.degToRad(camera.fov) / 2) * camera.aspect;
    let _ = Math.min(11, w * 0.86);
    let b = p.clone().add(y.clone().multiplyScalar(9));
    computer.updateMatrixWorld(true);
    let U = computer.matrixWorld;
    let I = vec3();
    for (let k = 0; wordmark.visible && k < WORDMARK_POINTS; k++) {
      let R = k * 3;
      let V = easeInOutCubic(saturate((m - g.D[k]) / 0.55));
      let W = b.x + S.x * g.A[R] * _ + A.x * g.A[R + 1] * _ * 0.22;
      let H = b.y + S.y * g.A[R] * _ + A.y * g.A[R + 1] * _ * 0.22;
      let j = b.z + S.z * g.A[R] * _ + A.z * g.A[R + 1] * _ * 0.22;
      I.set(g.B[R], g.B[R + 1], g.B[R + 2]).applyMatrix4(U);
      v[R] = lerp(W, I.x, V);
      v[R + 1] = lerp(H, I.y, V) + Math.sin(Math.PI * V) * (1 + (k % 7) * 0.25);
      v[R + 2] = lerp(j, I.z, V);
    }
    if (wordmark.visible) wordmark.geometry.attributes.position.needsUpdate = true;
    let D = g.mark;
    let F = 1 - smoothstep(0.06, 0.12, view);
    D.visible = F > 0.01;
    D.position
      .copy(b)
      .add(S.clone().multiplyScalar(g.markLayout.x * _))
      .add(A.clone().multiplyScalar(g.markLayout.y * _));
    D.quaternion.copy(camera.quaternion);
    D.scale.setScalar(g.markLayout.size * _ * F + 1e-4);
    if (m > 0.02 && m < 0.98 && i - lastScrollBlip > 70) {
      lastScrollBlip = i;
      sfx.blip(Math.floor(m * 40));
    }
  }
  {
    let g = 0;
    hoverZoom += (g - hoverZoom) * Math.min(1, t * (reducedMotion ? 12 : 3.2));
    inspectView += (inspectTarget - inspectView) * Math.min(1, t * (reducedMotion ? 12 : 4));
  }
  updateGift(i, elapsed);
  if (view > 0.42 && !poweredOn) {
    poweredOn = true;
    setPower(true);
  }
  if (view > 0.5 && !greeted && state.mode !== "off") {
    greeted = true;
    setTimeout(() => say("desk"), 200);
  }
  decalMaterials.forEach((g) => g.color.setScalar(0.3 + 0.62 * lampLevel + 0.1 * s));
  // Leaving the desk pauses the film, and its light never reaches the title.
  if (!deskActive()) deskUI.pauseFilm();
  afterglow.update(deskUI.videoSurface, t, smoothstep(0.33, 0.44, view));
  placeCamera(view, lookX, lookY);
  // Toggling clear text resizes and clears the canvas. Paint it afterwards.
  const glassesPose = glassesMotion.update(i);
  if (drawScreen(i)) screenTexture.needsUpdate = true;
  updateVideoTexture(deskUI.videoSurface);
  if (photoVersion !== deskUI.photoVersion) {
    // Release the 1×1 placeholder when the first photo allocates the layer.
    if (!photoVersion) photoTexture.dispose();
    photoVersion = deskUI.photoVersion;
    photoTexture.needsUpdate = true;
  }
  let a = state.bright;
  screenMaterial.color.setScalar(0.15 + 0.95 * a);
  screenGlow.intensity = 9 * a * s + 2 * a;
  powerLed.material.emissiveIntensity = state.mode === "off" ? 0 : 2.2;
  let o = easeInOutCubic(smoothstep(0.36, 0.5, view));
  handsRig.visible = o > 0.001;
  handsRig.position.set(0, -3.2 * (1 - o), -2.2 * (1 - o));
  coffeePhase = coffee.update(i);
  const diskPose = floppy.update(i) || glassesPose || powerPress.update(i) || lampPress.update(i);
  const available = stage > 0 && !glide && state.mode === "desk" &&
    !document.hidden && document.hasFocus() && !listening && !gift && !inspectTarget &&
    !diskPose && !mouseHeld && !pressHit && !held.size && !taps.size && !mouseMotion.busy;
  const atDesk = stage === 1;
  const soundReady = state.soundOn && audioCtx?.state === "running";
  const { pose: idlePose, action } = idleMotion.update(i, t, available, {
    free: !currentLine && !lineQueue.length && !coffee.drinking && i >= nextLineAt,
    motion: atDesk,
    voice: !spokenLines[spokenKey("idle")],
    sound: soundReady && stage === 1,
    coffee: coffee.canSip,
  });
  if (!available || !soundReady) deskVoice?.cancelCough();
  if (action === "cough") deskVoice?.startCough();
  if (action === "voice") say("idle");
  if (action === "sip") coffee.begin(i, true);
  if (atDesk && Math.abs(idlePose.lean) > .0001) {
    const lean = idlePose.lean * (reducedMotion ? .5 : 1);
    camera.translateX(.085 * lean);
    camera.translateY(-.045 * Math.abs(lean));
    if (!reducedMotion) camera.rotateZ(.007 * lean);
  }
  const cover = deskVoice?.coughPose();
  if (cover && !reducedMotion) {
    // Offset the freshly computed camera, never accumulate movement across frames.
    const nod = cover.dip;
    camera.rotateX(-0.012 * nod);
    camera.rotateZ(0.0025 * nod);
    camera.translateY(-0.022 * nod);
    camera.translateZ(-0.027 * nod);
  }
  animateHands(i, t, diskPose, cover, idlePose);
  if (!r) floppyRig.visible = glasses.frame.visible = false;
  ejectButton.material.emissive.setHex(
    floppy.canEject() ? (hoverKind === "eject" ? 0xff3808 : 0x651400) : 0,
  );
  let h = 1 - saturate(coffeePhase / 0.6);
  let f = pointer.seen || (pressHit && pressHit.object.userData.kind === "screen");
  mouseRig.userData.t = mouseRig.userData.t || vec3();
  mouseRig.userData.o = mouseRig.userData.o || vec3();
  if (f && pointer.x >= 0 && pointer.y >= 0)
    mouseRig.userData.t.set(
      saturate(pointer.x / 400) * -0.7 + 0.35,
      0,
      (0.5 - saturate(pointer.y / 300)) * 0.5,
    );
  if (!f && pointerInside)
    mouseRig.userData.t.set((0.5 - pointerX) * 0.8, 0, (0.5 - pointerY) * 0.55);
  // Offset the physical mouse, cable and hand together, leaving the CRT cursor alone.
  const mouseTarget = mouseRig.userData.t;
  const target = Math.abs(idlePose.shift) > .0001 ? mouseTarget.clone() : mouseTarget;
  if (target !== mouseTarget) {
    target.x += idlePose.shift * 0.095;
    target.z -= idlePose.shift * 0.045;
  }
  mouseRig.userData.o.lerp(target, -Math.expm1(-16 * t));
  let u = mouseRig.userData.o;
  mouseRig.position.copy(MOUSE_REST).addScaledVector(u, h);
  {
    let g = mouseCable.userData.at;
    let v = mouseRig.position.x;
    let m = mouseRig.position.z;
    if (Math.abs(g[0] - v) + Math.abs(g[1] - m) > 0.01) {
      mouseCable.geometry.dispose();
      mouseCable.geometry = cableGeometry(v, m);
      mouseCable.userData.at = [v, m];
    }
  }
  if (hands.R) {
    const mouseWeight = h * (1 - (hands.R.transfer ?? 0));
    hands.R.mesh.position.set(u.x * mouseWeight, 0, u.z * mouseWeight);
  }
  if ((r || (floppyRig.visible = false), note.userData.wig)) {
    let g = (i - note.userData.wig) / 1e3;
    note.rotation.z = 0.08 + Math.sin(g * 18) * 0.15 * Math.max(0, 1 - g * 1.4);
  }
  mug.updateMatrixWorld();
  let d = vec3(0, 1, 0).applyMatrix4(mug.matrixWorld);
  updateSteam(d, i, s * Math.sqrt(coffee.level) * (1 - smoothstep(3, 5, coffeePhase)));
  byId("hint").style.opacity = 1 - smoothstep(0.02, 0.07, view);
  updateCaption(
    t,
    s,
    Math.max(smoothstep(0.8, 0.98, view), easeInOutCubic(hoverZoom), easeInOutCubic(inspectView)),
  );
  render();
  diskAudio?.update();
  coffeeAudio?.update();
  updateMachineAudio?.(state.mode === "boot" || state.mode === "desk");
  requestAnimationFrame(frame);
}
lineListeners.push((i) => {
  byId("live").textContent = i;
});
var captionLine = null;
var captionShown = -1;
var captionOpacity = 0;
function updateCaption(i, t, e) {
  const caption = byId("sub");
  caption.classList.toggle("closeup", e > 0.4);
  let n = getCurrentLine();
  let s = byId("subtx");
  if (n !== captionLine) {
    if (((captionLine = n), (captionShown = -1), (s.style.minWidth = s.style.minHeight = ""), n)) {
      s.dir = n.lang === "ar" ? "rtl" : "ltr";
      s.lang = n.lang;
      s.textContent = n.text;
      let r = s.getBoundingClientRect();
      s.style.minWidth = Math.ceil(r.width) + "px";
      s.style.minHeight = Math.ceil(r.height) + "px";
    }
    s.textContent = "";
  }
  if (n && n.shown !== captionShown) {
    captionShown = n.shown;
    s.textContent = n.text.slice(0, n.shown);
  }
  captionOpacity += (t - captionOpacity) * Math.min(1, i * 12);
  byId("sub").style.opacity = captionOpacity.toFixed(3);
}
function updateControls() {
  let i = state.L;
  byId("snd").textContent = strings[i].sound;
  byId("snd").setAttribute("aria-pressed", String(state.musicOn));
  byId("hinttx").textContent =
    i === "ar" ? "\u0645\u0631\u0651\u0631 \u0644\u0644\u0623\u0633\u0641\u0644" : "scroll down";
  byId("hintsub").textContent =
    i === "ar"
      ? "\u0627\u0646\u0642\u0631 \u0641\u064A \u0623\u064A \u0645\u0643\u0627\u0646 \u0644\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0635\u0648\u062A"
      : "click anywhere for sound";
}
languageListeners.push(updateControls);
registerDeskLanguage(() => {
  ensureAudio();
  toggleLanguage();
});
byId("snd").addEventListener("click", (i) => {
  i.stopPropagation();
  toggleMusic();
});
let pendingApp = null;
function finishStartup() {
  if (pendingApp) {
    openFromDesk(pendingApp);
    pendingApp = null;
  }
}
document.querySelectorAll("#srnav button").forEach((button) => {
  button.addEventListener("click", () => {
    button.blur();
    if (!deskActive() && !glide) goStage(1);
    ensureAudio();
    if (state.mode === "desk") openFromDesk(button.dataset.a);
    else {
      pendingApp = button.dataset.a;
      setPower(true);
    }
  });
});
resize();
readScroll();
updateControls();
Promise.all([
  document.fonts
    ? Promise.all([
        document.fonts.load("700 150px 'Readex Pro Variable'"),
        document.fonts.load("600 12px 'Readex Pro Variable'", "\u0639\u0645\u0631"),
      ])
    : 0,
])
  .then((i) => (textureRefreshers.forEach((t) => t()), i))
  .catch(() => {})
  .then(() => {
    buildWordmark();
    requestAnimationFrame((time) => {
      try {
        try {
          warmScene();
        } catch (error) {
          console.warn("Scene preloading failed", error);
        }
        frame(time);
        glCanvas.dispatchEvent(new Event("deskready"));
      } catch (error) {
        glCanvas.dispatchEvent(
          new CustomEvent("deskerror", {
            detail: error,
          }),
        );
      }
    });
  })
  .catch((error) =>
    glCanvas.dispatchEvent(
      new CustomEvent("deskerror", {
        detail: error,
      }),
    ),
  );
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
