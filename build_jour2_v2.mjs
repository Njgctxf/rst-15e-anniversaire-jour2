import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const WORK = "D:\\retraite spirituel\\_jour2_v2";
const CLIPS = path.join(WORK, "clips");
const CARDS = path.join(WORK, "cards");
const SRC_MOV = "D:\\retraite spirituel\\2e jours\\copy_909C3AE7-CFD1-4D1E-A33F-F9BD72EA5F43.MOV";
const POSTER = "D:\\retraite spirituel\\_hf_jour2\\assets\\affiche_rst.jpg";
const LOGO = "D:\\retraite spirituel\\_hf_jour2\\assets\\rst_logo.png";
const HYMN = "D:\\retraite spirituel\\_hf_jour2\\assets\\hymne_rst.mp3";
const OUT_FILE = "D:\\retraite spirituel\\RST_15e_Anniversaire_Jour2_ICN_v2.mp4";

fs.mkdirSync(CLIPS, { recursive: true });
fs.mkdirSync(CARDS, { recursive: true });

const W = 1920;
const H = 1080;
const FPS = 30;
const T = 0.65; // Real xfade transition duration!

function ff(args) {
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], {
    stdio: "inherit",
  });
}

// 1. Render Intro & Outro poster clips with animated gentle zoom + royal navy backdrop
function makePosterClip(out, dur, mode, line1, line2, sub1, sub2, badgeText) {
  const frames = Math.round(dur * FPS);
  const zExpr = mode === "intro" ? `1.0+0.07*on/${frames}` : `1.07-0.07*on/${frames}`;
  const fg = `[0:v]scale=1640:924,pad=1664:948:12:12:color=#F7C948,zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=832x474:fps=${FPS}[fg]`;
  const bg = `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=32,eq=brightness=-0.28:contrast=1.2:saturation=1.25,drawbox=x=0:y=0:w=${W}:h=${H}:color=#040B24@0.62:t=fill,loop=${frames - 1}:1:0,setpts=N/(${FPS}*TB)[bg]`;
  const font = "C\\:/Windows/Fonts/segoeuib.ttf";
  const txt =
    `drawtext=fontfile='${font}':text='${badgeText}':x=990:y=310:fontsize=28:fontcolor=#040B24:box=1:boxcolor=#F7C948:boxborderw=14,` +
    `drawtext=fontfile='${font}':text='${line1}':x=990:y=400:fontsize=56:fontcolor=white:shadowcolor=black@0.7:shadowx=3:shadowy=3,` +
    `drawtext=fontfile='${font}':text='${line2}':x=990:y=470:fontsize=56:fontcolor=#F7C948:shadowcolor=black@0.7:shadowx=3:shadowy=3,` +
    `drawtext=fontfile='${font}':text='${sub1}':x=990:y=565:fontsize=30:fontcolor=#DCE7FF,` +
    `drawtext=fontfile='${font}':text='${sub2}':x=990:y=610:fontsize=30:fontcolor=#DCE7FF,` +
    `drawtext=fontfile='${font}':text='ICN BINGERVILLE  •  AMBASSADE DU SALUT':x=990:y=695:fontsize=26:fontcolor=#F7C948`;
  ff([
    "-i", POSTER,
    "-filter_complex", `${bg};${fg};[bg][fg]overlay=95:303:shortest=1,${txt},fps=${FPS},format=yuv420p,setsar=1[v]`,
    "-map", "[v]", "-t", dur.toFixed(3),
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-video_track_timescale", "30000",
    "-an", out,
  ]);
}

// 2. Render full-screen Chapter Title Card with glowing gold line & bold typography
function makeChapterCard(out, dur, num, kicker, title, sub) {
  const font = "C\\:/Windows/Fonts/segoeuib.ttf";
  const safe = (s) => s.replaceAll("'", "’").replaceAll(":", "\\:");
  const vf =
    `drawbox=x=0:y=0:w=${W}:h=${H}:color=#050E2E:t=fill,` +
    `drawbox=x=0:y=0:w=${W}:h=12:color=#F7C948:t=fill,` +
    `drawbox=x=0:y=${H - 12}:w=${W}:h=12:color=#F7C948:t=fill,` +
    `drawtext=fontfile='${font}':text='${safe(num)}':x=(w-text_w)/2:y=200:fontsize=210:fontcolor=#F7C948@0.20,` +
    `drawtext=fontfile='${font}':text='${safe(kicker)}':x=(w-text_w)/2:y=360:fontsize=32:fontcolor=#38BDF8,` +
    `drawtext=fontfile='${font}':text='${safe(title)}':x=(w-text_w)/2:y=430:fontsize=82:fontcolor=white:shadowcolor=black@0.6:shadowx=4:shadowy=4,` +
    `drawbox=x=760:y=560:w=400:h=8:color=#F7C948:t=fill,` +
    `drawtext=fontfile='${font}':text='${safe(sub)}':x=(w-text_w)/2:y=610:fontsize=36:fontcolor=#E0EAFF,` +
    `fps=${FPS},format=yuv420p,setsar=1`;
  ff([
    "-f", "lavfi", "-i", `color=c=#050E2E:s=${W}x${H}:d=${dur.toFixed(3)}:r=${FPS}`,
    "-vf", vf,
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-video_track_timescale", "30000",
    "-an", out,
  ]);
}

// 3. Extract & speed up a source video segment (NO yellow text, NO black sidebars — subtle navy frame + gold border!)
function makeVideoSeg(out, srcStart, srcDur, speed, keepAudio, liveLabel = "") {
  const outDur = srcDur / speed;
  const setpts = speed === 1.0 ? "setpts=PTS-STARTPTS" : `setpts=(PTS-STARTPTS)/${speed.toFixed(4)}`;
  const font = "C\\:/Windows/Fonts/segoeuib.ttf";

  // Put crisp royal-navy backdrop behind video + RST logo + subtle gold bars
  let vchain =
    `[0:v]${setpts},scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=#040B24,` +
    `eq=contrast=1.06:saturation=1.14,` +
    `drawbox=x=28:y=110:w=5:h=860:color=#F7C948@0.55:t=fill,` +
    `drawbox=x=1887:y=110:w=5:h=860:color=#F7C948@0.55:t=fill`;

  if (liveLabel) {
    vchain += `,drawtext=fontfile='${font}':text='SON DIRECT  •  ${liveLabel}':x=w-text_w-64:y=124:fontsize=24:fontcolor=#E6F7FF:box=1:boxcolor=#040B24@0.88:boxborderw=12`;
  }
  vchain += `,fps=${FPS},format=yuv420p,setsar=1[v]`;

  // Overlay RST logo in top-left & event badge top-right
  const topBadge = `drawtext=fontfile='${font}':text='JOUR 2  •  15E ANNIVERSAIRE  •  18 DEC 2026':x=w-text_w-48:y=38:fontsize=24:fontcolor=#F7C948:box=1:boxcolor=#040B24@0.9:boxborderw=12`;

  const args = [
    "-ss", srcStart.toFixed(3),
    "-i", SRC_MOV,
    "-i", LOGO,
    "-t", srcDur.toFixed(3),
    "-filter_complex",
    `${vchain};[1:v]scale=190:-1,pad=198:ih+8:4:4:color=#F7C948[lg];[v][lg]overlay=40:26,${topBadge}[vout]`,
    "-map", "[vout]",
    "-t", outDur.toFixed(3),
    "-c:v", "libx264", "-preset", "fast", "-crf", "19",
    "-video_track_timescale", "30000",
  ];
  if (keepAudio) {
    args.push("-map", "0:a", "-af", `volume=1.35,afade=t=in:st=0:d=0.25,afade=t=out:st=${Math.max(0, outDur - 0.3).toFixed(3)}:d=0.3`, "-c:a", "aac", "-b:a", "192k", "-ar", "44100");
  } else {
    args.push("-an");
  }
  args.push(out);
  ff(args);
}

// Timeline definition — ALL yellow-text segments trimmed out, b-roll accelerated 1.75x-2.0x, 5 live-audio clips at natural 1.0x!
const plan = [
  { id: "00_intro",    kind: "intro",   dur: 6.0, trans: null },

  { id: "01_ch1",      kind: "card",    dur: 2.2, trans: "circleopen", num: "01", kicker: "PREMIÈRE ÉTAPE", title: "PRIÈRE D’INTRODUCTION", sub: "2e programme du 2e jour de la RST" },
  { id: "02_priere_i", kind: "video",   srcStart: 3.9, srcDur: 1.0, speed: 0.4, live: false, trans: "dissolve" }, // clean 2.5s hold with zero yellow text!

  { id: "03_ch2",      kind: "card",    dur: 2.2, trans: "smoothleft", num: "02", kicker: "DEUXIÈME ÉTAPE", title: "LOUANGE & ADORATION", sub: "Célébration et action de grâce" },
  { id: "04_lou_fast", kind: "video",   srcStart: 8.2, srcDur: 10.0, speed: 1.75, live: false, trans: "wipeleft" },
  { id: "05_lou_live", kind: "video",   srcStart: 18.2, srcDur: 12.0, speed: 1.0, live: true, label: "LOUANGE", trans: "dissolve" },
  { id: "06_lou_f2",   kind: "video",   srcStart: 30.2, srcDur: 24.3, speed: 1.85, live: false, trans: "slideright" },

  { id: "07_ch3",      kind: "card",    dur: 2.2, trans: "radial", num: "03", kicker: "TROISIÈME ÉTAPE", title: "INTRODUCTION", sub: "Préparation des cœurs à la Parole" },
  { id: "08_int_f1",   kind: "video",   srcStart: 57.5, srcDur: 11.0, speed: 1.75, live: false, trans: "smoothup" },
  { id: "09_int_live", kind: "video",   srcStart: 68.5, srcDur: 14.0, speed: 1.0, live: true, label: "INTRODUCTION", trans: "dissolve" },
  { id: "10_int_f2",   kind: "video",   srcStart: 82.5, srcDur: 20.5, speed: 1.85, live: false, trans: "smoothleft" },

  { id: "11_ch4",      kind: "card",    dur: 2.2, trans: "circleopen", num: "04", kicker: "QUATRIÈME ÉTAPE", title: "ENSEIGNEMENT", sub: "Rév. Augustin Kouamé" },
  { id: "12_ens_f1",   kind: "video",   srcStart: 107.2, srcDur: 8.5, speed: 1.75, live: false, trans: "wipeup" },
  { id: "13_ens_live", kind: "video",   srcStart: 115.7, srcDur: 18.0, speed: 1.0, live: true, label: "ENSEIGNEMENT", trans: "dissolve" },
  { id: "14_ens_f2",   kind: "video",   srcStart: 133.7, srcDur: 29.8, speed: 1.85, live: false, trans: "slideright" },

  { id: "15_ch5",      kind: "card",    dur: 2.2, trans: "radial", num: "05", kicker: "CINQUIÈME ÉTAPE", title: "PRIÈRE", sub: "Intercession, ministère et délivrance" },
  { id: "16_pri_f1",   kind: "video",   srcStart: 167.2, srcDur: 21.0, speed: 1.85, live: false, trans: "smoothleft" },
  { id: "17_pri_live", kind: "video",   srcStart: 188.2, srcDur: 18.0, speed: 1.0, live: true, label: "PRIÈRE", trans: "dissolve" },
  { id: "18_pri_f2",   kind: "video",   srcStart: 206.2, srcDur: 94.8, speed: 2.1, live: false, trans: "wipeleft" },

  { id: "19_ch6",      kind: "card",    dur: 2.2, trans: "circleopen", num: "06", kicker: "SIXIÈME ÉTAPE", title: "LOUANGE DE FIN", sub: "Joie, victoire et action de grâce" },
  { id: "20_fin_live", kind: "video",   srcStart: 306.2, srcDur: 12.0, speed: 1.0, live: true, label: "LOUANGE DE FIN", trans: "dissolve" },
  { id: "21_fin_fast", kind: "video",   srcStart: 318.2, srcDur: 11.8, speed: 1.65, live: false, trans: "smoothright" },

  { id: "22_outro",    kind: "outro",   dur: 7.5, trans: "fadeblack" },
];

console.log("[1/3] Rendering 23 clean accelerated clips & chapter cards (ZERO yellow text)...");
const clipInfos = [];
for (const s of plan) {
  const out = path.join(CLIPS, `${s.id}.mp4`);
  const dur = s.kind === "video" ? s.srcDur / s.speed : s.dur;
  clipInfos.push({ ...s, out, dur });
  if (fs.existsSync(out) && fs.statSync(out).size > 20000) {
    console.log(`  Reusing ${s.id} (${dur.toFixed(2)}s)`);
    continue;
  }
  console.log(`  Building ${s.id} (${dur.toFixed(2)}s)...`);
  if (s.kind === "intro") {
    makePosterClip(out, dur, "intro", "RETRAITE SPIRITUELLE", "TRANSFORMATION", "Édition Spéciale  •  15e Anniversaire", "« On vient KO, on repart OK ! »", "2E JOUR  •  18 DÉCEMBRE 2026");
  } else if (s.kind === "outro") {
    makePosterClip(out, dur, "outro", "ON VIENT KO,", "ON REPART OK !", "15e Anniversaire RST  •  De 19h à 22h", "Infoline \\: 07 47 61 09 10", "RENDEZ-VOUS JOUR 3  •  19 DÉC");
  } else if (s.kind === "card") {
    makeChapterCard(out, dur, s.num, s.kicker, s.title, s.sub);
  } else {
    makeVideoSeg(out, s.srcStart, s.srcDur, s.speed, s.live, s.label || "");
  }
}

// 2. Chain all 23 clips with REAL xfade transitions + compute exact timeline offsets for audio ducking!
console.log("[2/3] Compositing real xfade transitions & mastering audio (hymn 1.0x ducked 5x)...");
const inputs = [];
for (const c of clipInfos) {
  inputs.push("-i", c.out);
}
const hymnIdx = clipInfos.length;
inputs.push("-i", HYMN);

const vFilters = [];
let curLabel = "[0:v]";
let curDur = clipInfos[0].dur;
const offsets = [{ id: clipInfos[0].id, start: 0, dur: clipInfos[0].dur, live: false }];

for (let i = 1; i < clipInfos.length; i++) {
  const c = clipInfos[i];
  const off = curDur - T;
  const nextLabel = i === clipInfos.length - 1 ? "[vout]" : `[vx${i}]`;
  vFilters.push(`${curLabel}[${i}:v]xfade=transition=${c.trans}:duration=${T}:offset=${off.toFixed(3)}${nextLabel}`);
  offsets.push({ id: c.id, start: off, dur: c.dur, live: !!c.live, idx: i });
  curLabel = nextLabel;
  curDur = off + c.dur;
}

// Build hymn volume envelope that stays 0.88 normally and smoothly ducks to 0.14 during each of the 5 live clips!
const liveWindows = offsets.filter((o) => o.live);
let volExpr = "0.88";
for (const w of liveWindows) {
  const s = (w.start + 0.15).toFixed(2);
  const e = (w.start + w.dur - 0.15).toFixed(2);
  volExpr = `if(between(t,${s},${e}),0.13,${volExpr})`;
}

const aFilters = [
  `[${hymnIdx}:a]atrim=0:${curDur.toFixed(3)},asetpts=PTS-STARTPTS,volume='${volExpr}':eval=frame,afade=t=in:st=0:d=0.5,afade=t=out:st=${(curDur - 2.8).toFixed(3)}:d=2.8[hymn]`,
];
const mixLabels = ["[hymn]"];
for (const w of liveWindows) {
  const delayMs = Math.round(w.start * 1000);
  const lbl = `live${w.idx}`;
  aFilters.push(`[${w.idx}:a]adelay=${delayMs}|${delayMs},asetpts=PTS-STARTPTS[live_raw${w.idx}]`);
  aFilters.push(`[live_raw${w.idx}]apad=whole_dur=${curDur.toFixed(3)}[${lbl}]`);
  mixLabels.push(`[${lbl}]`);
}
aFilters.push(`${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);

const filterAll = [...vFilters, ...aFilters].join(";");
console.log(`Final timeline duration: ${curDur.toFixed(2)}s (${(curDur / 60).toFixed(2)} min)`);
console.log("Live audio duck windows:", liveWindows.map((w) => `${w.id}: ${w.start.toFixed(1)}-${(w.start + w.dur).toFixed(1)}s`).join(", "));

ff([
  ...inputs,
  "-filter_complex", filterAll,
  "-map", "[vout]",
  "-map", "[aout]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "19",
  "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
  "-movflags", "+faststart",
  OUT_FILE,
]);

console.log(`[3/3] DONE! Saved to: ${OUT_FILE}`);
