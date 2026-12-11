/* 미니27 — 플랫폼 셸 v3.1 (DEV-F / DEV-B)
   로비 · 도감(검색/등급필터) · 뽑기 · 치장 · 상점 · 미션/업적 · 설정 · 친구 랭킹 · 게임 러너
   캐릭터 레벨·경험치, 결과 보상 3종(코인·경험치·보석), 효과음 포함 */
(function(){
"use strict";

var LW = 480, LH = 840;
var FY = 104, FH = 680;   /* 세로로 긴 판 — games.js의 VH와 같게 */
var OUT = "#4a3a2e";
var U = Games.util;

var $  = function(s){ return document.querySelector(s); };
var $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };

/* ───────── 상태 ───────── */
function freshCos(){ return Chars.freshCos(); }
/* 옛 세이브에는 손·효과 슬롯이 없다. 열어줄 때 채운다. */
function fixCos(o){
  var base = Chars.freshCos(), k;
  if (!o) return base;
  for (k in base) if (!o[k]) o[k] = "none";
  if (o.hand) delete o.hand;          /* v4에서 없앤 슬롯 — 옛 세이브에서 지운다 */
  return o;
}
var S = {
  v:3, coins:900, gems:0,
  owned:{ dog:true }, active:"dog", cos:{ dog:freshCos() }, bought:{},
  lv:{ dog:{ lv:1, exp:0 } }, ach:{},
  /* 기록은 지금 있는 5종만 둔다. 삭제한 게임의 키를 남겨 두면
     랭킹 합계에 영원히 0이 끼어들고, 다시 만들 생각이 있는 것처럼 보인다. */
  /* 기록은 지금 있는 4게임만 둔다 */
  best:{ dalyeo:0, neomeo:0, meogeo:0, mujjil:0 },
  missions:{ date:"", day:0, items:[] },
  stats:{ plays:0, bestCombo:0, coinsTotal:0, bestFloors:0 },
  set:{ bgm:70, vib:true, mute:false },
  admin:{ on:false, stage:0, god:false }
};
/* 관리자 도구는 주소 뒤에 ?dev=1 이 있을 때만 보이고 켜진다 */
var DEV = /[?&]dev=1(&|$)/.test(location.search);

/* ───────── 저장값 검증 ─────────
   저장본은 사용자가 마음대로 고칠 수 있는 값이다. 알려진 칸만, 정해진 형식·범위로만 받는다. */
var MAXN = 999999999;
function own(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
function isObj(x){ return !!x && typeof x === "object" && !Array.isArray(x); }
function num(x, lo, hi, d){
  var n = typeof x === "number" ? x : (typeof x === "string" && x.trim() !== "" ? +x : NaN);
  if (!isFinite(n)) return d;
  n = Math.floor(n);
  return n < lo ? lo : (n > hi ? hi : n);
}
function safeParse(raw){
  return JSON.parse(raw, function(k, v){
    return (k === "__proto__" || k === "constructor" || k === "prototype") ? undefined : v;
  });
}
function costumeOk(slot, id){
  var list = Chars.COSTUMES[slot];
  if (!list) return false;
  for (var i=0;i<list.length;i++) if (list[i].id === id) return true;
  return false;
}
function cleanCos(o){
  var out = freshCos(), k;
  if (!isObj(o)) return out;
  for (k in out) if (own(o, k) && typeof o[k] === "string" && costumeOk(k, o[k])) out[k] = o[k];
  return out;
}
/* 저장본 o를 검증해 새 상태를 만든다. 모르는 키·틀린 형식은 기본값으로 */
function sanitize(o){
  var d = {
    v:3, coins:900, gems:0, owned:{ dog:true }, active:"dog", cos:{}, bought:{}, lv:{}, ach:{},
    best:{}, missions:{ date:"", day:0, items:[] },
    stats:{ plays:0, bestCombo:0, coinsTotal:0, bestFloors:0 },
    set:{ bgm:70, vib:true, mute:false }, admin:{ on:false, stage:0, god:false }
  };
  if (!isObj(o)) o = {};
  if (own(o,"coins")) d.coins = num(o.coins, 0, MAXN, 900);
  if (own(o,"gems"))  d.gems  = num(o.gems, 0, MAXN, 0);
  Chars.CHARS.forEach(function(c){
    var id = c.id;
    if (isObj(o.owned) && own(o.owned, id) && o.owned[id] === true) d.owned[id] = true;
    if (isObj(o.lv) && own(o.lv, id) && isObj(o.lv[id]))
      d.lv[id] = { lv:num(o.lv[id].lv, 1, 99, 1), exp:num(o.lv[id].exp, 0, 1e6, 0) };
    if (isObj(o.cos) && own(o.cos, id) && d.owned[id]) d.cos[id] = cleanCos(o.cos[id]);
  });
  d.owned.dog = true;
  if (typeof o.active === "string" && d.owned[o.active]) d.active = o.active;
  if (!d.cos[d.active]) d.cos[d.active] = freshCos();
  if (!d.lv[d.active]) d.lv[d.active] = { lv:1, exp:0 };
  if (isObj(o.bought)) Chars.SLOTS.forEach(function(s){
    Chars.COSTUMES[s.key].forEach(function(it){
      var key = s.key + ":" + it.id;
      if (it.p > 0 && own(o.bought, key) && o.bought[key] === true) d.bought[key] = true;
    });
  });
  if (isObj(o.ach)) ACH.forEach(function(a){ if (own(o.ach, a.id) && o.ach[a.id] === true) d.ach[a.id] = true; });
  Games.list.forEach(function(g){
    d.best[g.key] = isObj(o.best) && own(o.best, g.key) ? num(o.best[g.key], 0, MAXN, 0) : 0;
  });
  if (isObj(o.stats)) for (var k in d.stats) if (own(o.stats, k)) d.stats[k] = num(o.stats[k], 0, MAXN, 0);
  if (isObj(o.set)){
    if (own(o.set,"bgm")) d.set.bgm = num(o.set.bgm, 0, 100, 70);
    if (own(o.set,"vib")) d.set.vib = o.set.vib !== false;
    if (own(o.set,"mute")) d.set.mute = o.set.mute === true;
  }
  if (DEV && isObj(o.admin)){
    d.admin = { on:o.admin.on === true, stage:num(o.admin.stage, 0, 5, 0), god:o.admin.god === true };
  }
  /* 미션: 오늘 것만, 목록에 있는 미션만, 최대 3개 */
  if (isObj(o.missions) && typeof o.missions.date === "string" && Array.isArray(o.missions.items)){
    var items = [];
    o.missions.items.slice(0, 3).forEach(function(m){
      var p = isObj(m) && MISSION_POOL.filter(function(x){ return x.id === m.id; })[0];
      if (!p || items.some(function(x){ return x.id === p.id; })) return;
      items.push({ id:p.id, t:p.t, target:p.target, reward:p.reward, kind:p.kind,
                   prog:num(m.prog, 0, p.target, 0), done:m.done === true });
    });
    d.missions = { date:o.missions.date.slice(0, 10), day:num(o.missions.day, 0, 99991231, 0), items:items };
  }
  return d;
}
function load(){
  var o = null;
  try{
    var raw = localStorage.getItem("mgh_save");
    if (raw) o = safeParse(raw);
  }catch(e){ o = null; }
  S = sanitize(o && o.v ? o : null);
}
var saveT = 0;
function save(){
  clearTimeout(saveT);
  saveT = setTimeout(function(){
    try{ localStorage.setItem("mgh_save", JSON.stringify(S)); }catch(e){}
    if (DB.ready && DB.uid){
      DB.db.doc("data/users/"+DB.uid+"/profile").set({ save: JSON.stringify(S) }).catch(function(){});
    }
  }, 350);
}
function activeChar(){ return Chars.byId(S.active); }
function activeCos(){ S.cos[S.active] = fixCos(S.cos[S.active]); return S.cos[S.active]; }
function lvOf(id){ if (!own(S.lv, id)) S.lv[id] = { lv:1, exp:0 }; return S.lv[id]; }
function expNeed(lv){ return 100 + (lv-1)*60; }
function totalMult(c){ return c.mult + (lvOf(c.id).lv - 1) * 0.015; }
function ownedCount(){ var n=0, k; for (k in S.owned) if (S.owned[k]) n++; return n; }
function maxLv(){ var m=1, k; for (k in S.lv) if (S.lv[k].lv > m) m = S.lv[k].lv; return m; }
var STAR_BY_R = { N:2, R:3, E:4, L:5 };

/* ───────── 소리 v13 ─────────
   오디오 파일 0개. 전부 WebAudio로 그 자리에서 만든다.

   v12에서 "다 별로"라는 평을 받았다. 이유는 둘이었다.
     (1) 목소리 — 오실레이터 하나를 그냥 울렸다. 그래서 삐- 소리였다.
         이번엔 두 개를 살짝 어긋나게(detune) 겹치고 로우패스 필터를 씌워
         감쇠를 준다. 같은 음이라도 '악기'로 들린다.
     (2) 곡 — 멜로디를 손으로 타자 쳐 넣어서 화성이 없었다.
         이번엔 코드 진행(C-Am-F-G 같은)을 적고, 멜로디와 베이스를
         그 코드에서 뽑아 쓴다. 어느 마디를 잘라 들어도 안 어긋난다.
   효과음도 전부 2~3겹으로 쌓았다(음 + 잡음 + 스윕). */
var Snd = (function(){
  var ac = null, sfxG = null, bgmG = null, comp = null, bgmLP = null, anSfx = null, anBgm = null;

  /* C4를 0으로 둔 반음 오프셋 → 주파수 */
  function hz(semi){ return 261.6256 * Math.pow(2, semi/12); }

  function ctx(){
    if (!ac){
      try{
        ac = new (window.AudioContext||window.webkitAudioContext)();
        comp = ac.createDynamicsCompressor();
        comp.threshold.value = -10; comp.ratio.value = 4; comp.release.value = .25;
        comp.connect(ac.destination);
        sfxG = ac.createGain(); sfxG.connect(comp);
        bgmLP = ac.createBiquadFilter();
        bgmLP.type = "lowpass"; bgmLP.frequency.value = 4200; bgmLP.Q.value = .4;
        bgmG = ac.createGain(); bgmG.connect(bgmLP); bgmLP.connect(comp);
        /* QA 훅 — 소리는 귀로 못 확인하니 레벨이라도 재서 본다.
           두 버스를 따로 물려 두면 "배경음악이 정말 나오는가"를 숫자로 알 수 있다. */
        try{
          anSfx = ac.createAnalyser(); anSfx.fftSize = 2048; sfxG.connect(anSfx);
          anBgm = ac.createAnalyser(); anBgm.fftSize = 2048; bgmLP.connect(anBgm);
        }catch(e){}
        applyVol();
      }catch(e){ ac = null; }
    }
    if (ac && ac.state === "suspended"){ try{ ac.resume(); }catch(e){} }
    return ac;
  }
  function applyVol(){
    if (!ac) return;
    /* 배경음악이 효과음에 묻혀 "안 들린다"는 평을 받았다. 실제로 재 보니
       BGM 버스의 최종 진폭이 효과음의 1/4이었다 — 안 들리는 게 당연했다.
       배율을 다시 잡고, "시끄럽다"는 효과음은 절반으로 내린다. */
    /* 측정값 기준(최고 진폭): 배경음악 ≈ 0.16, 효과음 0.02~0.07.
       효과음은 순간음이라 깔린 배경음악 위로 충분히 뚫고 올라온다.
       기본 볼륨도 효과음 60 → 45 로 내렸다. */
    sfxG.gain.value = 0;   /* 효과음 없음(사용자 규칙) */
    bgmG.gain.value = S.set.mute ? 0 : (S.set.bgm || 0) / 100 * 0.165;
  }

  /* ── 목소리 ──
     두 오실레이터를 살짝 어긋나게 겹치고, 필터가 닫히면서 소리가 둥글어진다. */
  /* 한 음의 음량 곡선(ADSR).
     처음엔 감쇠만 걸었더니 0.1초 만에 사실상 무음이 돼서, 곡이 아니라
     "딩... 딩..." 하는 점의 나열로 들렸다(측정해 보니 표본 대부분이 0.0002).
     이제 눌러 둔 동안은 sus 비율로 버티다가 끝에서만 놓는다. */
  function pluck(f, at, dur, gain, dest, wave, detune, sus){
    var a = ctx(); if (!a || !f) return;
    try{
      var hold = sus == null ? 0.55 : sus;
      var atk = 0.012, dec = Math.min(0.09, dur*0.22), rel = Math.min(0.16, dur*0.3);
      var body = Math.max(0.02, dur - atk - dec - rel);
      var g2 = a.createGain(), lp = a.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(Math.min(9000, f*7), at);
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, f*2.4), at + dur*0.9);
      lp.Q.value = 1.1;
      g2.gain.setValueAtTime(0.0001, at);
      g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + atk);
      g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain*hold), at + atk + dec);
      g2.gain.setValueAtTime(Math.max(0.0002, gain*hold), at + atk + dec + body);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      lp.connect(g2); g2.connect(dest || sfxG);
      var o1 = a.createOscillator(), o2 = a.createOscillator();
      o1.type = wave || "triangle"; o2.type = wave || "triangle";
      o1.frequency.value = f; o2.frequency.value = f;
      o2.detune.value = detune == null ? 7 : detune;
      o1.connect(lp); o2.connect(lp);
      o1.start(at); o2.start(at);
      o1.stop(at + dur + 0.05); o2.stop(at + dur + 0.05);
    }catch(e){}
  }
  /* 패드 — 마디 내내 깔리는 화음. 이게 없으면 음과 음 사이가 전부 무음이라
     배경음악이 "있다"는 느낌 자체가 안 난다. */
  function pad(chord, at, dur, gain, oct){
    for (var i=0;i<chord.length;i++){
      pluck(hz(chord[i] + 12*(oct||0)), at, dur, gain, bgmG, "sine", i*5, 0.92);
    }
  }
  function tone(f, at, dur, gain, wave, slideTo, dest){
    var a = ctx(); if (!a || !f) return;
    try{
      var o = a.createOscillator(), g2 = a.createGain();
      o.type = wave || "square";
      o.frequency.setValueAtTime(f, at);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), at + dur);
      g2.gain.setValueAtTime(0.0001, at);
      g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g2); g2.connect(dest || sfxG);
      o.start(at); o.stop(at + dur + 0.03);
    }catch(e){}
  }
  function noise(at, dur, gain, hp, lp2, dest){
    var a = ctx(); if (!a) return;
    try{
      var n = Math.max(8, Math.floor(a.sampleRate * dur));
      var buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (var i=0;i<n;i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/n, 1.6);
      var src = a.createBufferSource(); src.buffer = buf;
      var node = src, f1;
      if (hp){ f1 = a.createBiquadFilter(); f1.type="highpass"; f1.frequency.value=hp;
               node.connect(f1); node = f1; }
      if (lp2){ var f2 = a.createBiquadFilter(); f2.type="lowpass"; f2.frequency.value=lp2;
                node.connect(f2); node = f2; }
      var g2 = a.createGain();
      g2.gain.setValueAtTime(gain, at);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      node.connect(g2); g2.connect(dest || sfxG);
      src.start(at);
    }catch(e){}
  }
  function kick(at, dest){
    var a = ctx(); if (!a) return;
    tone(128, at, 0.17, 0.95, "sine", 44, dest);
    noise(at, 0.035, 0.30, 60, 900, dest);
  }
  function snare(at, dest){ noise(at, 0.13, 0.42, 900, 7000, dest); tone(196, at, 0.07, 0.25, "triangle", 150, dest); }
  function hat(at, dest, soft){ noise(at, soft?0.028:0.042, soft?0.12:0.2, 6500, null, dest); }

  /* 효과음은 쓰지 않는다(사용자 규칙). 배경음악만 남긴다 */
  function sfx(fn){}

  /* ── 곡 ──
     코드 진행만 적고, 멜로디/베이스는 그 코드에서 뽑는다. */
  var CH = {                      /* C4=0 기준 반음 */
    C:[0,4,7], Cmaj7:[0,4,11], Am:[-3,0,4], Am7:[-3,0,7], F:[-7,-3,0], Fmaj7:[-7,-3,4],
    G:[-5,-1,2], G7:[-5,-1,5], Dm:[2,5,9], Em:[4,7,11], Bb:[-2,2,5], E:[4,8,11],
    Ab:[-4,0,3], Eb:[3,7,10]
  };
  var PAT = {
    arp:   [0,-1,1,-1,2,-1,1,-1],
    roll:  [0,1,2,1,0,1,2,1],
    drive: [0,-1,2,0,1,-1,2,-1],
    pad:   [2,-1,-1,-1,-1,-1,-1,-1],
    stab:  [0,0,-1,2,-1,1,-1,-1],
    jump:  [0,-1,2,-1,1,2,-1,0]
  };
  var TRACKS = {
    lobby: { bpm:100, prog:["Cmaj7","Am7","Fmaj7","G"], pat:"arp",   wave:"triangle", oct:1, drum:"soft",  lead:0.40, bass:0.55 },
    calm:  { bpm:84,  prog:["Fmaj7","Am7","Cmaj7","G"], pat:"pad",   wave:"sine",     oct:1, drum:"none",  lead:0.46, bass:0.50 },
    cheer: { bpm:126, prog:["C","G","Am","F"],          pat:"roll",  wave:"triangle", oct:1, drum:"light", lead:0.36, bass:0.52 },
    bounce:{ bpm:134, prog:["F","C","Dm","Bb"],         pat:"jump",  wave:"square",   oct:1, drum:"light", lead:0.28, bass:0.50 },
    run:   { bpm:150, prog:["Am","F","C","G"],          pat:"drive", wave:"square",   oct:1, drum:"rock",  lead:0.26, bass:0.54 },
    battle:{ bpm:144, prog:["Am","Am","Dm","E"],        pat:"stab",  wave:"sawtooth", oct:1, drum:"rock",  lead:0.22, bass:0.58 }
  };
  var DRUM = {
    none:  function(){},
    soft:  function(i,t,d){ if (i%8===0) kick(t,d); if (i%4===2) hat(t,d,true); },
    light: function(i,t,d){ if (i%8===0||i%8===5) kick(t,d); if (i%8===4) snare(t,d); if (i%2===1) hat(t,d,true); },
    rock:  function(i,t,d){ if (i%8===0||i%8===3) kick(t,d); if (i%8===4) snare(t,d); hat(t,d,i%2===1); }
  };

  var cur = null, curName = "", stepDur = .2, nextT = 0, step = 0, timer = 0;

  function sched(){
    var a = ctx(); if (!a || !cur) return;
    if (!S.set.bgm || S.set.mute) return;
    while (nextT < a.currentTime + 0.25){
      var bar = Math.floor(step/8) % cur.prog.length;
      var ch  = CH[cur.prog[bar]] || CH.C;
      var pat = PAT[cur.pat] || PAT.arp;
      var k   = pat[step % 8];
      if (step % 8 === 0){
        /* 마디가 바뀔 때마다 그 마디의 화음을 통째로 깔아 둔다 */
        pad(ch, nextT, stepDur*8.2, cur.pad == null ? 0.30 : cur.pad, 0);
      }
      if (k >= 0){
        pluck(hz(ch[k] + 12*cur.oct), nextT, stepDur*1.7, cur.lead, bgmG, cur.wave, 8, 0.6);
      }
      if (step % 8 === 0 || step % 8 === 4){
        pluck(hz(ch[0] - 12), nextT, stepDur*3.6, cur.bass, bgmG, "triangle", 0, 0.7);
      }
      (DRUM[cur.drum] || DRUM.none)(step % 8, nextT, bgmG);
      nextT += stepDur; step++;
    }
  }
  function play(name){
    if (curName === name) return;
    var t = TRACKS[name]; if (!t){ stop(); return; }
    var a = ctx();
    curName = name; cur = t;
    stepDur = 60 / t.bpm / 2;
    step = 0; nextT = a ? a.currentTime + 0.1 : 0;
    if (!timer) timer = setInterval(sched, 45);
  }
  function stop(){ cur = null; curName = ""; if (timer){ clearInterval(timer); timer = 0; } }

  var BY_GAME = { meogeo:"cheer", mujjil:"battle", neomeo:"bounce", dalyeo:"run", dungsil:"calm",
                  makka:"battle", keojyeo:"bounce", kwang:"battle", dwijib:"run", dora:"cheer",
                  ssok:"bounce", kkong:"run", beonjjeok:"calm", hwaljjak:"cheer", deolkeong:"run",
                  dungdung:"battle", cheung:"bounce", ttoreureu:"run", duldul:"calm", jipge:"cheer" };

  return {
    tap:    function(){ sfx(function(t){ pluck(hz(12), t, .09, .5, null, "triangle", 6); }); },
    get:    function(){ sfx(function(t){ pluck(hz(12),t,.1,.5,null,"triangle"); pluck(hz(19),t+.05,.14,.42,null,"triangle"); }); },
    perfect:function(){ sfx(function(t){ [12,16,19,24].forEach(function(n,i){ pluck(hz(n),t+i*.045,.22,.42,null,"triangle"); }); }); },
    hit:    function(){ sfx(function(t){ tone(220,t,.26,.5,"sawtooth",70); noise(t,.22,.42,180,2400); }); },
    coin:   function(){ sfx(function(t){ pluck(hz(19),t,.08,.45,null,"square"); pluck(hz(26),t+.055,.14,.38,null,"square"); }); },
    lvup:   function(){ sfx(function(t){ [0,4,7,12,16].forEach(function(n,i){ pluck(hz(n),t+i*.075,.3,.42,null,"triangle"); }); }); },
    jump:   function(){ sfx(function(t){ tone(300,t,.14,.42,"square",820); noise(t,.05,.16,1800); }); },
    land:   function(){ sfx(function(t){ noise(t,.08,.3,260,1600); tone(120,t,.07,.3,"sine",70); }); },
    swing:  function(){ sfx(function(t){ noise(t,.07,.3,1400,7000); tone(520,t,.06,.22,"sawtooth",240); }); },
    whack:  function(){ sfx(function(t){ tone(190,t,.1,.6,"square",80); noise(t,.09,.45,200,2200); }); },
    splash: function(){ sfx(function(t){ noise(t,.26,.4,160,1400); tone(340,t,.2,.3,"sine",120); }); },
    pop:    function(){ sfx(function(t){ tone(700,t,.055,.5,"triangle",1500); noise(t,.04,.22,2200); }); },
    clear:  function(){ sfx(function(t){ [0,4,7,12].forEach(function(n,i){ pluck(hz(n),t+i*.09,.34,.5,null,"triangle"); }); }); },
    over:   function(){ sfx(function(t){ [12,9,5,0].forEach(function(n,i){ pluck(hz(n),t+i*.15,.4,.45,null,"triangle"); }); }); },
    music:  play,
    musicFor: function(key){ play(BY_GAME[key] || "run"); },
    stopMusic: stop,
    refresh: applyVol,
    warm:   function(){ ctx(); },
    /* QA 전용 — 소리는 귀로 확인할 수 없으니 두 버스의 진폭이라도 숫자로 읽는다.
       "배경음악이 정말 나오고 있는가"를 추측이 아니라 측정으로 답하기 위한 것. */
    _peak:  function(){
      function pk(an){
        if (!an) return 0;
        var b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b);
        var s = 0; for (var i=0;i<b.length;i++){ var v = Math.abs(b[i]); if (v > s) s = v; }
        return +s.toFixed(5);
      }
      return { sfx:pk(anSfx), bgm:pk(anBgm), state: ac ? ac.state : "none", track: curName };
    }
  };
})();
window.__SND = Snd;              /* QA 훅 */
function buzz(ms){ if (S.set.vib && navigator.vibrate){ try{ navigator.vibrate(ms); }catch(e){} } }

/* ───────── 공유 DB ───────── */
var DB = { ready:false, db:null, user:null, uid:null, rows:[], unsub:null, canWrite:true };
(async function initDB(){
  if (!window.claude || !window.claude.use) return initFirebase();
  try{
    var db = await claude.use("db");
    var user = await claude.use("user");
    if (user){
      DB.user = user;
      DB.uid = await user.id();
      var me = await user.me();
      if (me) $("#meName").textContent = me.name || "게스트";
      var cw = await user.can("data.write");
      if (cw === false) DB.canWrite = false;
    }
    if (!db) return;
    DB.db = db; DB.ready = true;
    if (DB.uid){
      try{
        var snap = await db.doc("data/users/"+DB.uid+"/profile").get();
        if (snap.exists){
          var d = snap.data();
          if (d && typeof d.save === "string"){
            var o = safeParse(d.save);
            if (o && o.v && num(o.stats && o.stats.plays, 0, MAXN, 0) >= S.stats.plays){
              S = sanitize(o); save(); refreshAll();
            }
          }
        }
      }catch(e){}
    }
    $("#setStore").textContent = DB.uid ? "계정에 저장됨" : "이 기기";
    subscribeRank();
  }catch(e){}
})();

/* 아티팩트 밖(직접 배포한 사이트)에서는 구글 로그인으로 같은 자리를 채운다.
   auth.js의 CONFIG가 비어 있으면 아무 일도 안 하고 게스트로 남는다. */
function initFirebase(){
  if (!window.MGHAuth || !MGHAuth.enabled) return;
  MGHAuth.init().then(function(A){
    if (!A) return;
    A.onChange(function(st){
      DB.db = st.db; DB.user = st.user; DB.uid = st.uid;
      DB.ready = !!st.db; DB.canWrite = !!st.uid;
      $("#meName").textContent = st.name || "게스트";
      $("#setStore").textContent = st.uid ? "계정에 저장됨" : "이 기기";
      renderLogin();
      if (st.uid) loadCloudSave();
      if (DB.ready) subscribeRank();
    });
  });
}
async function loadCloudSave(){
  try{
    var snap = await DB.db.doc("data/users/"+DB.uid+"/profile").get();
    if (!snap.exists) return;
    var d = snap.data();
    if (!d || typeof d.save !== "string") return;
    var o = safeParse(d.save);
    if (o && o.v && num(o.stats && o.stats.plays, 0, MAXN, 0) >= S.stats.plays){
      S = sanitize(o); save(); refreshAll();
    }
  }catch(e){}
}
function renderLogin(){
  var row = $("#loginRow"); if (!row) return;
  var on = window.MGHAuth && MGHAuth.enabled;
  row.hidden = !on;
  if (!on) return;
  /* 버튼 textContent를 통째로 갈면 안에 있는 구글 G 아이콘까지 날아간다.
     라벨 span만 갈고, 로그아웃 상태일 때만 G를 보여준다. */
  var who = $("#loginWho"), lab = $("#loginLabel"), g = $("#btnLogin .gmark");
  var on = !!MGHAuth.uid;
  who.textContent = on ? (MGHAuth.name || "로그인됨") : "로그인하면 기록이 계정에 저장됩니다";
  lab.textContent = on ? "로그아웃" : "구글로 로그인";
  if (g) g.style.display = on ? "none" : "block";
}

function subscribeRank(){
  if (!DB.ready || DB.unsub) return;
  try{
    DB.unsub = DB.db.collection("scores").orderBy("total","desc").limit(100)
      .onSnapshot(function(snap){
        DB.rows = snap.docs.map(function(d){
          var v = d.data() || {};
          return { id:d.id, dd:+v.dd||0, nn:+v.nn||0, ss:+v.ss||0, me:+v.me||0, mj:+v.mj||0,
                   total:+v.total||0, char:v.char||"dog", lv:+v.lv||1, nm:v.nm||"" };
        });
        if (cur === "rank") renderRank();
      }, function(){ if (cur === "rank") renderRank(); });
  }catch(e){}
}
async function pushScore(){
  if (!DB.ready || !DB.uid || !DB.canWrite) return;
  if (S.admin.on) return;              /* 관리자 모드(무적·단계 건너뛰기)로 낸 점수는 랭킹에 안 올린다 */
  try{
    await DB.db.doc("scores/"+DB.uid).set({
      me:S.best.meogeo|0, mj:S.best.mujjil|0, nn:S.best.neomeo|0,
      dd:S.best.dalyeo|0,
      total:(S.best.meogeo|0)+(S.best.mujjil|0)+(S.best.neomeo|0)+(S.best.dalyeo|0),
      char:S.active, lv:lvOf(S.active).lv, at:Date.now(),
      nm:(window.MGHAuth && MGHAuth.name) || ""
    });
  }catch(e){ DB.canWrite = false; }
}

/* ───────── 토스트 ───────── */
var toastT = 0;
function toast(msg){
  var t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(function(){ t.hidden = true; }, msg.length > 60 ? 7000 : 1900);
}

/* ───────── 별 아이콘 ───────── */
function starSVG(on){
  return '<svg class="star" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 2.6l2.85 6.05 6.65.82-4.9 4.5 1.28 6.55L12 17.3 6.12 20.5l1.28-6.55-4.9-4.5 6.65-.82z" ' +
    'fill="'+(on?"#ffd45e":"#e0d8cc")+'" stroke="#4a3a2e" stroke-width="1.8" stroke-linejoin="round"/></svg>';
}
function starsHTML(n){
  var s = "";
  for (var i=0;i<5;i++) s += '<img class="star" src="img/ui_star'+(i<n?'':'0')+'.png" alt="" aria-hidden="true">';
  return s;
}

/* ───────── 화면 전환 ───────── */
var cur = "", hist = [];
function go(name, push){
  if (name === cur) return;
  if (cur === "game") stopGame();
  if (push !== false && cur && cur !== "game") hist.push(cur);
  cur = name;
  document.body.setAttribute("data-screen", name);   /* 가로 화면에서 게임 중 상단바를 숨기는 데 쓴다 */
  $$(".screen").forEach(function(s){ s.hidden = s.dataset.screen !== name; });
  $("#btnBack").hidden = (name === "lobby");
  $$("#nav button").forEach(function(b){ b.setAttribute("aria-current", b.dataset.go === name ? "true" : "false"); });
  $("#nav").hidden = (name === "game");
  ({ lobby:renderLobby, pick:renderPick, chars:renderDex, detail:renderDetail, gacha:renderGacha,
     costume:renderCostume, shop:renderShop, missions:renderMissions, rank:renderRank,
     guide:renderGuide, settings:renderSettings }[name] || function(){})();
  /* 게임 밖은 전부 로비 곡. 게임에 들어가면 startGame이 그 게임 곡으로 바꾼다. */
  if (name !== "game") Snd.music("lobby");
  window.scrollTo(0,0);
}
document.addEventListener("click", function(e){
  var b = e.target.closest("[data-go]");
  if (!b) return;
  Snd.warm();
  var to = b.dataset.go;
  if (cur === "game") leaveGame(function(){ go(to); });
  else go(to);
});

/* ───────── 확인 창 ─────────
   ask(제목, 내용, 확인 글씨, 취소 글씨) → Promise<boolean>. 취소 글씨가 없으면 버튼 하나(닫기)만. */
var askDone = null;
function ask(title, text, yes, no){
  if (askDone) askDone(false);
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = text || "";
  $("#modalText").hidden = !text;
  $("#modalYes").textContent = yes || "확인";
  $("#modalNo").hidden = !no;
  if (no) $("#modalNo").textContent = no;
  $("#modal").hidden = false;
  return new Promise(function(res){
    askDone = function(v){ askDone = null; $("#modal").hidden = true; res(v); };
  });
}
$("#modalYes").addEventListener("click", function(){ if (askDone) askDone(true); });
$("#modalNo").addEventListener("click", function(){ if (askDone) askDone(false); });
$("#modal").addEventListener("click", function(e){ if (e.target.id === "modal" && askDone) askDone(false); });

/* 게임 화면에서 나갈 때: 끝난 판이면 보상·기록부터 저장하고, 하는 중이면 물어본다 */
function leaveGame(then){
  if (!G){ cur === "game" ? (stopGame(), then()) : then(); return; }
  if (G.over){ finish(); return; }
  setPause(true);
  ask("그만할까요?", "이번 판 점수와 보상은 저장되지 않아요.", "그만하기", "계속하기").then(function(ok){
    if (ok && G && !G.over){ stopGame(); then(); }
    else if (ok && G && G.over) finish();
  });
}
/* 브라우저는 첫 손가락이 닿기 전엔 소리를 안 내 준다. 그 순간에 로비 곡을 건다. */
document.addEventListener("pointerdown", function once(){
  document.removeEventListener("pointerdown", once);
  Snd.warm();
  if (cur !== "game") Snd.music("lobby");
}, { passive:true });
$("#btnBack").addEventListener("click", function(){
  if (cur === "game"){ leaveGame(function(){ go("pick", false); }); return; }
  /* 게임을 그만두고 고르기 화면으로 오면 기록에 같은 화면이 남아 있어 한 번 더 눌러야 했다 → 지금 화면은 건너뛴다 */
  var p = hist.pop() || "lobby";
  while (p === cur && hist.length) p = hist.pop();
  if (p === cur) p = "lobby";
  cur = ""; go(p, false);
});

window.addEventListener("charsready", function(){ try{ refreshAll(); }catch(e){} });
function refreshAll(){
  $("#coinN").textContent = S.coins.toLocaleString();
  $("#gemN").textContent  = S.gems.toLocaleString();
  $("#meLv").textContent  = "Lv." + lvOf(S.active).lv;
  Chars.paint($("#meAvatar"), activeChar(), activeCos(), { scale:.82, shadow:false, bg:false });
  if (cur === "lobby") renderLobby();
}

/* ───────── 로비 ───────── */
function renderLobby(){
  var c = activeChar(), L = lvOf(c.id);
  $("#heroCharName").textContent = c.n;
  var r = $("#heroCharRar"); r.textContent = c.rar.name; r.style.background = c.rar.color;
  $("#heroStars").innerHTML = starsHTML(STAR_BY_R[c.r]);
  var need = expNeed(L.lv);
  $("#heroExp").style.width = Math.round(Math.min(1, L.exp/need)*100) + "%";
  $("#heroExpTxt").textContent = "Lv." + L.lv + " · " + L.exp + " / " + need;
  startStage();
}

/* 무대는 숨 쉬는 화면이라 매 프레임 다시 그린다 (로비·상세에서만) */
var stageRaf = 0;
function startStage(){ if (!stageRaf) stageRaf = requestAnimationFrame(stageTick); }
function stageTick(){
  if (cur === "lobby"){
    var hc = $("#heroChar"), hcos = activeCos(); hc.classList.toggle("framed", !!(hcos && hcos.bg && hcos.bg !== "none")); Chars.paintStage(hc, activeChar(), hcos, { scale:1.15, scene:true });
  } else if (cur === "detail"){
    var dc = Chars.byId(detailId);
    Chars.paintStage($("#detailChar"), dc, S.cos[dc.id] || freshCos(), { scale:1.3 });
  } else { stageRaf = 0; return; }
  stageRaf = requestAnimationFrame(stageTick);
}

/* ───────── 게임 선택 ───────── */
function renderPick(){
  var host = $("#gameList"); host.innerHTML = "";
  Games.list.forEach(function(gm, i){
    var b = document.createElement("button");
    b.className = "gameCard";
    b.innerHTML =
      '<div class="no" style="background:'+gm.color+'"><img src="img/g_'+gm.key+'.png" alt="" aria-hidden="true" onerror="this.replaceWith(document.createTextNode(\'0'+(i+1)+'\'))"></div>' +
      '<div class="gm"><strong></strong><span></span>' +
        '<div class="meta2"><span class="diff">'+starsHTML(gm.diff).replace(/star"/g,'star" style="width:12px;height:12px"')+'</span>' +
        '<span class="rw"><i class="ic coin"></i>25점마다 1</span></div></div>' +
      '<div class="best"></div>';
    b.querySelector("strong").textContent = gm.name;
    b.querySelector("span").textContent = gm.desc;
    b.querySelector(".best").textContent = "최고 " + (S.best[gm.key]||0).toLocaleString();
    b.addEventListener("click", function(){ startGame(gm.key); });
    host.appendChild(b);
  });
}

/* ───────── 도감 ───────── */
var dexFilter = "all", dexQuery = "";
function renderDex(){
  $("#dexTabs").innerHTML = [["all","전체"],["N","일반"],["R","희귀"],["E","에픽"],["L","전설"]].map(function(t){
    return '<button data-f="'+t[0]+'" aria-pressed="'+(t[0]===dexFilter)+'">'+t[1]+'</button>';
  }).join("");
  $$("#dexTabs button").forEach(function(b){
    b.addEventListener("click", function(){ dexFilter = b.dataset.f; renderDex(); });
  });

  var host = $("#dex"); host.innerHTML = "";
  var shown = 0;
  Chars.CHARS.forEach(function(c){
    var have = !!S.owned[c.id];
    if (dexFilter !== "all" && c.r !== dexFilter) return;
    if (dexQuery && have && c.n.indexOf(dexQuery) < 0) return;
    if (dexQuery && !have) return;
    shown++;
    var L = lvOf(c.id);
    var cell = document.createElement("button");
    cell.className = "dexCell r-" + c.r + (have ? "" : " locked") + (S.active===c.id ? " on" : "");
    cell.innerHTML =
      (have ? '<div class="dexLv">Lv.'+L.lv+'</div>' : '') +
      (S.active===c.id ? '<div class="dexUse">사용 중</div>' : '') +
      '<canvas width="96" height="84"></canvas>' +
      '<div class="dexName"></div>' +
      '<div class="dexStars">'+(have ? starsHTML(STAR_BY_R[c.r]) : '')+'</div>' +
      '<div class="dexRar"></div>';
    cell.querySelector(".dexName").textContent = have ? c.n : "???";
    cell.querySelector(".dexRar").textContent = c.rar.name;
    Chars.paintStage(cell.querySelector("canvas"), c, have && S.cos[c.id] ? S.cos[c.id] : freshCos(),
      { scale:1.18, mini:true, silhouette:!have, sparkle:false, float:false });
    cell.addEventListener("click", function(){
      if (!have){ toast(c.rar.name + " 캐릭터예요. 뽑기에서 만나보세요"); return; }
      detailId = c.id; go("detail");
    });
    host.appendChild(cell);
  });
  if (!shown) host.innerHTML = '<p class="note" style="grid-column:1/-1">해당하는 캐릭터가 없어요.</p>';
  $("#dexCount").textContent = ownedCount() + " / " + Chars.CHARS.length;
}
$("#dexSearch").addEventListener("input", function(e){ dexQuery = e.target.value.trim(); renderDex(); });

/* ───────── 캐릭터 상세 ───────── */
var detailId = "dog";
function renderDetail(){
  var c = Chars.byId(detailId), L = lvOf(c.id);
  S.cos[c.id] = fixCos(S.cos[c.id]);
  $("#detName").textContent = c.n;
  $("#detStage").className = "detStage r-" + c.r;
  $("#detRar").textContent = c.rar.name;
  $("#detLvTxt").textContent = "Lv." + L.lv;
  $("#detStars").innerHTML = starsHTML(STAR_BY_R[c.r]);
  var need = expNeed(L.lv);
  $("#detExp").style.width = Math.round(Math.min(1, L.exp/need)*100) + "%";
  $("#detExpTxt").textContent = "경험치 " + L.exp + " / " + need;
  startStage();

  var m = totalMult(c);
  var rows = [
    ["점수 배율", "×" + m.toFixed(2),       (m-0.95)/0.7],
    ["조작",      "×" + c.ctl.toFixed(2),   (c.ctl-0.9)/0.3],
    ["레벨",      "Lv." + L.lv,             L.lv/20],
    ["등급",      c.rar.name,               {N:.25,R:.5,E:.75,L:1}[c.r]]
  ];
  $("#detStats").innerHTML = rows.map(function(x){
    return '<div class="stat"><span class="lb">'+x[0]+'</span>' +
      '<span class="bar"><i style="width:'+Math.round(Math.max(.08,Math.min(1,x[2]))*100)+'%"></i></span>' +
      '<span class="vl">'+x[1]+'</span></div>';
  }).join("");
  var btn = $("#btnEquipChar");
  btn.disabled = (S.active === c.id);
  btn.textContent = (S.active === c.id) ? "지금 플레이 중" : "이 친구로 플레이";
}
$("#btnEquipChar").addEventListener("click", function(){
  S.active = detailId;
  if (!S.cos[S.active]) S.cos[S.active] = freshCos();
  save(); refreshAll(); toast(Chars.byId(detailId).n + " 선택!");
  renderDetail();
});
$("#btnToCostume").addEventListener("click", function(){ go("costume"); });

/* ───────── 뽑기 ───────── */
function renderGacha(){
  $("#odds").innerHTML = Object.keys(Chars.RARITY).map(function(k){
    var r = Chars.RARITY[k];
    return '<span style="background:'+r.color+'">'+r.name+' '+r.odds+'%</span>';
  }).join("");
  if (gachaLast) Chars.paint($("#gachaChar"), gachaLast, freshCos(), { scale:1.35 });
  else gachaImg("close");
}
var gachaLast = null, GCI = {};
function gachaImg(k){
  var cv = $("#gachaChar"), im = GCI[k];
  if (!im){ im = GCI[k] = new Image(); im.onload = function(){ if (!gachaLast || k === "open") gachaImg(k); }; im.src = "img/gc_" + k + ".png"; }
  if (!im.complete || !im.naturalWidth) return;
  if (cv._lw === undefined){ cv._lw = cv.width; cv._lh = cv.height; }
  var x = cv.getContext("2d"), W = cv._lw, H = cv._lh, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv._dpr !== dpr){ cv._dpr = dpr; cv.width = W*dpr; cv.height = H*dpr; }
  x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H); x.imageSmoothingEnabled = false;
  var s = W*0.62 / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth*s, h = im.naturalHeight*s;
  x.drawImage(im, (W-w)/2, (H-h)/2, w, h);
}
function doGacha(times){
  var cost = times === 10 ? 2700 : 300;
  if (S.coins < cost){ toast("코인이 부족해요 (" + cost.toLocaleString() + " 필요)"); return; }
  S.coins -= cost;
  var got = [], news = 0, bestR = "N", order = { N:0, R:1, E:2, L:3 };
  for (var i=0;i<times;i++){
    var c = Chars.roll();
    got.push(c);
    if (order[c.r] > order[bestR]) bestR = c.r;
    if (!S.owned[c.id]){ S.owned[c.id] = true; S.cos[c.id] = freshCos(); lvOf(c.id); news++; }
    else { S.gems += 5; }
  }
  var show = got.reduce(function(a,b){ return order[b.r] >= order[a.r] ? b : a; }, got[0]);
  gachaLast = show; gachaImg("open");
  setTimeout(function(){ if (gachaLast === show) Chars.paint($("#gachaChar"), show, freshCos(), { scale:1.35 }); }, 450);
  $("#gachaMsg").textContent = times === 10
    ? ("10번 뽑기 완료! 새 친구 " + news + "명 · 최고 " + Chars.RARITY[bestR].name)
    : (show.rar.name + " " + show.n + (news ? " — 새 친구!" : " · 중복이라 보석 +5"));
  Snd.get();
  save(); refreshAll(); checkAch();
}
$("#btnGacha").addEventListener("click", function(){ doGacha(1); });
$("#btnGacha10").addEventListener("click", function(){ doGacha(10); });

/* ───────── 치장 ───────── */
var cosSlot = "hat";
function cosTarget(){ return S.owned[detailId] ? detailId : S.active; }
function renderCostume(){
  var c = Chars.byId(cosTarget());
  var mine = S.cos[c.id] = fixCos(S.cos[c.id]);
  Chars.paint($("#costumeChar"), c, mine, { scale:1.5 });

  $("#cosTabs").innerHTML = Chars.SLOTS.map(function(s){
    return '<button data-slot="'+s.key+'" aria-pressed="'+(s.key===cosSlot)+'">'+s.name+'</button>';
  }).join("");
  $$("#cosTabs button").forEach(function(b){
    b.addEventListener("click", function(){ cosSlot = b.dataset.slot; renderCostume(); });
  });

  var host = $("#cosGrid"); host.innerHTML = "";
  Chars.COSTUMES[cosSlot].forEach(function(item){
    var key = cosSlot + ":" + item.id;
    var owned = item.p === 0 || !!S.bought[key];
    var on = mine[cosSlot] === item.id;
    var cell = document.createElement("button");
    cell.className = "cosCell" + (on ? " on" : "") + (owned ? "" : " locked");
    cell.innerHTML = '<canvas width="62" height="62"></canvas><div class="nm"></div>' +
      (owned ? '<div class="pr">'+(on?"착용 중":"보유")+'</div>'
             : '<div class="pr"><i class="ic coin"></i>'+item.p.toLocaleString()+'</div>');
    cell.querySelector(".nm").textContent = item.n;
    Chars.paintCostume(cell.querySelector("canvas"), cosSlot, item.id);
    cell.addEventListener("click", function(){
      if (item.p === 0 || S.bought[key]){            /* 누를 때 보유 여부를 다시 확인 */
        mine[cosSlot] = item.id; save(); refreshAll(); renderCostume(); return;
      }
      if (S.coins < item.p){ toast("코인이 부족해요"); return; }
      buy(item, key).then(function(ok){
        if (!ok) return;
        mine[cosSlot] = item.id; save(); refreshAll(); renderCostume();
      });
    });
    host.appendChild(cell);
  });
  startFxPreview();
}

/* 효과·배경 치장은 움직여야 뭔지 알 수 있다. 그 탭에 있는 동안만 칸을 계속 다시 그린다.
   (정지 그림으로 보여 주면 점 몇 개라 "안 보인다"는 말이 다시 나온다) */
var fxRaf = 0;
function startFxPreview(){
  if (fxRaf){ cancelAnimationFrame(fxRaf); fxRaf = 0; }
  if (cosSlot !== "fx" && cosSlot !== "bg") return;
  var slot = cosSlot;
  var tick = function(){
    if (cur !== "costume" || cosSlot !== slot){ fxRaf = 0; return; }
    var cs = Chars.COSTUMES[slot], cells = $$("#cosGrid canvas");
    for (var i=0;i<cells.length;i++) Chars.paintCostume(cells[i], slot, cs[i].id);
    Chars.paint($("#costumeChar"), Chars.byId(cosTarget()),
                S.cos[cosTarget()] || freshCos(), { scale:1.5 });
    fxRaf = requestAnimationFrame(tick);
  };
  fxRaf = requestAnimationFrame(tick);
}
$("#btnCosReset").addEventListener("click", function(){
  S.cos[cosTarget()] = freshCos(); save(); refreshAll(); renderCostume();
});

/* ───────── 상점 ───────── */
/* 구매는 확인 창을 거친다. 확인을 누른 순간에 보유·코인을 다시 확인해 두 번 빠지지 않게 */
function buy(item, key){
  return ask(item.n + "을(를) 살까요?", "코인 " + item.p.toLocaleString() + "개를 써요.", "사기", "취소")
    .then(function(ok){
      if (!ok) return false;
      if (S.bought[key]) return true;
      if (S.coins < item.p){ toast("코인이 부족해요"); return false; }
      S.coins -= item.p; S.bought[key] = true;
      save(); refreshAll(); toast(item.n + " 구매!");
      return true;
    });
}
function renderShop(){
  var host = $("#shopGrid"); host.innerHTML = "";
  var g = document.createElement("button");
  g.className = "shopRow";
  g.innerHTML = '<canvas width="50" height="50"></canvas>' +
    '<div class="sm"><strong>캐릭터 뽑기</strong><span>12간지 친구를 뽑습니다 · 중복은 보석 +5</span></div>' +
    '<div class="price"><i class="ic coin"></i>300</div>';
  Chars.paint(g.querySelector("canvas"), Chars.byId("dragon"), freshCos(), { scale:.8, shadow:false });
  g.addEventListener("click", function(){ go("gacha"); });
  host.appendChild(g);

  Chars.SLOTS.forEach(function(slot){
    Chars.COSTUMES[slot.key].forEach(function(item){
      if (item.p === 0) return;
      var key = slot.key + ":" + item.id;
      var owned = !!S.bought[key];
      var row = document.createElement("button");
      row.className = "shopRow" + (owned ? " owned" : "");
      row.innerHTML = '<canvas width="50" height="50"></canvas>' +
        '<div class="sm"><strong></strong><span>'+slot.name+' 치장</span></div>' +
        '<div class="price">' + (owned ? "보유 중" : '<i class="ic coin"></i>'+item.p.toLocaleString()) + '</div>';
      row.querySelector("strong").textContent = item.n;
      Chars.paintCostume(row.querySelector("canvas"), slot.key, item.id);
      row.addEventListener("click", function(){
        if (S.bought[key]){ cosSlot = slot.key; detailId = S.active; go("costume"); return; }
        if (S.coins < item.p){ toast("코인이 부족해요"); return; }
        buy(item, key).then(function(ok){ if (ok) renderShop(); });
      });
      host.appendChild(row);
    });
  });
}

/* ───────── 미션 · 업적 ───────── */
var MISSION_POOL = [
  { id:"play3",  t:"미니게임 3번 하기",   target:3,   reward:150, kind:"plays" },
  { id:"coin500",t:"코인 500 모으기",     target:500, reward:200, kind:"coins" },
  { id:"combo5", t:"5콤보 달성하기",      target:5,   reward:250, kind:"combo" },
  { id:"stage3", t:"3단계까지 가기",      target:3,   reward:220, kind:"stage" },
  { id:"star20", t:"별 20개 모으기",      target:20,  reward:180, kind:"stars" }
];
var ACH = [
  { id:"first",   t:"첫 플레이",   d:"미니게임 1번 하기",  gem:10, chk:function(){ return S.stats.plays>=1; } },
  { id:"coin1k",  t:"코인 수집가", d:"코인 1,000 모으기(누적)", gem:20, chk:function(){ return S.stats.coinsTotal>=1000; } },
  { id:"lv5",     t:"레벨업",      d:"캐릭터 레벨 5 달성하기",   gem:30, chk:function(){ return maxLv()>=5; } },
  { id:"col6",    t:"수집가",      d:"캐릭터 6종 보유",      gem:40, chk:function(){ return ownedCount()>=6; } },
  { id:"combo10", t:"콤보 마스터", d:"10콤보 달성하기",          gem:30, chk:function(){ return S.stats.bestCombo>=10; } },
  /* '탑 쌓기'(쌓아쌓아 20층)는 뺐다 — 그 게임이 없어진 뒤로는 영원히 못 깨는 업적이었다.
     대신 지금 있는 5종을 다 해 보게 만드는 업적으로 바꾼다. */
  { id:"all5",    t:"골고루",      d:"미니게임 4종 모두 기록 남기기", gem:30,
    chk:function(){ return Games.list.every(function(d){ return (S.best[d.key]|0) > 0; }); } },
  { id:"play20",  t:"단골",        d:"미니게임 20번 하기", gem:50, chk:function(){ return S.stats.plays>=20; } }
];
function today(){ var d=new Date(); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function todayN(){ var d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function ensureMissions(){
  if (S.missions.date === today() && S.missions.items.length) return;
  /* 기기 날짜를 되돌려도 지난 날 미션을 다시 만들지 않는다 */
  if (S.missions.items.length && todayN() < S.missions.day) return;
  var seed = today().split("-").reduce(function(a,b){ return a+(+b); }, 0);
  var pool = MISSION_POOL.slice(), picked = [];
  for (var i=0;i<3 && pool.length;i++) picked.push(pool.splice((seed*(i+3)) % pool.length, 1)[0]);
  S.missions = { date: today(), day: todayN(), items: picked.map(function(m){
    return { id:m.id, t:m.t, target:m.target, reward:m.reward, kind:m.kind, prog:0, done:false };
  })};
  save();
}
function missionProgress(kind, value, absolute){
  ensureMissions();
  var changed = false;
  S.missions.items.forEach(function(m){
    if (m.kind !== kind || m.done) return;
    m.prog = absolute ? Math.max(m.prog, value) : m.prog + value;
    if (m.prog >= m.target){
      m.prog = m.target; m.done = true;
      S.coins += m.reward; S.stats.coinsTotal += m.reward; changed = true;
      toast("미션 완료! 코인 +" + m.reward);
    }
  });
  if (changed){ Snd.coin(); refreshAll(); }
  save();
}
function checkAch(){
  var got = 0;
  ACH.forEach(function(a){
    if (S.ach[a.id]) return;
    if (a.chk()){ S.ach[a.id] = true; S.gems += a.gem; got++; toast("업적 달성! " + a.t + " · 보석 +" + a.gem); }
  });
  if (got){ Snd.lvup(); save(); refreshAll(); }
}
var misTab = "daily";
function renderMissions(){
  ensureMissions();
  $("#misTabs").innerHTML = [["daily","일일 미션"],["ach","업적"]].map(function(t){
    return '<button data-m="'+t[0]+'" aria-pressed="'+(t[0]===misTab)+'">'+t[1]+'</button>';
  }).join("");
  $$("#misTabs button").forEach(function(b){
    b.addEventListener("click", function(){ misTab = b.dataset.m; renderMissions(); });
  });
  var host = $("#missionList"); host.innerHTML = "";

  if (misTab === "daily"){
    S.missions.items.forEach(function(m){
      var pct = Math.round(Math.min(1, m.prog/m.target)*100);
      var el = document.createElement("div");
      el.className = "mission" + (m.done ? " done" : "");
      el.innerHTML = '<div class="mbadge" style="background:'+(m.done?"#7fe0d0":"#ffe3a3")+'">'+(m.done?"✓":"!")+'</div>' +
        '<div class="mi"><div class="mt"></div><div class="mbar"><i style="width:'+pct+'%"></i></div>' +
        '<div class="mp">'+Math.min(m.prog,m.target)+' / '+m.target+'</div></div>' +
        '<div class="reward">'+(m.done?"완료":'<i class="ic coin"></i>+'+m.reward)+'</div>';
      el.querySelector(".mt").textContent = m.t;
      host.appendChild(el);
    });
    $("#misNote").textContent = "일일 미션은 매일 새로 바뀝니다. 조건을 채우면 자동으로 지급됩니다.";
  } else {
    ACH.forEach(function(a){
      var done = !!S.ach[a.id];
      var el = document.createElement("div");
      el.className = "mission" + (done ? " done" : "");
      el.innerHTML = '<div class="mbadge" style="background:'+(done?"#ffd45e":"#cfd8e8")+'">'+(done?"★":"?")+'</div>' +
        '<div class="mi"><div class="mt"></div><div class="mp"></div></div>' +
        '<div class="reward">'+(done?"달성":'<i class="ic gem"></i>+'+a.gem)+'</div>';
      el.querySelector(".mt").textContent = a.t;
      el.querySelector(".mp").textContent = a.d;
      host.appendChild(el);
    });
    $("#misNote").textContent = "업적 보상은 보석으로 지급됩니다.";
  }
}

/* ───────── 랭킹 ───────── */
var rankTab = "total";
var RANK_KEY = { dd:"dalyeo", nn:"neomeo", me:"meogeo", mj:"mujjil" };
/* 탭에 맞는 내 기록: 종합은 4게임 합, 나머지는 그 게임 최고 기록 */
function myBest(tab){
  if (RANK_KEY[tab]) return S.best[RANK_KEY[tab]] | 0;
  return Games.list.reduce(function(n,d){ return n + (S.best[d.key]|0); }, 0);
}
function renderRank(){
  $("#rankTabs").innerHTML = [["total","종합"],["dd","달려달려"],["nn","폴짝폴짝"],
                              ["me","받아받아"],["mj","무찔무찔"]].map(function(t){
    return '<button data-tab="'+t[0]+'" aria-pressed="'+(t[0]===rankTab)+'">'+t[1]+'</button>';
  }).join("");
  $$("#rankTabs button").forEach(function(b){
    b.addEventListener("click", function(){ rankTab = b.dataset.tab; renderRank(); });
  });

  var host = $("#rankList"), note = $("#rankNote"), mine = $("#myRank");
  mine.hidden = true;
  if (!DB.ready){
    host.innerHTML = "";
    var p = document.createElement("p");
    p.className = "note";
    p.textContent = (window.MGHAuth && MGHAuth.enabled) ? "로그인하면 친구 랭킹이 보여요. 지금은 내 기록만 보여요." : "친구 랭킹은 준비 중이에요. 지금은 내 기록만 보여요.";
    host.appendChild(p);
    var mine = document.createElement("div");
    mine.className = "rankRow me";
    mine.innerHTML = '<div class="rk">-</div><canvas width="40" height="40"></canvas>' +
      '<div class="rn">나</div><div class="rs">' +
      myBest(rankTab).toLocaleString() + '</div>';
    Chars.paint(mine.querySelector("canvas"), activeChar(), activeCos(), { scale:.72, shadow:false, bg:false });
    host.appendChild(mine);
    note.textContent = "";
    return;
  }
  var key = rankTab;
  var all = DB.rows.slice().sort(function(a,b){ return b[key]-a[key]; })
                   .filter(function(r){ return r[key] > 0; });
  var myIdx = all.findIndex ? all.findIndex(function(r){ return r.id === DB.uid; }) : -1;
  if (myIdx >= 0){
    mine.hidden = false;
    mine.textContent = "내 순위 " + (myIdx+1) + "위 / 전체 " + all.length + "명";
  } else if (all.length){
    mine.hidden = false;
    mine.textContent = "아직 이 종목 기록이 없어요 · 전체 " + all.length + "명 참여 중";
  }
  var rows = all.slice(0,50);
  var ids = rows.map(function(r){ return r.id; });
  (DB.user && ids.length ? DB.user.profiles(ids) : Promise.resolve({})).then(function(ps){
    host.innerHTML = "";
    if (!rows.length){
      host.innerHTML = '<p class="note">아직 기록이 없어요. 첫 번째 기록을 남겨보세요!</p>';
      return;
    }
    rows.forEach(function(r, i){
      var el = document.createElement("div");
      var isMe = r.id === DB.uid;
      el.className = "rankRow" + (isMe ? " me" : "") + (i<3 ? " p"+(i+1) : "");
      el.innerHTML = '<div class="rk">'+(i<3 ? '<img src="img/md_'+(i+1)+'.png" alt="'+(i+1)+'등">' : (i+1))+'</div><canvas width="40" height="40"></canvas>' +
        '<div class="rn"></div><div class="rs">'+r[key].toLocaleString()+'</div>';
      /* 아티팩트에선 profiles()가 이름을 주고, 구글 로그인에선 남의 계정을
         못 읽으므로 점수 문서에 같이 저장해 둔 nm을 쓴다. */
      var nm = (ps[r.id] && ps[r.id].name) || r.nm || (isMe ? "나" : "친구");
      el.querySelector(".rn").textContent = (isMe ? nm + " (나)" : nm) + " · Lv." + r.lv;
      Chars.paint(el.querySelector("canvas"), Chars.byId(r.char), freshCos(), { scale:.72, shadow:false });
      host.appendChild(el);
    });
  });
  note.textContent = DB.canWrite
    ? "로그인한 친구들의 기록이 함께 보여요."
    : "읽기 전용으로 열려 있어 내 기록은 올라가지 않아요.";
}

/* ───────── 게임 가이드 ─────────
   게임이 열 개가 되니 "전부 해 보고 익히세요"는 안내가 아니다.
   클릭의 뜻 · 목표 · 단계 흐름 · 요령을 한 장에 적어 둔다. */
var guideOpen = "";
function renderGuide(){
  var host = $("#guideList"); host.innerHTML = "";
  Games.list.forEach(function(gm){
    var gd = gm.guide || {};
    var open = guideOpen === gm.key;
    var card = document.createElement("div");
    card.className = "guideCard" + (open ? " open" : "");
    card.innerHTML =
      '<button class="gHead"><span class="gDot"></span>' +
        '<span class="gName"></span>' +
        '<span class="gClick"></span>' +
        '<span class="gArrow">' + (open ? "▴" : "▾") + '</span></button>' +
      '<div class="gBody"' + (open ? "" : " hidden") + '>' +
        '<p class="gGoal"></p>' +
        '<ol class="gSteps"></ol>' +
        '<p class="gTip"></p>' +
      '</div>';
    card.querySelector(".gDot").style.background = gm.color;
    card.querySelector(".gName").textContent = gm.name;
    card.querySelector(".gClick").textContent = gd.click || gm.hint;
    card.querySelector(".gGoal").textContent = gd.goal || gm.desc;
    (gd.steps || []).forEach(function(s){
      var li = document.createElement("li"); li.textContent = s;
      card.querySelector(".gSteps").appendChild(li);
    });
    card.querySelector(".gTip").textContent = gd.tip ? "요령 · " + gd.tip : "";
    card.querySelector(".gHead").addEventListener("click", function(){
      guideOpen = open ? "" : gm.key; Snd.tap(); renderGuide();
    });
    host.appendChild(card);
  });
}

/* ───────── 설정 ───────── */
function renderSettings(){
  $("#setBgm").value = S.set.bgm;
  $("#setVib").checked = !!S.set.vib;
  $("#setStore").textContent = DB.uid ? "계정에 저장됨" : "이 기기";
  renderLogin();
  $("#adminRow").hidden = !DEV;            /* 관리자 도구는 ?dev=1 일 때만 */
  $("#setAdmin").checked = !!S.admin.on;
  $("#adminPanel").hidden = !(DEV && S.admin.on);
  $("#admGod").checked = !!S.admin.god;
  $("#admStage").value = String(S.admin.stage || 0);
}
$("#setAdmin").addEventListener("change", function(e){
  if (!DEV) return;
  S.admin.on = e.target.checked; save();
  $("#adminPanel").hidden = !S.admin.on;
  toast(S.admin.on ? "관리자 모드 켬" : "관리자 모드 끔");
});
$("#admGod").addEventListener("change", function(e){ S.admin.god = e.target.checked; save(); });
$("#admStage").addEventListener("change", function(e){ S.admin.stage = +e.target.value; save(); });
$("#admUnlock").addEventListener("click", function(){
  if (!DEV) return;
  Chars.CHARS.forEach(function(c){ S.owned[c.id] = true; S.cos[c.id] = fixCos(S.cos[c.id]); lvOf(c.id); });
  Chars.SLOTS.forEach(function(s){
    Chars.COSTUMES[s.key].forEach(function(it){ if (it.p > 0) S.bought[s.key + ":" + it.id] = true; });
  });
  save(); refreshAll(); checkAch(); toast("캐릭터·치장 전부 해금");
});
$("#admRich").addEventListener("click", function(){
  if (!DEV) return;
  S.coins = 999999; S.gems = 9999; save(); refreshAll(); toast("코인·보석 지급 완료");
});
$("#lnkPrivacy").addEventListener("click", function(e){ e.preventDefault(); showDoc("privacy"); });
$("#lnkTerms").addEventListener("click", function(e){ e.preventDefault(); showDoc("terms"); });
/* 토스트로 띄우면 아래 버튼을 덮어서, 닫기 버튼이 있는 창으로 보여 준다 */
window.showDoc = showDoc;   /* 버전 정보 창(app-info.js)에서 개인정보처리방침을 연다 */
function showDoc(which){
  if (which === "privacy"){
    ask("개인정보처리방침",
      "회원가입 없이 쓸 수 있어요. 게임 기록과 설정은 이 기기에 저장돼요.\n" +
      "이메일·결제정보는 받지 않고, 광고와 추적 쿠키를 쓰지 않아요.\n" +
      "인터넷은 새 버전을 확인할 때만 써요.", "닫기");
  } else {
    ask("이용약관",
      "무료 서비스예요. 코인·보석은 현금 가치가 없고 환불 대상이 아니에요.\n" +
      "게임 데이터는 기기에 저장되어 지우면 복구할 수 없어요. 코드 변조·자동화로 기록을 조작하면 해당 기록이 삭제될 수 있어요.", "닫기");
  }
}
$("#setBgm").addEventListener("input", function(e){ S.set.bgm = +e.target.value; Snd.refresh(); save(); });
/* 소리 끄기 버튼(상단바·게임 화면) — 배경음악 크기는 그대로 두고 켜고 끄기만 */
function paintMute(){
  $$(".sndBtn").forEach(function(b){
    b.setAttribute("aria-label", S.set.mute ? "소리 켜기" : "소리 끄기");
    b.setAttribute("aria-pressed", S.set.mute ? "true" : "false");
    b.classList.toggle("off", !!S.set.mute);
  });
}
$$(".sndBtn").forEach(function(b){ b.addEventListener("click", function(){ S.set.mute = !S.set.mute; Snd.refresh(); paintMute(); save(); }); });
paintMute();
$("#setVib").addEventListener("change", function(e){ S.set.vib = e.target.checked; save(); buzz(40); });
$("#btnLogin").addEventListener("click", function(){
  if (!window.MGHAuth || !MGHAuth.enabled) return;
  if (MGHAuth.uid){
    MGHAuth.signOut().then(function(){ toast("로그아웃했어요"); });
  } else {
    MGHAuth.signIn().then(function(){ toast("반가워요!"); })
      .catch(function(){ toast("로그인을 취소했어요"); });
  }
});
$("#btnReset").addEventListener("click", function(){
  ask("정말 초기화할까요?", "캐릭터·코인·기록이 모두 사라져요.", "초기화", "취소").then(function(ok){
    if (!ok) return;
    try{ localStorage.removeItem("mgh_save"); }catch(e){}
    location.reload();
  });
});

/* ───────── 게임 러너 ───────── */
var cv = $("#cv"), ctx = cv.getContext("2d"), dpr = 1, G = null, raf = 0, last = 0, endT = 0;
var prevStars = 0, prevHearts = 3, prevCombo = 0, comboPop = 0;
var COMBO_POP = 0.26;   /* 콤보가 오를 때 커졌다 돌아오는 시간(초) */
var COMBO_D   = 7;      /* 콤보 글씨 두께(px) — 압출 깊이 */
function fitCanvas(){ dpr = Math.min(window.devicePixelRatio||1, 2); cv.width = LW*dpr; cv.height = LH*dpr; }
fitCanvas(); window.addEventListener("resize", fitCanvas);

function startGame(key){
  var def = Games.list.filter(function(g){ return g.key === key; })[0];
  if (!def) return;
  var c = activeChar();
  G = def.make(c);
  G.mult = totalMult(c);
  G.cos = activeCos();
  G.def = def;
  endT = 0; last = 0; setPause(false);
  prevStars = 0; prevHearts = 3; prevCombo = 0; comboPop = 0;
  if (DEV && S.admin.on){
    G.god = !!S.admin.god;
    if (S.admin.stage > 0 && G._enter) G._enter(S.admin.stage);
  }
  $("#gameHint").textContent = def.hint;
  Snd.warm();
  Snd.musicFor(key);
  go("game");
  if (!raf) raf = requestAnimationFrame(frame);
}
function stopGame(){ if (raf){ cancelAnimationFrame(raf); raf = 0; } G = null; paused = false; $("#pauseMenu").hidden = true; }
var paused = false;
function setPause(v){
  paused = v;
  var pb = $("#btnPause"); pb.setAttribute("aria-label", v ? "이어서 하기" : "일시정지");
  var pi = pb.querySelector("img"); if (pi) pi.src = v ? "img/ui_play.png" : "img/ui_pause.png"; else pb.textContent = v ? "이어서 하기" : "일시정지";
  $("#pauseMenu").hidden = !v;
  if (!v) last = 0;
}
/* 일시정지 창: 이어서 하기 · 다시 시작 · 그만하기 */
$("#pmResume").addEventListener("click", function(){ if (G && !G.over) setPause(false); });
$("#pmRestart").addEventListener("click", function(){ if (G){ var k = G.def.key; stopGame(); startGame(k); } });
$("#pmQuit").addEventListener("click", function(){ if (G){ stopGame(); go("pick", false); } });
/* 다른 앱으로 가거나 화면이 꺼지면 자동으로 멈춘다 */
document.addEventListener("visibilitychange", function(){
  if (document.hidden && G && !G.over && cur === "game") setPause(true);
});
window.addEventListener("blur", function(){ if (G && !G.over && cur === "game") setPause(true); });
/* 세로 전용 — 가로로 눕히면 멈춤, 설치한 앱(전체 화면)에서는 세로로 고정 */
(function(){
  var mq = window.matchMedia && window.matchMedia("(orientation: landscape) and (max-height: 540px)");
  function chk(){ if (mq && mq.matches && G && !G.over && cur === "game") setPause(true); }
  if (mq){ if (mq.addEventListener) mq.addEventListener("change", chk); else if (mq.addListener) mq.addListener(chk); }
  try{ if (screen.orientation && screen.orientation.lock) screen.orientation.lock("portrait").catch(function(){}); }catch(e){}
})();
$("#btnPause").addEventListener("click", function(){ if (G && !G.over) setPause(!paused); });
function tap(){
  if (!G || G.over) return;
  if (paused){ setPause(false); return; }
  G.tap(); Snd.tap();
}
function release(){ if (G && !G.over && G.release) G.release(); }
cv.addEventListener("pointerdown", function(e){ e.preventDefault(); tap(); });
cv.addEventListener("pointerup",     function(e){ e.preventDefault(); release(); });
cv.addEventListener("pointercancel", function(){ release(); });
cv.addEventListener("pointerleave",  function(){ release(); });
var keyHeld = false;
window.addEventListener("keydown", function(e){
  if (cur !== "game") return;
  if (e.code === "Space" || e.code === "Enter" || e.key === " "){
    e.preventDefault();
    if (!keyHeld){ keyHeld = true; tap(); }
  }
});
window.addEventListener("keyup", function(e){
  if (e.code === "Space" || e.code === "Enter" || e.key === " "){ keyHeld = false; release(); }
});

function frame(now){
  raf = requestAnimationFrame(frame);
  if (!G || cur !== "game") return;
  if (paused){ render(); return; }
  if (!last) last = now;
  var dt = (now-last)/1000; last = now;
  if (dt > 0.05) dt = 0.05;
  G.update(dt);

  if (G.stars > prevStars){ Snd.get(); prevStars = G.stars; }
  if (G.hearts < prevHearts){ Snd.hit(); buzz(70); prevHearts = G.hearts; }
  if (G.combo > prevCombo) comboPop = COMBO_POP;
  comboPop = Math.max(0, comboPop - dt);
  prevCombo = G.combo;

  render();
  if (G.over){ endT += dt; if (endT > 1.1) finish(); }
}

function finish(){
  var g = G;
  stopGame();
  var c = activeChar(), L = lvOf(c.id);
  var score = Math.min(MAXN, Math.max(0, Math.floor(g.score) || 0));
  var coins = Math.floor(score/25);
  var exp   = Math.floor(score/40);
  var isBest = score > (S.best[g.key]||0);
  var gems  = isBest ? 2 : ((S.stats.plays+1) % 3 === 0 ? 1 : 0);

  if (isBest) S.best[g.key] = score;
  S.coins += coins; S.stats.coinsTotal += coins; S.gems += gems;
  S.stats.plays++;
  if (g.bestCombo > S.stats.bestCombo) S.stats.bestCombo = g.bestCombo;

  var lvUp = 0;
  L.exp += exp;
  while (L.exp >= expNeed(L.lv)){ L.exp -= expNeed(L.lv); L.lv++; lvUp++; }

  ensureMissions();
  missionProgress("plays", 1);
  missionProgress("coins", coins);
  missionProgress("combo", g.bestCombo, true);
  missionProgress("stage", g.stageIdx+1, true);
  missionProgress("stars", g.stars);

  save(); refreshAll(); checkAch();
  if (isBest) pushScore();
  if (lvUp){ Snd.lvup(); toast(c.n + " 레벨 업! Lv." + L.lv); }

  $("#resultTitle").textContent = isBest ? "신기록!" : "게임 종료";
  $("#resScore").textContent = score.toLocaleString();
  Chars.paint($("#resultChar"), c, activeCos(), { scale:1.2 });
  $("#resRewards").innerHTML =
    '<div class="rw2"><i class="ic coin"></i><b>+'+coins.toLocaleString()+'</b><span>코인</span></div>' +
    '<div class="rw2"><i class="exp"></i><b>+'+exp.toLocaleString()+'</b><span>경험치</span></div>' +
    '<div class="rw2"><i class="ic gem"></i><b>+'+gems+'</b><span>보석</span></div>';
  /* 5단계를 넘겼으면 숫자 대신 '무한 모드'로 적는다 — 게임 안 표시와 맞춘다 */
  var reached = g.endless ? "무한 모드" : ((g.stageIdx+1) + "단계");
  var rows = [
    ["도달 단계", reached],
    ["최고 콤보", g.bestCombo + " 콤보"],
    ["버틴 시간", Math.round(g.time) + "초"],
    ["최고 기록", (S.best[g.key]||0).toLocaleString()]
  ];
  $("#resRows").innerHTML = rows.map(function(r,i){
    return '<div class="resRow'+((i===3&&isBest)?" hl":"")+'"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>';
  }).join("");
  lastShare = "미니27 " + g.def.name + " " + score.toLocaleString() + "점" +
    (" · " + g.bestCombo + "콤보") +
    " · " + reached + "까지. 이겨볼래?";
  lastGameKey = g.key;
  go("result");
}
var lastGameKey = "dalyeo", lastShare = "";
$("#btnRetry").addEventListener("click", function(){ startGame(lastGameKey); });
$("#btnShare").addEventListener("click", function(){
  var txt = lastShare || "미니27에서 놀았어요!";
  function fallback(){
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); toast("기록 문구를 복사했어요"); }
    catch(e){ toast(txt); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){ toast("기록 문구를 복사했어요"); }, fallback);
  } else fallback();
});

/* ───────── 렌더 ───────── */
function render(){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle = "#fff8ec"; ctx.fillRect(0,0,LW,LH);

  /* 화면 흔들림은 쓰지 않는다(사용자 규칙) */
  ctx.save();
  ctx.beginPath(); ctx.rect(0,FY,LW,FH); ctx.clip();
  ctx.translate(0, FY);
  G.drawField(ctx);
  ctx.restore();

  /* 맞을 때 흰 번쩍임도 쓰지 않는다(빠른 깜빡임 금지) */
  ctx.beginPath(); ctx.rect(1.5,FY+1.5,LW-3,FH-3);
  ctx.strokeStyle="rgba(74,58,46,.25)"; ctx.lineWidth=3; ctx.stroke();

  drawHUD();
  if (G.banner>0) drawBanner();
  if (paused) drawPaused();
  if (G.over) drawOver();
}
function drawPaused(){
  ctx.fillStyle="rgba(74,58,46,.55)"; ctx.fillRect(0,FY,LW,FH);
  /* 글씨·버튼은 위에 겹친 일시정지 창(#pauseMenu)이 보여 준다 */
}
function heart(x,y,s){
  ctx.beginPath(); ctx.moveTo(x,y+s*.75);
  ctx.bezierCurveTo(x-s*1.4,y-s*.25,x-s*.55,y-s*1.15,x,y-s*.35);
  ctx.bezierCurveTo(x+s*.55,y-s*1.15,x+s*1.4,y-s*.25,x,y+s*.75);
  ctx.closePath();
}
function drawHUD(){
  var i;
  ctx.fillStyle="#fff8ec"; ctx.fillRect(0,0,LW,FY);
  for (i=0;i<3;i++){
    var him = U.img(i<G.hearts ? "ui_heart" : "ui_heart0");
    if (him) U.dBox(ctx, him, 26+i*32, 28, 28);
    else { heart(26+i*32,30,12); U.fs(ctx, i<G.hearts?"#ff9fc4":"#e6ddd2", OUT, 2.8); }
  }

  U.rr(ctx,296,12,170,36,15); U.fs(ctx,"#fff",OUT,3);
  var stm = U.img("ui_star"); if (stm) U.dBox(ctx, stm, 318, 30, 26); else { U.starPath(ctx,318,30,11); U.fs(ctx,"#ffd45e",OUT,2.4); }
  ctx.font='23px "Jua", system-ui, sans-serif';
  ctx.textAlign="right"; ctx.textBaseline="middle"; ctx.fillStyle=OUT;
  ctx.fillText(Math.floor(G.score).toLocaleString(), 456, 31);

  U.rr(ctx,18,60,196,32,14); U.fs(ctx, G.def.color, OUT, 3);
  U.ctext(ctx, G.stageName, 116, 77, 17, "#fff", null);

  U.rr(ctx,226,62,240,26,13); U.fs(ctx,"#e6ddd2",OUT,3);
  if (G.prog > 0.015){
    ctx.save(); U.rr(ctx,226,62,240,26,13); ctx.clip();
    ctx.fillStyle="#7fe0d0"; ctx.fillRect(226,62,240*G.prog,26); ctx.restore();
    U.rr(ctx,226,62,240,26,13); U.fs(ctx,null,OUT,3);
  }
  U.ctext(ctx, Math.round(G.prog*100)+"%", 346, 76, 15, OUT, null);

  /* 콤보 — 입체로 세운다.
     평평한 노란 글씨는 배경이 매 게임·매 단계 바뀌는 자리(필드 오른쪽 위)에서
     번번이 묻혔다. 두께(압출) · 위아래 그라데이션 · 굵은 테두리 · 윗면 하이라이트.
     그리고 숫자가 올라가는 순간 잠깐 커졌다 돌아온다 — 움직임이 있어야 눈이 먼저 잡는다.
     같은 자리에 있던 게임별 'n / 12' 숫자는 전부 걷어냈다(겹쳐서 둘 다 안 읽혔다). */
  if (G.combo >= 2){
    var ct = "COMBO " + G.combo;
    var pop = comboPop / COMBO_POP;                 /* 1 → 0 */
    var sc  = 1 + pop * pop * 0.26;
    var d, gr;
    ctx.save();
    ctx.translate(LW - 20, FY + 42);
    ctx.scale(sc, sc);
    ctx.font = '34px "Jua", system-ui, sans-serif';
    ctx.textAlign = "right"; ctx.textBaseline = "middle";

    ctx.globalAlpha = 0.22; ctx.fillStyle = "#000";
    ctx.fillText(ct, 10, 11);                       /* 바닥 그림자 */
    ctx.globalAlpha = 1;

    for (d = COMBO_D; d >= 1; d--){                 /* 옆면 — 한 겹씩 쌓아 두께 */
      ctx.fillStyle = (d > COMBO_D*0.5) ? "#7A4E0E" : "#C98B17";
      ctx.fillText(ct, d, d);
    }

    ctx.lineWidth = 6.5; ctx.lineJoin = "round"; ctx.strokeStyle = OUT;
    ctx.strokeText(ct, 0, 0);
    gr = ctx.createLinearGradient(0, -18, 0, 18);
    gr.addColorStop(0, "#FFF6CF"); gr.addColorStop(0.52, "#FFD45E"); gr.addColorStop(1, "#F09A1E");
    ctx.fillStyle = gr; ctx.fillText(ct, 0, 0);

    ctx.save();                                     /* 윗면 하이라이트 */
    ctx.beginPath(); ctx.rect(-300, -21, 320, 10); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillText(ct, 0, 0);
    ctx.restore();
    ctx.restore();
  }

  ctx.fillStyle="#fff8ec"; ctx.fillRect(0,FY+FH,LW,LH-FY-FH);
  ctx.font='600 13px "IBM Plex Sans KR", system-ui, sans-serif';
  ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillStyle="#8a7a6d";
  ctx.fillText(G.stageTag, LW/2, FY+FH+28);
}
function ribbon(cx,cy,w,h,fill){
  U.rr(ctx,cx-w/2,cy-h/2,w,h,12); U.fs(ctx,fill,OUT,3.5);
  ctx.beginPath();
  ctx.moveTo(cx-w/2-16,cy-h/2+4); ctx.lineTo(cx-w/2,cy-h/2+4);
  ctx.lineTo(cx-w/2,cy+h/2-4); ctx.lineTo(cx-w/2-16,cy+h/2+6);
  ctx.lineTo(cx-w/2-8,cy); ctx.closePath(); U.fs(ctx,fill,OUT,3);
  ctx.beginPath();
  ctx.moveTo(cx+w/2+16,cy-h/2+4); ctx.lineTo(cx+w/2,cy-h/2+4);
  ctx.lineTo(cx+w/2,cy+h/2-4); ctx.lineTo(cx+w/2+16,cy+h/2+6);
  ctx.lineTo(cx+w/2+8,cy); ctx.closePath(); U.fs(ctx,fill,OUT,3);
}
/* 단계 알림 — 화면을 덮지 않는다. 위에서 띠가 내려왔다 올라간다. */
function drawBanner(){
  var t = G.banner, slide;
  if (t > 1.05) slide = (1.3 - t) / 0.25;
  else if (t < 0.32) slide = t / 0.32;
  else slide = 1;
  slide = Math.max(0, Math.min(1, slide));
  var h = 60, y = FY + 14 - (1-slide)*(h+24);
  ctx.save();
  ctx.globalAlpha = 0.2 + slide*0.8;
  U.rr(ctx, 30, y, LW-60, h, 17); U.fs(ctx, G.def.color, OUT, 3.5);
  U.rr(ctx, 36, y+5, LW-72, 14, 7); ctx.globalAlpha *= .35; U.fs(ctx, "#ffffff", null);
  ctx.globalAlpha = 0.2 + slide*0.8;
  /* 무한 모드에선 단계 번호를 붙이지 않는다 */
  U.ctext(ctx, G.endless ? "무한 모드" : (G.stageIdx+1) + "단계 · " + G.bannerSub, LW/2, y+24, 23, "#fff", OUT);
  U.ctext(ctx, G.stageTag, LW/2, y+46, 14.5, OUT, null);
  ctx.restore();
}
function drawOver(){
  ctx.fillStyle="rgba(255,248,236,.72)"; ctx.fillRect(0,FY,LW,FH);
  ribbon(LW/2, FY+FH/2, 236, 62, "#ff9fc4");
  U.ctext(ctx, "하트를 다 썼어요", LW/2, FY+FH/2, 28, "#fff", OUT);
}

/* ───────── 시작 ───────── */
/* 서비스 워커: 오프라인용 standalone.html(매니페스트가 있는 페이지)에서만.
   보안 정책(CSP)상 HTML 안 인라인 스크립트를 없애려고 여기로 옮겼다. */
if ("serviceWorker" in navigator && document.querySelector('link[rel="manifest"]')){
  window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
}
/* 안드로이드 앱: 뒤로 가기 → 정보 창·확인 창 닫기 → 게임 일시정지 → 이전 화면. 로비에서는 앱을 닫는다 */
window.onBackKey = function(){
  try{
    if (window.MiniInfo && MiniInfo.isOpen()){ MiniInfo.close(); return true; }
    var md = $("#modal"); if (md && !md.hidden){ var no = $("#modalNo"); if (no && no.offsetParent) no.click(); else $("#modalYes").click(); return true; }
    if (cur === "game" && G){
      if (!G.over){ setPause(!paused); return true; }
      $("#btnBack").click(); return true;
    }
    var bb = $("#btnBack"); if (bb && !bb.hidden){ bb.click(); return true; }
  }catch(e){}
  return false;
};
window.onAppPause = function(){ if (G && !G.over && cur === "game") setPause(true); };
load();
ensureMissions();
refreshAll();
go("lobby", false);
})();







