// Only list items you want every visitor to see. Put shared files next to this
// module and add their filenames to the list, e.g. "sketch.png", "song.mp3".
export const sharedFiles = [
  // Order: text, images, audio, video.
  { name:"SECRET.TXT",
    en:"Just a little secret: wear the glasses by the lamp to make the text easier to read.",
    ar:"سر صغير بس: البس النظارة اللي جنب الأباجورة عشان يصير الخط أوضح." },
  { name:"baby me 2005.jpeg", preview:"2005.jpg", cropY:0.12 },
  { name:"im a hacker now.png", preview:"h4x0.jpg", cropY:0.15 },
  { name:"it looks yummy.jpeg", preview:"yummy.jpg" },
  { name:"stolen html template.jpg", preview:"template.jpg" },
  { name:"trying game dev lol.heic", preview:"gamedev.jpg", full:"gamedev-full.jpg" },
  { name:"SUNSET.PIC", wallpaper:0 },
  { name:"MOON.PIC", wallpaper:1 },
  { name:"Gaming with Friends in Saudi Arabia.mp3",
    en:"FRIENDS.MP3", ar:"FRIENDS.MP3",
    subtitle:{en:"Gaming with Friends",ar:"أيام اللعب مع الأصحاب"},
    // RMS levels sampled across the recording for the CRT waveform.
    waveform:[15,13,16,11,9,14,16,14,10,14,13,7,18,13,17,10,17,14,10,15,17,17,
      18,13,11,16,17,7,16,18,16,13,17,15,7,16,12,12,18,13,14,13,13,13,17,15,
      12,9,16,14,17,18,15,13,9,12,16,13,15,11,12,19,14,14,11,15,7,13,14,15,
      14,5,14,10,18,15,13,9,15,11,14,9,18,14,15,11,10,11] },
  { name:"parallel.mp4", title:"parallel.exe", film:true },
];

export const contents=sharedFiles.map(item=>{
  const file=typeof item==="string"?{name:item}:item;
  if(file.preview)return {...file,
    full:file.full?new URL("./previews/"+file.full,import.meta.url).href:undefined,
    preview:new URL("./previews/"+file.preview,import.meta.url).href,
    url:new URL(encodeURIComponent(file.name),import.meta.url).href};
  if(typeof item!=="string"&&!file.waveform&&!file.film)return file;
  // film: bump when the video is re-encoded so caches fetch the new one.
  return {...file,url:new URL(encodeURIComponent(file.name)+(file.film?"?v=1080":""),import.meta.url).href};
});
