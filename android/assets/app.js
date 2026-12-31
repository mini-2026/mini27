/* 미니27 — 플랫폼 셸 v3.1 (DEV-F / DEV-B)
   로비 · 도감(검색/등급필터) · 뽑기 · 치장 · 상점 · 미션/업적 · 설정 · 친구 랭킹 · 게임 러너
   캐릭터 레벨·경험치, 결과 보상 3종(코인·경험치·보석), 효과음 포함 */
(function(){
"use strict";

var LW = 480, LH = 794;
var FY = 104, FH = 680;   /* 세로로 긴 판 — games.js의 VH와 같게 */
var OUT = "#4a3a2e";
var U = Games.util;

var $  = function(s){ return document.querySelector(s); };
var $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };

/* 화면에 글을 넣을 때 쓰는 함수 — innerHTML을 직접 쓰지 않고,
   script·onclick 같은 위험한 것은 걸러 낸 뒤에 넣어요 (값이 숫자·고정 문구여도 한 겹 더 막아 둠) */
var SAFE_OUT = ["script","style","iframe","object","embed","link","meta","base","form"].join(",");
function safeNodes(h){
  var body = new DOMParser().parseFromString("<body>" + h, "text/html").body;
  Array.prototype.forEach.call(body.querySelectorAll(SAFE_OUT), function(n){ n.remove(); });
  Array.prototype.forEach.call(body.querySelectorAll("*"), function(n){
    Array.prototype.slice.call(n.attributes).forEach(function(a){
      var k = a.name.toLowerCase();
      if (k.indexOf("on") === 0 || ((k === "src" || k === "href" || k === "xlink:href") && /^\s*(javascript|vbscript|data:text)/i.test(a.value))) n.removeAttribute(a.name);
    });
  });
  return Array.prototype.slice.call(body.childNodes);
}
function setHTML(el, h){
  if (!el) return;
  var ns = Array.isArray(h) ? h.map(function(n){ return n.cloneNode(true); }) : safeNodes(h == null ? "" : String(h));
  el.replaceChildren.apply(el, ns);
}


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
  v:3, coins:1500, gems:0,
  owned:{ dog:true }, active:"dog", cos:{ dog:freshCos() }, bought:{},
  lv:{ dog:{ lv:1, exp:0 } }, ach:{},
  /* 기록은 지금 있는 5종만 둔다. 삭제한 게임의 키를 남겨 두면
     랭킹 합계에 영원히 0이 끼어들고, 다시 만들 생각이 있는 것처럼 보인다. */
  /* 기록은 지금 있는 4게임만 둔다 */
  best:{ dalyeo:0, neomeo:0, meogeo:0, mujjil:0 },
  looks:[null,null,null],          /* 저장한 코디 3개 */
  day:{ d:0, sc:0 }, relay:0, top:{}, week:{ w:0, items:[] },   /* 오늘의 도전 · 이어달리기 최고 · 가 본 단계 · 주간 미션 */
  mv:4, m0:{}, fm:{}, g0:false,   /* fm: 친구별 메달판 { 친구: { 게임: 1~3 } } · 메달 기준 버전 · 달려달려 옛 기준(120,000점) 금메달 */
  missions:{ date:"", day:0, items:[] },
  stats:{ plays:0, bestCombo:0, coinsTotal:0, bestFloors:0 },
  set:{ bgm:70, mute:false },
  admin:{ on:false, stage:0, god:false }
};
/* 관리자 도구는 주소 뒤에 ?dev=1 이 있을 때만 보이고 켜진다 */
var DEV = /[?&]dev=1(&|$)/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   /* 배포본에선 항상 꺼짐 */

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
var MJ_UNIT = 5;
var MEDAL_V2 = { mujjil:[100000,350000,500000], neomeo:[3000,10000,12000], dalyeo:[6000,30000,250000] };   /* 1.0.23 전 메달 기준 */
var MEDAL_V1 = { mujjil:[30000,200000,500000], meogeo:[8000,20000,40000] };   /* 12/27 전 메달 기준 */
/* 저장본 o를 검증해 새 상태를 만든다. 모르는 키·틀린 형식은 기본값으로 */
function sanitize(o){
  var d = {
    v:3, coins:1500, gems:0, owned:{ dog:true }, active:"dog", cos:{}, bought:{}, lv:{}, ach:{},
    best:{}, looks:[null,null,null], day:{ d:0, sc:0 }, relay:0, top:{}, week:{ w:0, items:[] }, mv:4, m0:{}, fm:{}, g0:false, missions:{ date:"", day:0, items:[] },
    stats:{ plays:0, bestCombo:0, coinsTotal:0, bestFloors:0 },
    seen:{}, set:{ bgm:70, mute:false }, admin:{ on:false, stage:0, god:false }
  };
  if (!isObj(o)) o = {};
  if (own(o,"coins")) d.coins = num(o.coins, 0, MAXN, 1500);
  if (own(o,"gems"))  d.gems  = num(o.gems, 0, MAXN, 0);
  Chars.CHARS.forEach(function(c){
    var id = c.id;
    if (isObj(o.owned) && own(o.owned, id) && o.owned[id] === true) d.owned[id] = true;
    if (isObj(o.lv) && own(o.lv, id) && isObj(o.lv[id]))
      d.lv[id] = { lv:num(o.lv[id].lv, 1, LV_OLD, 1), exp:num(o.lv[id].exp, 0, 1e6, 0) };
    if (isObj(o.cos) && own(o.cos, id) && d.owned[id]) d.cos[id] = cleanCos(o.cos[id]);
  });
  d.owned.dog = true;
  if (typeof o.active === "string" && own(d.owned, o.active)) d.active = o.active;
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
    if (isObj(o.seen) && own(o.seen, g.key) && o.seen[g.key] === true) d.seen[g.key] = true;
    d.best[g.key] = isObj(o.best) && own(o.best, g.key) ? num(o.best[g.key], 0, MAXN, 0) : 0;
  });
  d.g0 = own(o,"mv") ? o.g0 === true : d.best.dalyeo >= 120000;
  /* 메달 기준을 바꾸기 전(mv 2 미만) 기록은 옛 기준으로 딴 메달을 남겨 둔다 */
  Games.list.forEach(function(g){
    var mk = g.key, got = function(T){ return own(T, mk) ? T[mk].filter(function(p){ return d.best[mk] >= p; }).length : 0; };
    var n = (o.mv === 2 || o.mv === 3 || o.mv === 4) ? (isObj(o.m0) && own(o.m0, mk) ? Math.floor(num(o.m0[mk], 0, 3, 0)) : 0) : got(MEDAL_V1);
    d.m0[mk] = o.mv === 3 || o.mv === 4 ? n : Math.max(n, got(MEDAL_V2));
  });
  /* 무찔무찔 점수 단위를 1/5로 줄임(mv 4) — 옛 기록은 한 번만 새 단위로 옮긴다. 메달 기준·코인도 1/5이라 그대로 유지 */
  if (o.mv !== 4) d.best.mujjil = Math.floor(d.best.mujjil / MJ_UNIT);
  if (Array.isArray(o.looks)) d.looks = [0,1,2].map(function(i){ return isObj(o.looks[i]) ? cleanCos(o.looks[i]) : null; });
  if (isObj(o.day)) d.day = { d:Math.floor(num(o.day.d, 0, 99991231, 0)), sc:Math.floor(num(o.day.sc, 0, MAXN, 0)) };
  if (own(o,"relay")) d.relay = Math.floor(num(o.relay, 0, MAXN, 0));
  if (isObj(o.top)) Games.list.forEach(function(g){ if (own(o.top, g.key)) d.top[g.key] = Math.floor(num(o.top[g.key], 0, 5, 0)); });
  if (isObj(o.week) && Array.isArray(o.week.items)){
    d.week.w = Math.floor(num(o.week.w, 0, 99991231, 0));
    o.week.items.slice(0, 3).forEach(function(m){
      var p = isObj(m) && typeof m.id === "string" && weekDef(m.id);
      if (p && !d.week.items.some(function(x){ return x.id === p.id; })) d.week.items.push({ id:p.id, prog:num(m.prog, 0, p.target, 0), done:m.done === true });
    });
    if (d.week.items.length !== 3) d.week.items = [];
  }
  if (isObj(o.fm)) Chars.CHARS.forEach(function(c){
    var f = own(o.fm, c.id) && o.fm[c.id]; if (!isObj(f) || !d.owned[c.id]) return;
    Games.list.forEach(function(g){ var n = own(f, g.key) ? Math.floor(num(f[g.key], 0, 3, 0)) : 0; if (n) (d.fm[c.id] = d.fm[c.id] || {})[g.key] = n; });
  });
  if (isObj(o.stats)) for (var k in d.stats) if (own(o.stats, k)) d.stats[k] = num(o.stats[k], 0, MAXN, 0);
  if (isObj(o.set)){
    if (own(o.set,"bgm")) d.set.bgm = num(o.set.bgm, 0, 100, 70);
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
  var o = null, ok = function(x){ return isObj(x) && x.v ? x : null; };
  try{ o = ok(safeParse(localStorage.getItem("mgh_save") || "")); }catch(e){ o = null; }
  /* 저장본이 깨졌으면 지난번에 잘 열렸던 저장본으로 */
  try{
    if (o) localStorage.setItem("mgh_save_bak", JSON.stringify(o));
    else o = ok(safeParse(localStorage.getItem("mgh_save_bak") || ""));
  }catch(e){}
  S = sanitize(o);
}
/* 내 기록 백업 (정보 창에서 쓴다). 불러온 내용은 저장본과 똑같이 sanitize로 걸러 낸다 */
var BAK_MAX = 300000;
window.MiniSave = {
  max: BAK_MAX,
  text: function(){ return JSON.stringify({ app:"mini27", v:1, date:today(), data:S }); },
  load: function(text){
    var o = null;
    try{ if (typeof text === "string" && text.length <= BAK_MAX) o = safeParse(text.replace(/^\uFEFF/, "")); }catch(e){}
    if (!isObj(o) || o.app !== "mini27" || !isObj(o.data) || !o.data.v){ toast("미니27 백업 파일이 아니에요", true); return; }
    var d = sanitize(o.data), n = Object.keys(d.owned).length;
    ask("백업을 불러올까요?", "지금 기록이 백업한 기록으로 바뀌어요.\n백업: 친구 " + n + "명 · 코인 " + d.coins.toLocaleString() + " · 보석 " + d.gems.toLocaleString(), "불러오기", "취소", true).then(function(yes){
      if (!yes) return;
      S = d; ensureMissions(); save(); flush();
      Snd.refresh(); paintMute(); cur = ""; hist = []; go("lobby", false); refreshAll();
      toast("백업을 불러왔어요");
    });
  }
};
var saveT = 0, wiped = false, saveWarned = false;
function save(){ clearTimeout(saveT); saveT = setTimeout(flush, 350); }
/* 미뤄 둔 저장을 지금 끝낸다 — 판이 끝난 직후 앱을 닫아도 보상·기록이 남게 */
function flush(){
  if (!saveT || wiped) return;
  clearTimeout(saveT); saveT = 0;
  try{ localStorage.setItem("mgh_save", JSON.stringify(S)); saveWarned = false; }
  catch(e){ if (!saveWarned){ saveWarned = true; toast("기록을 저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요", true); } }
}
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", function(){ if (document.hidden) flush(); });
function activeChar(){ return Chars.byId(S.active); }
function activeCos(){ S.cos[S.active] = fixCos(S.cos[S.active]); return S.cos[S.active]; }
function lvOf(id){ if (!own(S.lv, id)) S.lv[id] = { lv:1, exp:0 }; return S.lv[id]; }
function expNeed(lv){ return 150*lv; }
var LV_MAX = 30, LV_OLD = 99;   /* 30까지만 오른다. 예전에 30을 넘긴 레벨(최대 99)은 읽을 때 그대로 둔다 */
function expPct(L){ return L.lv >= LV_MAX ? 100 : Math.round(Math.min(1, L.exp/expNeed(L.lv))*100); }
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
  var resting = false, ac = null, sfxG = null, bgmG = null, comp = null, bgmLP = null, anSfx = null, anBgm = null;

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
    if (ac && ac.state === "suspended" && !document.hidden && !resting && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)){ try{ ac.resume(); }catch(e){} }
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
    rest:   function(){ resting = true; if (ac && ac.state === "running"){ try{ ac.suspend(); }catch(e){} } },   /* 화면을 떠나면 소리를 멈춘다 */
    wake:   function(){ resting = false; if (ac) ctx(); },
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

/* 친구 랭킹·로그인은 쓰지 않아 걷어냈다(12/17 테스트). 기록은 이 기기에만 저장한다. */

/* ───────── 토스트 ───────── */
var toastT = 0, toastQ = [];
/* 한꺼번에 온 알림(미션·업적·레벨 업)은 차례로 보여 준다 */
var toastBag = null, toastTop = false;
function toast(msg, urgent){
  var t = $("#toast");
  if (urgent){ clearTimeout(toastT); toastT = 0; }          /* 꼭 봐야 하는 안내는 바로 */
  else if (toastBag){ toastBag.push(msg); return; }         /* 판이 끝날 때 온 알림은 결과 카드에 모은다 */
  toastTop = toastT ? toastTop : !!urgent;
  if (toastT){ if (t.textContent !== msg && toastQ.indexOf(msg) < 0 && toastQ.length < 6) toastQ.push(msg); return; }
  t.textContent = msg; t.hidden = false;
  toastT = setTimeout(function(){ toastT = 0; t.hidden = true; if (toastQ.length) toast(toastQ.shift()); }, urgent ? 4000 : msg.length > 60 ? 7000 : 1700);
}

function starsHTML(n){
  var s = "";
  for (var i=0;i<5;i++) s += '<img class="star" src="img/ui_star'+(i<n?'':'0')+'.webp" alt="" aria-hidden="true">';
  return s;
}

/* ───────── 화면 전환 ───────── */
var cur = "", hist = [];
function go(name, push){
  if (name === cur) return;
  if (cur === "game") stopGame();
  if (name !== "costume") tryOn = null;
  if (name === "game"){ clearTimeout(toastT); toastT = 0; toastQ = []; $("#toast").hidden = true; }   /* 남은 알림이 판을 가리지 않게 */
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
function ask(title, text, yes, no, bad){
  if (askDone) askDone(false);
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = text || "";
  $("#modalText").hidden = !text; $("#modalPic").hidden = true; $("#modalPic").replaceChildren();
  $("#modalYes").textContent = yes || "확인";
  $("#modalNo").hidden = !no;
  $(".modalBox").classList.toggle("bad", !!bad);
  $("#modalYes").classList.toggle("primary", !bad);
  $("#modalNo").classList.toggle("primary", !!bad);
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
  setPause(true); askQuit(then);
}
/* 브라우저는 첫 손가락이 닿기 전엔 소리를 안 내 준다. 그 순간에 로비 곡을 건다. */
document.addEventListener("pointerdown", function(){ Snd.wake(); }, { passive:true });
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
/* 상단 바 숫자 — 10만부터는 줄여 써서 바가 넘치지 않게 */
function short(n){
  if (n < (window.innerWidth <= 380 ? 1e4 : 1e5)) return n.toLocaleString();
  var u = n < 1e8 ? 1e4 : 1e8, v = n / u;
  return (v < 100 ? Math.floor(v*10)/10 : Math.floor(v)).toLocaleString() + (u === 1e4 ? "만" : "억");
}
function refreshAll(){
  $("#coinN").textContent = short(S.coins); $("#coinN").parentNode.setAttribute("aria-label", "코인 " + S.coins.toLocaleString());
  $("#gemN").textContent  = short(S.gems);  $("#gemN").parentNode.setAttribute("aria-label", "보석 " + S.gems.toLocaleString());
  $("#meLv").textContent  = "Lv." + lvOf(S.active).lv;
  Chars.paint($("#meAvatar"), activeChar(), activeCos(), { scale:.82, shadow:false, bg:false });
  fitTop();
  if (cur === "lobby") renderLobby();
}

/* 위쪽 줄이 꽉 차면 Lv 글씨를 숨겨요 (숫자가 잘려 보이지 않게) */
function fitTop(){
  var t = $("#topbar"); if (!t) return;
  t.classList.remove("tight");
  if (t.scrollWidth > t.clientWidth + 1) t.classList.add("tight");
}
window.addEventListener("resize", fitTop);

/* 등급 글씨 — 밝은 바탕(일반·희귀·전설)은 진갈색이라야 읽힌다 */
function rarInk(k){ return k === "E" ? "#fff" : "#2f231b"; }

/* ───────── 로비 ───────── */
function renderLobby(){
  var c = activeChar(), L = lvOf(c.id);
  $("#heroCharName").textContent = titled(c); $(".lbInfo").dataset.frame = frameOf(c.id);
  var r = $("#heroCharRar"); r.textContent = c.rar.name; r.style.background = c.rar.color; r.style.color = rarInk(c.r);
  setHTML($("#heroStars"), starsHTML(STAR_BY_R[c.r]));
  $("#heroExp").style.width = expPct(L) + "%";
  $("#heroExpTxt").textContent = "Lv." + L.lv + " · " + (L.lv >= LV_MAX ? "최고 레벨" : L.exp + " / " + expNeed(L.lv));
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
  renderModes();
  var host = $("#gameList"); setHTML(host, "");
  Games.list.forEach(function(gm, i){
    var b = document.createElement("button");
    b.className = "gameCard";
    setHTML(b, '<div class="no" style="background:'+gm.color+'"><img src="img/g_'+gm.key+'.webp" alt="" aria-hidden="true"></div>' +
      '<div class="gm"><strong></strong><span></span>' +
        '<div class="meta2"><span class="diff">'+starsHTML(gm.diff).replace(/star"/g,'star" style="width:12px;height:12px"')+'</span>' +
        '<span class="rw"><i class="ic coin"></i>'+coinDiv(gm.key)+'점마다 코인 1개</span></div></div>' +
      '<div class="best"></div>');
    var gi = b.querySelector(".no img"); gi.onerror = function(){ gi.replaceWith(document.createTextNode("0" + (i+1))); };
    b.querySelector("strong").textContent = gm.name;
    b.querySelector("span").textContent = gm.desc;
    setHTML(b.querySelector(".best"), medalImg(medalOf(gm.key)) + "<span></span>");
    b.querySelector(".best span").textContent = "최고 " + (S.best[gm.key]||0).toLocaleString();
    b.addEventListener("click", function(){ startGame(gm.key); });
    host.appendChild(b);
  });
}


/* ───────── 오늘의 도전 · 이어달리기 · 단계 연습 ─────────
   G.mode: "" 보통 / "daily" / "relay" / "practice". 보통 판만 게임별 최고 기록·메달에 들어간다 */
var DAY_RULE = [
  { id:"one",    t:"하트 1개 · 점수 2배",       f:function(g){ g.hearts = 1; g.mult = g.baseMult = g.baseMult*2; } },
  { id:"fever",  t:"피버가 2배 빨리 와요",       f:function(g){ g.ab.fRate = (g.ab.fRate || 1)*2; } },
  { id:"stage3", t:"3단계부터 시작",             f:function(g){ g._enter(2); } },
  { id:"shield", t:"보호막 2개로 시작",          f:function(g){ g.shield += 2; } }
];
/* 날짜(20261230)만으로 정해서 같은 날에는 누구나 같은 도전을 한다 */
function rngOf(seed){ return function(){ seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pickOf(r, list){ return list[Math.floor(r()*list.length)]; }
function dayPlan(n){ var r = rngOf(n); r(); return { game:pickOf(r, Games.list), char:pickOf(r, Chars.CHARS), rule:pickOf(r, DAY_RULE), r:r }; }
function ymd(d){ return d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate(); }
/* 저장된 날이 오늘이거나 내일이면(기기 날짜를 하루 되돌린 경우) 이미 한 것으로 본다 */
function dayDone(){ var t = new Date(); t.setDate(t.getDate()+1); return S.day.d >= todayN() && S.day.d <= ymd(t); }
function dayText(){ var p = dayPlan(todayN()); return p.game.name + " · " + p.char.n + "\n" + p.rule.t; }
function openDaily(){
  if (dayDone()){ toast("오늘의 도전은 끝났어요. 내일 새로 열려요"); return; }
  ask("오늘의 도전", dayText() + "\n하루에 한 판만 할 수 있어요.", "시작", "취소").then(function(ok){
    if (!ok || dayDone()) return;
    var p = dayPlan(todayN());
    S.day = { d:todayN(), sc:0 }; save(); flush();
    startGame(p.game.key, { mode:"daily", char:p.char.id, rule:p.rule, r:p.r });
  });
}
var UIMG = {};                   /* 캔버스에 그리는 게임 아이콘·메달. 미리 불러 둔다 */
["g_mujjil","g_meogeo","g_neomeo","g_dalyeo","md_1","md_2","md_3"].forEach(function(k){ var i = new Image(); i.src = "img/" + k + ".webp"; UIMG[k] = i; });
function uimg(k){ var i = UIMG[k]; return i && i.complete && i.naturalWidth ? i : null; }
/* 이어달리기 — 게임마다 점수 크기가 달라서 코인 기준으로 맞춘 점수를 쓴다 */
var LEG = 35, RL = null, RL_DIV = 45;
function openRelay(){
  var L = Games.list.map(function(g){ return g.key; });
  for (var i=L.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)), t = L[i]; L[i] = L[j]; L[j] = t; }
  startGame(L[0], { mode:"relay", order:L });
}
function relayAdd(){ RL.score += (G.score - RL.last) * RL_DIV / coinDiv(G.key); RL.last = G.score; }
function relayTick(dt){
  relayAdd(); RL.t += dt;
  if (RL.t < LEG || G.over || G.choosing || G.banner > 0) return;
  var o = G; RL.n++; RL.t = 0; RL.last = 0; RL.wait = 1.2;
  if (RL.n === 20) RL.cap = Math.floor(RL.score);   /* 다섯 바퀴부터는 기록용 — 무한 모드처럼 코인은 여기까지 */
  var key = RL.order[RL.n % RL.order.length], def = Games.list.filter(function(g){ return g.key === key; })[0], g = def.make(o.char);
  ["mult","baseMult","ab","shield","revive","fever","feverT","feverMax","feverN","cos","mode","opt","combo","bestCombo","stars"].forEach(function(k){ g[k] = o[k]; });
  g.def = def;
  var lap = Math.floor(RL.n / RL.order.length); if (lap > 0) g._enter(Math.min(lap, 4));
  g.hearts = o.hearts; g.time = o.time;
  if (RL.healed) g.ab = Object.assign({}, g.ab, { heal:null });
  G = g; prevHearts = G.hearts; prevStars = G.stars; prevCombo = G.combo; comboPop = comboBig = bonusT = 0;
  Snd.musicFor(key); showHow(key);
}
function drawRelay(){            /* 다음 게임으로 넘어가는 1.2초 */
  ctx.fillStyle = "rgba(255,248,236,.8)"; ctx.fillRect(0,FY,LW,FH);
  var im = uimg("g_" + G.key), y = FY + FH/2;
  if (im) U.dBox(ctx, im, LW/2, y-50, 110);
  U.ctext(ctx, G.def.name, LW/2, y+44, 34, G.def.color, OUT);
}
/* 둘이 대결 — 폰 하나로 한 판씩. 같은 캐릭터·같은 무기, 레벨 영향 없음. 보상·기록에는 넣지 않는다 */
var DU = null;
function openDuel(){
  ask("둘이 대결", "폰 하나로 한 판씩 번갈아 해요.\n같은 친구로 하고, 점수가 높은 쪽이 이겨요.", "닫기");
  $("#modalYes").classList.remove("primary");
  var bx = $("#modalPic"); bx.hidden = false; setHTML(bx, '<div class="duPick"></div>');
  Games.list.forEach(function(g){
    var b = document.createElement("button");
    setHTML(b, '<img src="img/g_' + g.key + '.webp" alt="" aria-hidden="true"><b></b>'); b.querySelector("b").textContent = g.name;
    b.addEventListener("click", function(){ if (askDone) askDone(false); DU = { win:[0,0] }; duelGo(g.key); });
    bx.firstChild.appendChild(b);
  });
}
function duelGo(key){ DU = { key:key, seed:Math.floor(Math.random()*1e9), char:S.active, sc:[], cb:[], win:DU.win }; duelTurn(); }
function duelTurn(){
  var n = DU.sc.length;
  ask((n+1) + "번 차례", n ? "1번 점수는 " + DU.sc[0].toLocaleString() + "점이에요.\n2번에게 폰을 넘겨 주세요." : Games.list.filter(function(g){ return g.key === DU.key; })[0].name, "시작", "그만하기").then(function(ok){
    if (ok){ startGame(DU.key, { mode:"duel", char:DU.char, r:rngOf(DU.seed) }); return; }
    if (!n){ go("pick", false); return; }
    ask("대결을 그만할까요?", "이번 대결 점수는 남지 않아요.", "그만하기", "계속하기", true).then(function(q){ if (q) go("pick", false); else duelTurn(); });
  });
}
function duelEnd(g){
  DU.sc.push(Math.max(0, Math.floor(g.score) || 0)); DU.cb.push(g.bestCombo);
  stopGame(); clearRun(); resultAt = Date.now();
  if (DU.sc.length < 2){ go("pick", false); duelTurn(); return; }
  var a = DU.sc[0], b = DU.sc[1], w = a === b ? -1 : a > b ? 0 : 1;
  if (w >= 0) DU.win[w]++;
  $("#resultTitle").textContent = w < 0 ? "비겼어요!" : (w+1) + "번 승리!";
  $("#resScore").textContent = Math.max(a, b).toLocaleString();
  Chars.paint($("#resultChar"), g.char, g.cos, { scale:1.2 });
  setHTML($("#resRows"), [["1번", a.toLocaleString() + "점"], ["2번", b.toLocaleString() + "점"], ["1번 콤보", DU.cb[0] + " 콤보"], ["2번 콤보", DU.cb[1] + " 콤보"]].map(function(r, i){
    return '<div class="resRow' + (i === w ? " hl" : "") + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join(""));
  setHTML($("#resGot"), "<span></span>"); $("#resGot").hidden = false; $("#resGot span").textContent = g.def.name + " · 지금까지 " + DU.win[0] + " : " + DU.win[1];
  $("#btnRetry").hidden = false; $("#btnRetry").textContent = "한 판 더";
  $("#btnCard").hidden = $("#btnShare").hidden = $("#resRewards").hidden = true;
  lastGameKey = g.key;
  go("result"); resultAt = Date.now();
}
function modeName(m){ return m === "daily" ? "오늘의 도전" : m === "relay" ? "이어달리기" : m === "practice" ? "단계 연습" : ""; }
function topStage(k){ return Math.max(1, Math.min(5, S.top[k] || 0), Math.min(5, medalOf(k) + 1)); }
var pracOpen = false;
function renderModes(){
  var dn = dayDone(), p = dayPlan(todayN());
  setHTML($("#modeRow"), '<button class="modeCard" id="mdDay"><b>오늘의 도전</b><span></span><i></i></button><button class="modeCard" id="mdRelay"><b>이어달리기</b><span>' + LEG + '초씩 4게임</span><i></i></button><button class="modeCard wide" id="mdDuel"><b>둘이 대결</b><span>폰 하나로 한 판씩</span></button>');
  $("#mdDuel").addEventListener("click", openDuel);
  $("#mdDay").classList.toggle("done", dn);
  $("#mdDay span").textContent = p.game.name + " · " + p.char.n;
  $("#mdDay i").textContent = dn ? S.day.sc.toLocaleString() + "점" : p.rule.t;
  $("#mdRelay i").textContent = "최고 " + S.relay.toLocaleString();
  $("#mdDay").addEventListener("click", openDaily); $("#mdRelay").addEventListener("click", openRelay);
  var bx = $("#pracBox"); bx.hidden = !pracOpen; $("#btnPrac").setAttribute("aria-expanded", pracOpen ? "true" : "false");
  setHTML(bx, "");
  Games.list.forEach(function(g){
    var el = document.createElement("div"); el.className = "pracRow";
    setHTML(el, '<b></b>' + [1,2,3,4,5].map(function(n){ return '<button data-n="' + n + '" aria-label="' + g.name + ' ' + n + '단계 연습"' + (n > topStage(g.key) ? " disabled" : "") + '>' + n + '</button>'; }).join(""));
    el.querySelector("b").textContent = g.name;
    el.querySelectorAll("button").forEach(function(b){ b.addEventListener("click", function(){ startGame(g.key, { mode:"practice", stage:+b.dataset.n - 1 }); }); });
    bx.appendChild(el);
  });
}
$("#btnPrac").addEventListener("click", function(){ pracOpen = !pracOpen; renderModes(); if (pracOpen) $("#pracBox").scrollIntoView({ block:"center" }); });

/* ───────── 친구 레벨 선물 ───────── Lv.10 칭호 · Lv.20 은 테두리 · Lv.30 금 테두리와 새 칭호 */
var TITLE = { rat:["재빠른","번개"], ox:["든든한","천하장사"], tiger:["용감한","숲의 왕"], rabbit:["깡총깡총","달나라"], dragon:["신비한","하늘의 왕"], snake:["슬기로운","지혜로운"],
  horse:["씩씩한","바람 같은"], sheep:["포근한","구름 같은"], monkey:["장난꾸러기","재주꾼"], chicken:["부지런한","새벽의"], dog:["다정한","최고의 단짝"], pig:["느긋한","행운의"] };
function giftText(c, lv){ return lv === 10 ? "칭호 ‘" + TITLE[c.id][0] + "’" : lv === 20 ? "은 테두리" : "금 테두리 · 칭호 ‘" + TITLE[c.id][1] + "’"; }
function titled(c){ var lv = lvOf(c.id).lv; return (lv >= 30 ? TITLE[c.id][1] + " " : lv >= 10 ? TITLE[c.id][0] + " " : "") + c.n; }
function frameOf(id){ var lv = lvOf(id).lv; return lv >= 30 ? "gold" : lv >= 20 ? "silver" : ""; }

/* ───────── 주간 미션 ───────── 월요일마다 3개. 보상은 보석 */
var WEEK_POOL = [
  { id:"w_plays",  t:"미니게임 25번 하기",     target:25,    gem:15, kind:"plays" },
  { id:"w_coins",  t:"코인 20,000 모으기",     target:20000, gem:15, kind:"coins" },
  { id:"w_combo",  t:"40콤보 달성하기",        target:40,    gem:15, kind:"combo" },
  { id:"w_fever",  t:"피버 30번 켜기",         target:30,    gem:15, kind:"fever" },
  { id:"w_daily",  t:"오늘의 도전 4번 하기",   target:4,     gem:20, kind:"daily" },
  { id:"w_relay",  t:"이어달리기 5번 하기",    target:5,     gem:20, kind:"relay" },
  { id:"w_end",    t:"무한 모드 5번 가기",     target:5,     gem:20, kind:"endless" },
  { id:"w_all",    t:"오늘의 미션 10개 끝내기", target:10,   gem:20, kind:"mission" }
];
function weekN(add){ var d = new Date(); d.setDate(d.getDate() - (d.getDay()+6)%7 + (add || 0)); return ymd(d); }
function ensureWeek(){
  var w = weekN(); if (S.week.items.length && S.week.w >= w && S.week.w <= weekN(7)) return;
  var r = rngOf(w), pool = WEEK_POOL.slice(), it = [];
  while (it.length < 3) it.push({ id:pool.splice(Math.floor(r()*pool.length), 1)[0].id, prog:0, done:false });
  S.week = { w:w, items:it }; save();
}
function weekDef(id){ return WEEK_POOL.filter(function(x){ return x.id === id; })[0]; }

/* ───────── 기록 카드 이미지 ───────── */
var lastCard = null;
function drawCard(cb){
  var c = document.createElement("canvas"), W = 1080, H = 1350, o = lastCard; c.width = W; c.height = H;
  var x = c.getContext("2d"), bg = new Image();
  bg.onload = function(){ paint(true); }; bg.onerror = function(){ paint(false); };
  bg.src = "img/bg_meadow.webp";
  function t(s, y, size, fill, line){
    x.font = "bold " + size + 'px NotoKR,GameSym,GameEmoji,system-ui,sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    while (x.measureText(s).width > W-150 && size > 24){ size -= 4; x.font = "bold " + size + 'px NotoKR,GameSym,GameEmoji,system-ui,sans-serif'; }
    if (line){ x.lineWidth = line; x.strokeStyle = OUT; x.strokeText(s, W/2, y); }
    x.fillStyle = fill; x.fillText(s, W/2, y);
  }
  function paint(ok){
    x.fillStyle = "#fff8ec"; x.fillRect(0,0,W,H);
    x.save(); U.rr(x, 40, 40, W-80, 800, 56); x.clip(); x.fillStyle = "#bfe6f2"; x.fillRect(40,40,W-80,800);
    if (ok){ var k = Math.max((W-80)/bg.naturalWidth, 800/bg.naturalHeight), w = bg.naturalWidth*k, h = bg.naturalHeight*k; x.drawImage(bg, W/2-w/2, 840-h, w, h); }
    x.restore();
    x.lineWidth = o.frame ? 18 : 10; x.strokeStyle = o.frame === "gold" ? "#E8A200" : o.frame === "silver" ? "#9FB0C2" : OUT; U.rr(x, 40, 40, W-80, 800, 56); x.stroke();
    t("미니27", 130, 84, "#fff", 18); t(o.title, 225, 52, "#ffd45e", 13);
    var p = document.createElement("canvas"); p.width = p.height = 540;
    Chars.paint(p, o.c, o.cos, { scale:1.45 }); x.drawImage(p, W/2-270, 262, 540, 540);
    t(o.name, 905, 50, OUT); t(o.score.toLocaleString() + "점", 1020, 124, "#ffd45e", 20);
    t(o.line, 1140, 42, "#6b5c50"); t(o.date + " · mini-2026.github.io/mini27", 1255, 32, "#6b5c50");
    var m = o.medal && uimg("md_" + (4-o.medal)); if (m) U.dBox(x, m, W-160, 170, 170);
    cb(c);
  }
}
function b64(blob, cb){ var r = new FileReader(); r.onload = function(){ cb(String(r.result).split(",")[1] || ""); }; r.readAsDataURL(blob); }
$("#btnCard").addEventListener("click", function(){
  var bt = this; if (!lastCard || bt.disabled) return;
  bt.disabled = true; bt.textContent = "만드는 중";
  drawCard(function(c){ c.toBlob(function(blob){
    bt.disabled = false; bt.textContent = "기록 카드";
    if (cur !== "result") return;
    if (!blob){ toast("이미지를 만들지 못했어요"); return; }
    var name = "mini27-" + todayN() + ".png", app = window.Bridge && Bridge.saveImage, file = null;
    try{ file = new File([blob], name, { type:"image/png" }); }catch(e){}
    var share = !app && file && navigator.canShare && navigator.canShare({ files:[file] });
    ask("기록 카드", "", share ? "공유" : "저장", "닫기").then(function(ok){
      if (!ok) return;
      if (app){ b64(blob, function(s){ Bridge.saveImage(s); }); return; }
      if (share){ navigator.share({ files:[file] }).catch(function(){}); return; }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 10000);
    });
    c.className = "cardPrev"; $("#modalPic").replaceChildren(c); $("#modalPic").hidden = false;
  }, "image/png"); });
});
window.onImageSaved = function(ok){ toast(ok ? "기록 카드를 저장했어요" : "이미지를 저장하지 못했어요", !ok); };

/* ───────── 도감 ───────── */
var dexFilter = "all", dexQuery = "";
function renderDex(){
  setHTML($("#dexTabs"), [["all","전체"],["N","일반"],["R","희귀"],["E","에픽"],["L","전설"]].map(function(t){
    return '<button data-f="'+t[0]+'" aria-pressed="'+(t[0]===dexFilter)+'">'+t[1]+'</button>';
  }).join(""));
  $$("#dexTabs button").forEach(function(b){
    b.addEventListener("click", function(){ dexFilter = b.dataset.f; renderDex(); });
  });

  var host = $("#dex"); setHTML(host, "");
  var shown = 0;
  var rank = function(c){ return S.active === c.id ? 0 : S.owned[c.id] ? 1 : 2; };
  Chars.CHARS.slice().sort(function(a,b){ return rank(a) - rank(b); }).forEach(function(c){
    var have = !!S.owned[c.id];
    if (dexFilter !== "all" && c.r !== dexFilter) return;
    if (dexQuery && have && c.n.indexOf(dexQuery) < 0) return;
    if (dexQuery && !have) return;
    shown++;
    var L = lvOf(c.id);
    var cell = document.createElement("button");
    cell.className = "dexCell r-" + c.r + (have ? "" : " locked") + (S.active===c.id ? " on" : "");
    setHTML(cell, (have ? '<div class="dexLv">Lv.'+L.lv+'</div>' : '') +
      (S.active===c.id ? '<div class="dexUse">사용 중</div>' : '') +
      '<canvas width="96" height="84"></canvas>' +
      '<div class="dexName"></div>' +
      '<div class="dexStars">'+(have ? starsHTML(STAR_BY_R[c.r]) : '')+'</div>' +
      '<div class="dexRar"></div>');
    cell.querySelector(".dexName").textContent = have ? c.n : "???";
    if (have) cell.dataset.frame = frameOf(c.id);
    cell.querySelector(".dexRar").textContent = c.rar.name;
    Chars.paintStage(cell.querySelector("canvas"), c, have && S.cos[c.id] ? S.cos[c.id] : freshCos(),
      { scale:1.18, mini:true, silhouette:!have, sparkle:false, float:false });
    cell.addEventListener("click", function(){
      if (!have){ toast(c.rar.name + " 캐릭터예요. 뽑기에서 만나보세요"); return; }
      detailId = c.id; go("detail");
    });
    host.appendChild(cell);
  });
  if (!shown) setHTML(host, '<p class="note" style="grid-column:1/-1">해당하는 캐릭터가 없어요.</p>');
  $("#dexCount").textContent = ownedCount() + " / " + Chars.CHARS.length;
}
$("#dexSearch").addEventListener("input", function(e){ dexQuery = e.target.value.trim(); renderDex(); });

/* ───────── 캐릭터 상세 ───────── */
var detailId = "dog";
function renderDetail(){
  var c = Chars.byId(detailId), L = lvOf(c.id);
  S.cos[c.id] = fixCos(S.cos[c.id]);
  $("#detName").textContent = titled(c);
  $("#detStage").dataset.frame = frameOf(c.id);
  setHTML($("#detGift"), [10,20,30].map(function(n){ return '<div class="gift' + (L.lv >= n ? " on" : "") + '"><b>Lv.' + n + '</b><span></span></div>'; }).join(""));
  $$("#detGift span").forEach(function(e, i){ e.textContent = giftText(c, (i+1)*10); });
  $("#detStage").className = "detStage r-" + c.r;
  $("#detRar").textContent = c.rar.name;
  $("#detLvTxt").textContent = "Lv." + L.lv;
  setHTML($("#detStars"), starsHTML(STAR_BY_R[c.r]));
  $("#detExp").style.width = expPct(L) + "%";
  $("#detExpTxt").textContent = L.lv >= LV_MAX ? "최고 레벨" : "경험치 " + L.exp + " / " + expNeed(L.lv);
  startStage();

  var m = totalMult(c);
  var rows = [
    ["점수 배율", "×" + m.toFixed(2),       (m-0.95)/0.7],
    ["이동 속도", "×" + c.ctl.toFixed(2),   (c.ctl-0.9)/0.3],
    ["레벨",      "Lv." + L.lv,             L.lv/30],
    ["등급",      c.rar.name,               {N:.25,R:.5,E:.75,L:1}[c.r]]
  ];
  setHTML($("#detStats"), rows.map(function(x){
    return '<div class="stat"><span class="lb">'+x[0]+'</span>' +
      '<span class="bar"><i style="width:'+Math.round(Math.max(.08,Math.min(1,x[2]))*100)+'%"></i></span>' +
      '<span class="vl">'+x[1]+'</span></div>';
  }).join("") + '<p class="statNote">이동 속도는 무찔무찔·받아받아에 적용돼요</p>');
  var ab = Chars.abil(c.id);
  setHTML($("#detAbil"), '<b>'+ab.t+'</b><span>'+ab.d+'</span>');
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
  setHTML($("#odds"), Object.keys(Chars.RARITY).map(function(k){
    var r = Chars.RARITY[k];
    return '<span style="background:'+r.color+';color:'+rarInk(k)+'">'+r.name+' '+r.odds+'%</span>';
  }).join(""));
  if (gachaLast) Chars.paint($("#gachaChar"), gachaLast, freshCos(), { scale:1.35 });
  else { gachaImg("idle"); if (!GCI.out){ GCI.out = new Image(); GCI.out.src = "img/gm_out.webp"; } }   /* 나오는 그림도 미리 받아 둔다 */
}
var gachaLast = null, GCI = {};
function gachaImg(k){
  var cv = $("#gachaChar"), im = GCI[k];
  if (!im){ im = GCI[k] = new Image(); im.onload = function(){ if (!gachaLast || k === "out") gachaImg(k); }; im.src = "img/gm_" + k + ".webp"; }
  if (!im.complete || !im.naturalWidth) return;
  if (cv._lw === undefined){ cv._lw = cv.width; cv._lh = cv.height; }
  var x = cv.getContext("2d"), W = cv._lw, H = cv._lh, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv._dpr !== dpr){ cv._dpr = dpr; cv.width = W*dpr; cv.height = H*dpr; }
  x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H); x.imageSmoothingEnabled = true;
  var s = W*0.98 / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth*s, h = im.naturalHeight*s;
  x.drawImage(im, (W-w)/2, (H-h)/2, w, h);
}
/* 받침에 맞춘 을/를 */
function eul(w){ var c = w.charCodeAt(w.length-1) - 0xAC00; return w + (c >= 0 && c < 11172 ? (c % 28 ? "을" : "를") : "을(를)"); }
function wallet(it){ return it.gem ? "gems" : "coins"; }
function priceHTML(it){ return '<i class="ic ' + (it.gem ? "gem" : "coin") + '"></i>' + it.p.toLocaleString(); }
function lackItem(it){ if (it.gem) toast("보석이 " + (it.p - S.gems) + "개 모자라요. 업적·신기록으로 받아요", true); else lack(it.p); }
function lack(need){ toast("코인이 " + (need - S.coins).toLocaleString() + "개 모자라요. 게임을 하면 모을 수 있어요", true); }
var GACHA1 = 500, GACHA10 = 4500, gachaAt = -9999;
function doGacha(times){
  if (Date.now() - gachaAt < 700 && Date.now() >= gachaAt) return;   /* 결과가 나오기 전에 잘못 두 번 눌러도 한 번만 */
  var cost = times === 10 ? GACHA10 : GACHA1;
  if (S.coins < cost){ lack(cost); return; }
  gachaAt = Date.now();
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
  gachaLast = show; gachaImg("out");
  var msg = times === 10
    ? ("10번 뽑기 완료! 새 친구 " + news + "명 · 최고 " + Chars.RARITY[bestR].name + (news < 10 ? " · 보석 +" + (10-news)*5 : ""))
    : (show.rar.name + " " + show.n + (news ? " — 새 친구!" : " · 중복이라 보석 +5"));
  /* 캡슐이 먼저 나오고, 누구인지는 친구가 보일 때 같이 알려 준다 */
  $("#gachaMsg").textContent = "캡슐이 나왔어요!";
  setTimeout(function(){
    if (gachaLast !== show) return;
    Chars.paint($("#gachaChar"), show, freshCos(), { scale:1.35 });
    $("#gachaMsg").textContent = msg;
  }, 700);
  Snd.get();
  save(); refreshAll(); checkAch();
  if (!$("#pickGrid").hidden) renderFriendPick();
}
$("#btnGacha").addEventListener("click", function(){ doGacha(1); });
$("#btnGacha10").addEventListener("click", function(){ doGacha(10); });
/* 보석 30으로 아직 없는 친구를 골라 데려온다 */
var PICK_R = { N:40, R:80, E:120, L:200 };   /* 등급별 보석 값 */
function renderFriendPick(){
  var host = $("#pickGrid"); setHTML(host, "");
  var left = Chars.CHARS.filter(function(c){ return !S.owned[c.id]; });
  if (!left.length){ setHTML(host, '<p class="pickNone">모든 친구를 모았어요</p>'); return; }
  left.sort(function(a,b){ return PICK_R[a.r] - PICK_R[b.r]; }).forEach(function(c){
    var b = document.createElement("button");
    b.className = "pickCell"; b.type = "button";
    setHTML(b, '<canvas width="64" height="64"></canvas><span></span><div class="pr"><i class="ic gem"></i>' + PICK_R[c.r] + '</div>');
    b.querySelector("span").textContent = c.n;
    b.setAttribute("aria-label", c.n + " 데려오기, 보석 " + PICK_R[c.r] + "개");
    Chars.paint(b.querySelector("canvas"), c, freshCos(), { scale:0.9 });
    b.addEventListener("click", function(){ pickChar(c); });
    host.appendChild(b);
  });
}
function pickChar(c){
  if (S.owned[c.id]) return;
  var gem = PICK_R[c.r];
  if (S.gems < gem){ toast("보석이 " + (gem - S.gems) + "개 모자라요. 업적·신기록으로 받아요", true); return; }
  ask(eul(c.n) + " 데려올까요?", "보석 " + gem + "개를 써요.", "데려오기", "취소").then(function(ok){
    if (!ok || S.owned[c.id] || S.gems < gem) return;
    S.gems -= gem; S.owned[c.id] = true; S.cos[c.id] = freshCos(); lvOf(c.id);
    gachaLast = c; Chars.paint($("#gachaChar"), c, freshCos(), { scale:1.35 });
    $("#gachaMsg").textContent = c.rar.name + " " + c.n + " — 새 친구!";
    save(); refreshAll(); checkAch(); renderFriendPick();
  });
}
$("#btnPick").addEventListener("click", function(){
  var g = $("#pickGrid"); g.hidden = !g.hidden; if (!g.hidden) renderFriendPick();
});

/* ───────── 치장 ───────── */
var cosSlot = "hat";
function cosTarget(){ return S.owned[detailId] ? detailId : S.active; }
/* 아직 안 산 치장을 누르면 먼저 입혀 본다. 화면을 나가면 벗는다 */
var tryOn = null;
function cosShown(){ var o = Object.assign({}, S.cos[cosTarget()] || freshCos()); if (tryOn) o[cosSlot] = tryOn.id; return o; }
$("#btnTry").addEventListener("click", function(){
  var it = tryOn, slot = cosSlot; if (!it) return;
  if (S[wallet(it)] < it.p){ lackItem(it); return; }
  buy(it, slot + ":" + it.id).then(function(ok){
    if (!ok) return;
    S.cos[cosTarget()][slot] = it.id; tryOn = null; save(); refreshAll(); renderCostume();
  });
});
/* 코디 — 지금 입은 조합을 3개까지 저장해 두고 한 번에 갈아입는다. 어느 친구에게나 입힐 수 있다 */
function lookWear(o){            /* 가지고 있는 치장만 입힌다 */
  var out = fixCos(Object.assign({}, o)), k;
  for (k in out){ var it = (Chars.COSTUMES[k] || []).filter(function(x){ return x.id === out[k]; })[0]; if (!it || (it.p > 0 && !S.bought[k + ":" + out[k]])) out[k] = freshCos()[k]; }
  return out;
}
function sameLook(a, b){ for (var k in freshCos()) if (a[k] !== b[k]) return false; return true; }
function renderLooks(host, c, mine){
  S.looks.forEach(function(lk, i){
    var el = document.createElement("div"), w = lk && lookWear(lk), on = lk && sameLook(w, mine), nm = "코디 " + (i+1);
    el.className = "cosCell lookCell" + (on ? " on" : "");
    setHTML(el, '<button class="lkWear"' + (lk ? "" : " disabled") + '><canvas width="180" height="180"></canvas><span class="nm">' + nm + '</span><span class="pr">' + (!lk ? "비어 있음" : on ? "착용 중" : "입기") + '</span></button><button class="lkSave" aria-label="' + nm + (lk ? " 바꾸기" : " 저장") + '">' + (lk ? "바꾸기" : "저장") + '</button>');
    if (lk) Chars.paint(el.querySelector("canvas"), c, w, { scale:.95 });
    el.querySelector(".lkWear").addEventListener("click", function(){ S.cos[c.id] = lookWear(lk); save(); refreshAll(); renderCostume(); });
    el.querySelector(".lkSave").addEventListener("click", function(){
      if (sameLook(mine, freshCos())){ toast("치장을 입은 다음 저장해 주세요"); return; }
      (lk ? ask(nm + " 바꾸기", "지금 입은 모습으로 저장해요.", "바꾸기", "취소") : Promise.resolve(true)).then(function(ok){
        if (!ok) return;
        S.looks[i] = Object.assign({}, S.cos[c.id]); save(); renderCostume(); toast(nm + " 저장!");
      });
    });
    host.appendChild(el);
  });
}
function renderCostume(){
  var c = Chars.byId(cosTarget());
  var mine = S.cos[c.id] = fixCos(S.cos[c.id]);
  Chars.paint($("#costumeChar"), c, cosShown(), { scale:1.5 });
  var tb = $("#btnTry"); tb.hidden = !tryOn;
  if (tryOn){ setHTML(tb, '<span></span>' + priceHTML(tryOn)); tb.querySelector("span").textContent = eul(tryOn.n) + " 살게요"; }

  setHTML($("#cosTabs"), Chars.SLOTS.concat([{ key:"look", name:"코디" }]).map(function(s){
    return '<button data-slot="'+s.key+'" aria-pressed="'+(s.key===cosSlot)+'">'+s.name+'</button>';
  }).join(""));
  $$("#cosTabs button").forEach(function(b){
    b.addEventListener("click", function(){ cosSlot = b.dataset.slot; tryOn = null; renderCostume(); });
  });

  var host = $("#cosGrid"); setHTML(host, "");
  if (cosSlot === "look"){ renderLooks(host, c, mine); startFxPreview(); return; }
  Chars.COSTUMES[cosSlot].forEach(function(item){
    var key = cosSlot + ":" + item.id;
    var owned = item.p === 0 || !!S.bought[key];
    var on = tryOn ? tryOn.id === item.id : mine[cosSlot] === item.id;
    var cell = document.createElement("button");
    cell.className = "cosCell" + (on ? " on" : "") + (owned ? "" : " locked");
    setHTML(cell, '<canvas width="62" height="62"></canvas><div class="nm"></div>' +
      (owned ? '<div class="pr">'+(mine[cosSlot] === item.id?"착용 중":"보유 중")+'</div>'
             : '<div class="pr">'+priceHTML(item)+'</div>'));
    cell.querySelector(".nm").textContent = item.n;
    Chars.paintCostume(cell.querySelector("canvas"), cosSlot, item.id);
    cell.addEventListener("click", function(){
      if (item.p === 0 || S.bought[key]){            /* 누를 때 보유 여부를 다시 확인 */
        tryOn = null; mine[cosSlot] = item.id; save(); refreshAll(); renderCostume(); return;
      }
      tryOn = item; renderCostume();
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
    Chars.paint($("#costumeChar"), Chars.byId(cosTarget()), cosShown(), { scale:1.5 });
    fxRaf = requestAnimationFrame(tick);
  };
  fxRaf = requestAnimationFrame(tick);
}
$("#btnCosReset").addEventListener("click", function(){
  ask("기본 모습으로 되돌릴까요?", "쓰고 있는 치장이 모두 벗겨져요. 산 치장은 그대로 있어요.", "되돌리기", "취소").then(function(ok){
    if (!ok) return;
    S.cos[cosTarget()] = freshCos(); save(); refreshAll(); renderCostume();
  });
});

/* ───────── 상점 ───────── */
/* 구매는 확인 창을 거친다. 확인을 누른 순간에 보유·코인을 다시 확인해 두 번 빠지지 않게 */
function buy(item, key){
  return ask(eul(item.n) + " 살까요?", (item.gem ? "보석 " : "코인 ") + item.p.toLocaleString() + "개를 써요.", "살게요", "취소")
    .then(function(ok){
      if (!ok) return false;
      if (S.bought[key]) return true;
      if (S[wallet(item)] < item.p){ lackItem(item); return false; }
      S[wallet(item)] -= item.p; S.bought[key] = true;
      save(); refreshAll(); toast(item.n + " 구매!"); checkAch();
      return true;
    });
}
var shopTab = "hat";
function renderShop(){
  var host = $("#shopGrid"); setHTML(host, "");
  var g = document.createElement("button");
  g.className = "shopRow";
  setHTML(g, '<img class="shopIco" src="img/gc_close.webp" alt="" aria-hidden="true">' +
    '<div class="sm"><strong>캐릭터 뽑기</strong><span>12간지 친구를 뽑아요 · 중복은 보석 +5</span></div>' +
    '<div class="price"><i class="ic coin"></i>500</div>');
  g.addEventListener("click", function(){ go("gacha"); });
  host.appendChild(g);

  setHTML($("#shopTabs"), Chars.SLOTS.map(function(x){ return [x.key, x.name]; }).concat([["gem","보석"]]).map(function(t){
    return '<button data-t="'+t[0]+'" aria-pressed="'+(t[0]===shopTab)+'">'+t[1]+'</button>';
  }).join(""));
  $$("#shopTabs button").forEach(function(b){ b.addEventListener("click", function(){ shopTab = b.dataset.t; renderShop(); }); });

  /* 싼 것부터, 이미 산 것은 뒤로 */
  var L = [];
  Chars.SLOTS.forEach(function(slot){ Chars.COSTUMES[slot.key].forEach(function(item){
    if (item.p > 0 && (shopTab === "gem" ? !!item.gem : !item.gem && slot.key === shopTab)) L.push({ slot:slot.key, it:item, own:!!S.bought[slot.key + ":" + item.id] });
  }); });
  L.sort(function(a,b){ return a.own - b.own || a.it.p - b.it.p; });
  var grid = $("#shopItems"); setHTML(grid, "");
  L.forEach(function(x){
    var cell = document.createElement("button");
    cell.className = "cosCell" + (x.own ? " owned" : "");
    setHTML(cell, '<canvas width="62" height="62"></canvas><div class="nm"></div><div class="pr">' + (x.own ? "보유 중" : priceHTML(x.it)) + '</div>');
    cell.querySelector(".nm").textContent = x.it.n;
    Chars.paintCostume(cell.querySelector("canvas"), x.slot, x.it.id);
    cell.addEventListener("click", function(){          /* 치장 화면에서 입어 보고 산다 */
      cosSlot = x.slot; detailId = S.active; tryOn = x.own ? null : x.it; go("costume");
    });
    grid.appendChild(cell);
  });
}

/* ───────── 미션 · 업적 ───────── */
var MISSION_POOL = [
  { id:"play3",  t:"미니게임 3번 하기",   target:3,   reward:150, kind:"plays" },
  { id:"coin500",t:"코인 500 모으기",     target:500, reward:200, kind:"coins" },
  { id:"combo5", t:"5콤보 달성하기",      target:5,   reward:250, kind:"combo" },
  { id:"stage3", t:"3단계까지 가기",      target:3,   reward:220, kind:"stage" },
  { id:"star20", t:"받기·밟기·잡기 합쳐서 20번 성공하기",      target:20,  reward:180, kind:"stars" },
  { id:"play5",  t:"미니게임 5번 하기",   target:5,   reward:250, kind:"plays" },
  { id:"combo15",t:"15콤보 달성하기",     target:15,  reward:280, kind:"combo" },
  { id:"fever3", t:"피버 3번 켜기",       target:3,   reward:220, kind:"fever" },
  { id:"p_mujjil",t:"무찔무찔 2번 하기",  target:2,   reward:180, kind:"p_mujjil" },
  { id:"p_meogeo",t:"받아받아 2번 하기",  target:2,   reward:180, kind:"p_meogeo" },
  { id:"p_neomeo",t:"폴짝폴짝 2번 하기",  target:2,   reward:180, kind:"p_neomeo" },
  { id:"p_dalyeo",t:"달려달려 2번 하기",  target:2,   reward:180, kind:"p_dalyeo" }
];
/* 업적 — 한 줄(g)에 단계(t)가 여러 개. id는 저장에 쓰니 바꾸지 않는다 */
function medalMin(n){ return Games.list.filter(function(d){ return medalOf(d.key) >= n; }).length; }
var ACHG = [
  { t:"단골",        d:"미니게임 하기", u:"번", val:function(){ return S.stats.plays; },
    s:[["first",1,10],["play20",20,50],["play50",50,20],["play100",100,30],["play200",200,50]] },
  { t:"코인 수집가", d:"코인 모으기(누적)", u:"개", val:function(){ return S.stats.coinsTotal; },
    s:[["coin1k",1000,20],["coin10k",10000,20],["coin50k",50000,40]] },
  { t:"레벨 업",     d:"캐릭터 레벨 올리기", u:"레벨", val:maxLv, s:[["lv5",5,30],["lv10",10,30],["lv20",20,50]] },
  { t:"친구 수집가", d:"12간지 친구 모으기", u:"명", val:ownedCount, s:[["col6",6,40],["col12",12,50]] },
  { t:"콤보 마스터", d:"한 판에서 콤보 잇기", u:"콤보", val:function(){ return S.stats.bestCombo; },
    s:[["combo10",10,30],["combo30",30,20],["combo50",50,40]] },
  { t:"골고루",      d:"기록을 남긴 게임", u:"종", val:function(){ return Games.list.filter(function(d){ return (S.best[d.key]|0) > 0; }).length; }, s:[["all5",4,30]] },
  { t:"멋쟁이",      d:"치장 모으기", u:"개", val:function(){ return Object.keys(S.bought).length; }, s:[["cos10",10,20],["cos30",30,30],["cos60",60,40]] },
  { t:"동메달",      d:"동메달 이상 받은 게임", u:"종", val:function(){ return medalMin(1); }, s:[["md1",4,20]] },
  { t:"은메달",      d:"은메달 이상 받은 게임", u:"종", val:function(){ return medalMin(2); }, s:[["md2",4,40]] },
  { t:"금메달",      d:"금메달을 받은 게임", u:"종", val:function(){ return medalMin(3); }, s:[["md3",4,80]] },
  { t:"메달판",      d:"친구별 메달판 채우기", u:"칸", val:boardCount, s:[["bd6",6,20],["bd12",12,40],["bd24",24,60],["bd48",48,100]] }
];
var ACH = [];
ACHG.forEach(function(g){ g.s.forEach(function(x){ ACH.push({ id:x[0], t:g.t + " " + x[1].toLocaleString() + g.u, gem:Math.ceil(x[2]/2), chk:function(){ return g.val() >= x[1]; } }); }); });
function today(){ var d=new Date(); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function todayN(){ var d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function ensureMissions(){
  if (S.missions.date === today() && S.missions.items.length) return;
  /* 기기 날짜를 되돌려도 지난 날 미션을 다시 만들지 않는다 */
  /* 단, 저장된 날이 내일보다 더 뒤면 기기 날짜가 잘못됐던 것이라 오늘 미션으로 다시 만든다 */
  var tm = new Date(); tm.setDate(tm.getDate() + 1);
  var tmN = tm.getFullYear()*10000 + (tm.getMonth()+1)*100 + tm.getDate();
  if (S.missions.items.length && todayN() < S.missions.day && S.missions.day <= tmN) return;
  /* 날짜로 고르되 순서를 제대로 섞는다 (전에는 '3번 하기'가 매일 나왔다) */
  var seed = todayN();
  function pick(n){ seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }
  var pool = MISSION_POOL.slice(), picked = [];
  for (var i=0;i<3 && pool.length;i++) picked.push(pool.splice(pick(pool.length), 1)[0]);
  S.missions = { date: today(), day: todayN(), items: picked.map(function(m){
    return { id:m.id, t:m.t, target:m.target, reward:m.reward, kind:m.kind, prog:0, done:false };
  })};
  save();
}
function missionProgress(kind, value, absolute){
  ensureMissions();
  var changed = false, fin = 0;
  S.missions.items.forEach(function(m){
    if (m.kind !== kind || m.done) return;
    m.prog = absolute ? Math.max(m.prog, value) : m.prog + value;
    if (m.prog >= m.target){
      m.prog = m.target; m.done = true; fin++;
      S.coins += m.reward; S.stats.coinsTotal += m.reward; changed = true;
      toast("미션 완료! 코인 +" + m.reward);
    }
  });
  ensureWeek();
  S.week.items.forEach(function(m){
    var p = weekDef(m.id); if (p.kind !== kind || m.done) return;
    m.prog = Math.min(p.target, absolute ? Math.max(m.prog, value) : m.prog + value);
    if (m.prog >= p.target){ m.done = true; S.gems += p.gem; changed = true; toast("주간 미션 완료! 보석 +" + p.gem); }
  });
  if (changed){ Snd.coin(); refreshAll(); }
  if (fin) missionProgress("mission", fin);
  save();
}
function boardCount(){ var n = 0; for (var c in S.fm) n += Object.keys(S.fm[c]).length; return n; }
function checkAch(){
  var got = 0, sum = 0, msg = [];
  ACH.forEach(function(a){
    if (S.ach[a.id]) return;
    if (a.chk()){ S.ach[a.id] = true; S.gems += a.gem; got++; sum += a.gem; msg.push("업적 달성! " + a.t + " · 보석 +" + a.gem); }
  });
  if (got > 2) toast("업적 " + got + "개 달성! 보석 +" + sum); else msg.forEach(function(m){ toast(m); });
  if (got){ Snd.lvup(); save(); refreshAll(); }
}
var misTab = "daily";
function renderMissions(){
  ensureMissions(); checkAch();          /* 새로 생긴 업적 단계를 이미 채웠으면 여기서 바로 받는다 */
  setHTML($("#misTabs"), [["daily","오늘"],["week","이번 주"],["ach","업적"]].map(function(t){
    return '<button data-m="'+t[0]+'" aria-pressed="'+(t[0]===misTab)+'">'+t[1]+'</button>';
  }).join(""));
  $$("#misTabs button").forEach(function(b){
    b.addEventListener("click", function(){ misTab = b.dataset.m; renderMissions(); });
  });
  var host = $("#missionList"); setHTML(host, "");

  if (misTab !== "ach"){
    ensureWeek();
    var wk = misTab === "week";
    (wk ? S.week.items.map(function(m){ var p = weekDef(m.id); return { t:p.t, target:p.target, reward:p.gem, prog:m.prog, done:m.done }; }) : S.missions.items).forEach(function(m){
      var pct = Math.round(Math.min(1, m.prog/m.target)*100);
      var el = document.createElement("div");
      el.className = "mission" + (m.done ? " done" : "");
      setHTML(el, '<div class="mbadge'+(m.done?" ok":"")+'"><img src="img/ui_mis.webp" alt="" aria-hidden="true"></div>' +
        '<div class="mi"><div class="mt"></div><div class="mbar"><i style="width:'+pct+'%"></i></div>' +
        '<div class="mp">'+Math.min(m.prog,m.target).toLocaleString()+' / '+m.target.toLocaleString()+'</div></div>' +
        '<div class="reward">'+(m.done?"완료":'<i class="ic '+(wk?"gem":"coin")+'"></i>+'+m.reward)+'</div>');
      el.querySelector(".mt").textContent = m.t;
      host.appendChild(el);
    });
    $("#misNote").textContent = wk ? "월요일마다 새로 바뀌어요. 보상은 보석이에요." : "매일 새로 바뀌어요. 조건을 채우면 자동으로 받아요.";
  } else {
    ACHG.forEach(function(g){
      var k = 0; while (k < g.s.length && S.ach[g.s[k][0]]) k++;
      var all = k === g.s.length, x = g.s[all ? k-1 : k], v = Math.min(g.val(), x[1]);
      var el = document.createElement("div");
      el.className = "mission" + (all ? " done" : "") + (k ? " some" : "");
      setHTML(el, '<div class="mbadge"><img src="img/md_1.webp" alt="" aria-hidden="true"></div>' +
        '<div class="mi"><div class="mt"></div><div class="mbar"><i style="width:'+Math.round((all ? 1 : v/x[1])*100)+'%"></i></div><div class="mp"></div></div>' +
        '<div class="reward">'+(all?"모두 달성":'<i class="ic gem"></i>+'+x[2])+'</div>');
      el.querySelector(".mt").textContent = g.t + (g.s.length > 1 ? " " + (all ? k : k+1) + "/" + g.s.length : "");
      el.querySelector(".mp").textContent = g.d + " " + (all ? x[1] : v).toLocaleString() + " / " + x[1].toLocaleString() + g.u;
      host.appendChild(el);
    });
    $("#misNote").textContent = "업적 보상은 보석으로 받아요. 보석으로 친구를 데려오거나 보석 치장을 살 수 있어요.";
  }
}

/* ───────── 랭킹 ───────── */
var RANK_KEY = { dd:"dalyeo", nn:"neomeo", me:"meogeo", mj:"mujjil" };
/* 탭에 맞는 내 기록: 종합은 4게임 합, 나머지는 그 게임 최고 기록 */
function myBest(tab){
  if (RANK_KEY[tab]) return S.best[RANK_KEY[tab]] | 0;
  return Games.list.reduce(function(n,d){ return n + (S.best[d.key]|0); }, 0);
}
/* 친구별 메달판 — 친구 12명 × 게임 4종. 그 친구로 딴 가장 좋은 메달을 남긴다 */
var rankTab = "best";
function renderBoard(){
  var host = $("#rankList"); setHTML(host, '<div class="board"><div class="bdRow bdHead"><span></span>' +
    Games.list.map(function(g){ return '<span><img src="img/g_' + g.key + '.webp" alt="' + g.name + '"></span>'; }).join("") + '</div></div>');
  var bd = host.firstChild;
  Chars.CHARS.slice().sort(function(a,b){ return !!S.owned[b.id] - !!S.owned[a.id]; }).forEach(function(c){
    var have = !!S.owned[c.id], f = S.fm[c.id] || {}, el = document.createElement("div");
    el.className = "bdRow" + (have ? "" : " locked");
    setHTML(el, '<span class="bdWho"><canvas width="44" height="44"></canvas><b></b></span>' +
      Games.list.map(function(g){ return '<span>' + (f[g.key] ? medalImg(f[g.key]) : '<i class="bdNo"></i>') + '</span>'; }).join(""));
    el.querySelector("b").textContent = have ? c.n : "???";
    Chars.paint(el.querySelector("canvas"), c, have && S.cos[c.id] ? S.cos[c.id] : freshCos(), { scale:.8, shadow:false, bg:false, silhouette:!have });
    bd.appendChild(el);
  });
  $("#rankNote").textContent = boardCount() + " / " + Chars.CHARS.length * Games.list.length + "칸 · 친구마다 게임별로 딴 가장 좋은 메달이에요";
}
function renderRank(){
  setHTML($("#rankTabs"), [["best","최고 점수"],["board","메달판"]].map(function(t){
    return '<button data-r="'+t[0]+'" aria-pressed="'+(t[0]===rankTab)+'">'+t[1]+'</button>';
  }).join(""));
  $$("#rankTabs button").forEach(function(b){ b.addEventListener("click", function(){ rankTab = b.dataset.r; renderRank(); }); });
  $("#myRank").hidden = true;
  if (rankTab === "board"){ renderBoard(); return; }
  /* 내 기록 표 — 게임별 최고 점수와 합계 */
  var host = $("#rankList"); setHTML(host, "");
  Games.list.forEach(function(gm){
    var el = document.createElement("div");
    el.className = "rankRow";
    setHTML(el, '<div class="rn"></div><div class="rs"></div>');
    var mn = medalOf(gm.key), nx = MEDAL[gm.key][mn];
    setHTML(el.querySelector(".rn"), medalImg(mn) + '<span></span><small></small>');
    el.querySelector(".rn span").textContent = gm.name;
    el.querySelector(".rn small").textContent = nx ? MEDAL_NM[mn+1] + "메달 " + nx.toLocaleString() + "점" : "금메달 달성";
    el.querySelector(".rs").textContent = (S.best[gm.key]|0).toLocaleString();
    host.appendChild(el);
  });
  var tot = document.createElement("div");
  tot.className = "rankRow me";
  setHTML(tot, '<div class="rn">합계</div><div class="rs"></div>');
  tot.querySelector(".rs").textContent = myBest("total").toLocaleString();
  host.appendChild(tot);
  $("#rankNote").textContent = "플레이 " + S.stats.plays.toLocaleString() + "판 · 최고 콤보 " + S.stats.bestCombo.toLocaleString();
}

/* ───────── 게임 가이드 ─────────
   게임이 열 개가 되니 "전부 해 보고 익히세요"는 안내가 아니다.
   클릭의 뜻 · 목표 · 단계 흐름 · 요령을 한 장에 적어 둔다. */
var guideOpen = "";
function renderGuide(){
  var host = $("#guideList"); setHTML(host, "");
  Games.list.forEach(function(gm){
    var gd = gm.guide || {};
    var open = guideOpen === gm.key;
    var card = document.createElement("div");
    card.className = "guideCard" + (open ? " open" : "");
    setHTML(card, '<button class="gHead"><span class="gDot"></span>' +
        '<span class="gName"></span>' +
        '<span class="gClick"></span>' +
        '<span class="gArrow">' + (open ? "▴" : "▾") + '</span></button>' +
      '<div class="gBody"' + (open ? "" : " hidden") + '>' +
        '<p class="gGoal"></p>' +
        '<ol class="gSteps"></ol>' +
        '<p class="gTip"></p>' +
      '</div>');
    setHTML(card.querySelector(".gDot"), '<img src="img/g_'+gm.key+'.webp" alt="" aria-hidden="true">');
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
  $("#setStore").textContent = "이 폰";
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
window.miniToast = toast; window.showDoc = showDoc;   /* 버전 정보 창(app-info.js)에서 개인정보처리방침을 연다 */
function showDoc(which){
  if (which === "privacy"){
    ask("개인정보처리방침",
      "회원가입 없이 쓸 수 있어요. 게임 기록과 설정은 이 폰에 저장돼요.\n" +
      "이메일·결제정보는 받지 않고, 광고와 추적 쿠키를 쓰지 않아요.\n" +
      "백업 파일은 직접 고른 곳에만 저장돼요. 인터넷은 새 버전을 확인할 때만 써요.", "닫기");
  } else {
    ask("이용약관",
      "무료 서비스예요. 코인·보석은 현금 가치가 없고 환불 대상이 아니에요.\n" +
      "게임 데이터는 이 폰에 저장돼요. 백업해 두지 않고 지우면 복구할 수 없어요. 코드 변조·자동화로 기록을 조작하면 해당 기록이 지워질 수 있어요.", "닫기");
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
$("#btnReset").addEventListener("click", function(){
  ask("정말 초기화할까요?", "캐릭터·코인·기록이 모두 사라져요.", "초기화", "취소", true).then(function(ok){
    if (!ok) return;
    wiped = true;
    try{ localStorage.removeItem("mgh_save"); localStorage.removeItem("mgh_save_bak"); localStorage.removeItem("mgh_run"); }catch(e){}
    location.reload();
  });
});

/* ───────── 게임 러너 ───────── */
var cv = $("#cv"), ctx = cv.getContext("2d"), dpr = 1, G = null, raf = 0, last = 0, endT = 0;
var prevStars = 0, prevHearts = 3, prevCombo = 0, comboPop = 0;
var COMBO_POP = 0.26, comboBig = 0, bonusT = 0, bonusTxt = "";   /* 콤보가 오를 때 커졌다 돌아오는 시간(초) */
var COMBO_D   = 7;      /* 콤보 글씨 두께(px) — 압출 깊이 */
/* 화면에 남은 자리를 재서 판의 비율·크기를 정한다. 폰마다 세로 길이가 달라도 찌그러지거나 잘리지 않는다 */
function fitCanvas(){
  dpr = Math.min(window.devicePixelRatio||1, 2);
  var cab = $(".cabinet"), bar = $(".playBar");
  if (cur === "game" && bar.offsetHeight){
    var st = getComputedStyle($("#app")), B = cab.offsetWidth - cab.clientWidth;   /* B: 판 테두리 양쪽 합 */
    var aw = $("#app").clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) - B;
    var ah = window.innerHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - bar.offsetHeight - 6 - B;
    if (aw > 40 && ah > 40){
      FH = Math.max(840, Math.min(990, Math.floor(LW * ah / aw))) - 160;
      LH = FY + FH + 10;   /* 아래 안내 글을 뺀 만큼 판만 짧게 — 게임 화면 크기(난이도)는 그대로 */ Games.setView(FH);
      var k = Math.min(aw / LW, ah / LH);
      cab.style.width = Math.round(LW*k + B) + "px"; cab.style.height = Math.round(LH*k + B) + "px";
      bar.style.width = cab.style.width;
    }
  }
  if (cv.width !== LW*dpr || cv.height !== LH*dpr){ cv.width = LW*dpr; cv.height = LH*dpr; }
  if (G && cur === "game") render();
}
fitCanvas(); window.addEventListener("resize", function(){ fitCanvas(); if (paused && G && cur === "game") render(); });

function askQuit(then){           /* 하던 판을 그만둘 때. 오늘의 도전은 한 판뿐이라 지금 점수로 끝낸다 */
  var day = G.mode === "daily", pr = G.mode === "practice";
  ask(day ? "여기서 끝낼까요?" : "그만할까요?", day ? "지금 점수가 오늘의 기록으로 남아요." : pr ? "" : G.mode === "duel" ? "이번 대결 점수는 남지 않아요." : "이번 판 점수와 보상은 저장되지 않아요.", day ? "끝내기" : "그만하기", "계속하기", true).then(function(ok){
    if (!ok || !G) return;
    if (G.over || G.mode === "daily"){ finish(); return; }
    stopGame(); then();
  });
}
function startGame(key, opt){
  var def = Games.list.filter(function(g){ return g.key === key; })[0];
  if (!def) return;
  opt = opt || {}; lastOpt = opt;
  var c = opt.char ? Chars.byId(opt.char) : activeChar(), day = opt.mode === "daily", even = day || opt.mode === "duel", rnd = Math.random;
  if (even && opt.r) Math.random = opt.r;            /* 무기처럼 시작할 때 정해지는 것도 그날은 모두 같게 */
  try{ G = def.make(c); } finally { Math.random = rnd; }
  G.mode = opt.mode || ""; G.opt = opt;
  G.mult = G.baseMult = even ? c.mult : totalMult(c);   /* 오늘의 도전·대결은 레벨과 상관없이 같은 조건 */
  /* 캐릭터 능력 + 피버 */
  var ab = Object.assign({}, Chars.abil(c.id).fx); G.ab = ab;
  G.shield = ab.shield || 0; G.revive = ab.revive || 0;
  G.fever = Math.min(0.99, ab.fStart || 0); G.feverT = 0; G.feverN = 0;
  G.cos = S.owned[c.id] ? fixCos(S.cos[c.id]) : freshCos();
  G.def = def;
  endT = 0; last = 0; setPause(false);
  if (day) opt.rule.f(G);
  if (G.mode === "practice" && opt.stage > 0) G._enter(opt.stage);
  RL = G.mode === "relay" ? { order:opt.order, n:0, t:0, last:0, score:0, wait:0, cap:0, healed:false } : null;
  $("#pmRestart").hidden = even;
  prevStars = 0; prevHearts = G.hearts; prevCombo = 0; comboPop = 0; comboBig = 0; bonusT = 0;
  if (DEV && S.admin.on){
    G.god = !!S.admin.god;
    if (S.admin.stage > 0 && G._enter) G._enter(S.admin.stage);
  }
  $("#gameHint").textContent = def.hint;
  Snd.warm();
  Snd.musicFor(key);
  go("game"); fitCanvas(); showHow(key);
  if (!raf) raf = requestAnimationFrame(frame);
}
/* 게임마다 처음 한 번만 3초 동안 조작을 알려 주고 시작한다 (터치하면 바로 시작) */
var HOW = {
  dalyeo:["터치하면 방향이 바뀌어요", "벽 사이 구멍으로 지나가세요"],
  neomeo:["터치하면 점프해요", "위에서 밟으면 더 높이 뛰고, 부딪히면 다쳐요"],
  meogeo:["터치하면 방향이 바뀌어요", "과일은 받고 폭탄은 피해요"],
  mujjil:["터치하면 걷는 방향이 바뀌어요", "공격은 저절로 나가요"]
};
var HOW_T = 3, howT = 0;
function showHow(key){
  howT = 0; $("#howto").hidden = true;
  if (S.seen[key]) return;
  S.seen[key] = true; save();
  $("#howA").textContent = HOW[key][0]; $("#howB").textContent = HOW[key][1];
  $("#howBar").style.width = "0"; $("#howto").hidden = false; howT = HOW_T;
}
function endHow(){ howT = 0; last = 0; $("#howto").hidden = true; }
function stopGame(){ if (raf){ cancelAnimationFrame(raf); raf = 0; } G = null; clearRun(); paused = false; $("#pauseMenu").hidden = true; }
var paused = false;
function setPause(v){
  paused = v;
  var pb = $("#btnPause"); pb.setAttribute("aria-label", v ? "계속하기" : "일시정지");
  var pi = pb.querySelector("img"); if (pi) pi.src = v ? "img/ui_play.webp" : "img/ui_pause.webp"; else pb.textContent = v ? "이어서 하기" : "일시정지";
  $("#pauseMenu").hidden = !v;
  if (v && G && cur === "game") render();   /* 멈춘 동안은 다시 그리지 않으니(배터리) 여기서 한 번 그려 둔다 */
  $("#howto").hidden = v || !(howT > 0);   /* 멈춘 동안 첫 판 안내가 버튼 뒤로 비치지 않게 */
  if (!v) last = 0;
}
/* 일시정지 창: 이어서 하기 · 다시 시작 · 그만하기 */
$("#pmResume").addEventListener("click", function(){ if (G && !G.over) setPause(false); });
$("#pmRestart").addEventListener("click", function(){
  if (!G) return;
  if (G.over){ finish(); return; }
  ask("다시 시작할까요?", G.mode === "practice" ? "" : "이번 판 점수와 보상은 저장되지 않아요.", "다시 시작", "계속하기", true).then(function(ok){
    if (!ok || !G) return;
    if (G.over){ finish(); return; }
    var k = G.def.key, op = lastOpt; stopGame(); again(k, op);
  });
});
$("#pmQuit").addEventListener("click", function(){
  if (!G) return;
  if (G.over){ finish(); return; }
  askQuit(function(){ go("pick", false); });
});
/* 다른 앱으로 가거나 화면이 꺼지면 자동으로 멈춘다. 이미 끝난 판은 결과 화면을 기다리지 않고 보상을 바로 저장한다 */
function leaveSave(){ if (!G || cur !== "game") return; if (G.over) finish(); else { saveRun(); setPause(true); } }
document.addEventListener("visibilitychange", function(){
  if (document.hidden) Snd.rest(); else Snd.wake();
  if (document.hidden) leaveSave();
  else if (cur === "missions"){ ensureMissions(); renderMissions(); }
  else if (cur === "pick") renderModes();   /* 켜 둔 채 날이 바뀌었을 때 */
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
function tap(x, y){
  if (!G || G.over) return;
  if (paused){ setPause(false); return; }
  if (RL && RL.wait > 0) return;
  if (howT > 0){ if (howT < HOW_T - 0.4) endHow(); return; }
  G.tap(x, y); Snd.tap();
}
function release(){ if (G && !G.over && G.release) G.release(); }
var tapAt = -99;
cv.addEventListener("pointerdown", function(e){
  e.preventDefault();
  if (e.timeStamp - tapAt < 50) return;   /* 두 손가락이 거의 동시에 닿으면 한 번으로 본다 */
  tapAt = e.timeStamp;
  var r = cv.getBoundingClientRect();
  tap((e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height - FY);
});
cv.addEventListener("pointerup",     function(e){ e.preventDefault(); release(); });
cv.addEventListener("pointercancel", function(){ release(); });
cv.addEventListener("pointerleave",  function(){ release(); });
var keyHeld = false;
window.addEventListener("keydown", function(e){
  if (cur !== "game" || !$("#modal").hidden || (window.MiniInfo && MiniInfo.isOpen())) return;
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
  if (paused) return;
  if (!last) last = now;
  var dt = (now-last)/1000; last = now;
  if (dt > 0.05) dt = 0.05;
  if (howT > 0){
    howT -= dt; $("#howBar").style.width = Math.round((1 - Math.max(0, howT)/HOW_T)*100) + "%";
    if (howT <= 0) endHow();
    render(); return;
  }
  if (RL && RL.wait > 0){ RL.wait -= dt; render(); return; }
  G.update(dt);
  if ((runAt += dt) > 5) saveRun();

  if (G.stars > prevStars){ Snd.get(); prevStars = G.stars; }
  if (G.hearts > prevHearts){ prevHearts = G.hearts; if (RL) RL.healed = true; }
  if (G.hearts < prevHearts){ Snd.hit(); prevHearts = G.hearts; }
  if (G.combo > prevCombo) comboPop = COMBO_POP;
  if (G.combo >= 10 && Math.floor(G.combo/10) > Math.floor(prevCombo/10)) comboBonus();
  comboBig = Math.max(0, comboBig - dt); bonusT = Math.max(0, bonusT - dt);
  feverTick(dt);
  comboPop = Math.max(0, comboPop - dt);
  prevCombo = G.combo;
  if (RL) relayTick(dt);

  render();
  if (G.over){ endT += dt; if (endT > 1.1) finish(); }
}

/* 10·20·30…콤보마다 보너스 점수 + 큰 콤보 글씨 (흔들림 없이 커졌다 돌아오기만) */
function comboBonus(){
  var m = Math.floor(G.combo/10)*10, b = Math.min(m, 50) * 30;
  var before = G.score; G.addScore(b);
  bonusTxt = "보너스 +" + Math.round(G.score - before); bonusT = 1.4;
  comboBig = 0.6; comboPop = 0.6; Snd.perfect();
}

/* 피버 타임 — 성공(콤보가 오를 때)마다 게이지가 차고, 가득 차면 몇 초 동안 점수 ×2 · 무적.
   콤보가 5 이상이면 더 많이 찬다. 실패해도 게이지는 줄지 않는다(초보도 한 판에 한 번은 본다). */
var FEVER_N = 22, FEVER_T = 6;
function feverTick(dt){
  var g = G, ab = g.ab || {};
  if (g.over || g.choosing) return;      /* 강화 카드를 고르는 동안은 피버 시간도 멈춘다 */
  if (g.feverIn > 0) g.feverIn = Math.max(0, g.feverIn - dt);
  if (g.feverT > 0){
    g.feverT = Math.max(0, g.feverT - dt);
    g.fever = g.feverT / g.feverMax;
    if (g.feverT <= 0){ g.mult = g.baseMult; g.fever = 0; }
    /* 반짝이 — 판 전체에 천천히 떠오르는 금빛 입자 */
    if (Math.random() < dt*18 && g.parts.length < 150){
      g.parts.push({ x:Math.random()*LW + (g.key === "neomeo" ? g.x-80 : 0), y:40+Math.random()*(FH-80), vx:(Math.random()-.5)*30, vy:-60-Math.random()*60, life:1.6, max:1.6, c:Math.random()<.5?"#ffd45e":"#fff3b0", r:2.6+Math.random()*2 });
    }
    return;
  }
  var up = G.combo - prevCombo;
  if (up > 0){
    g.fever += up * (G.combo >= 5 ? 1.5 : 1) / FEVER_N * (ab.fRate || 1);
    if (g.fever >= 1){
      g.feverMax = FEVER_T + (ab.fTime || 0); g.feverT = g.feverMax; g.fever = 1; g.feverN++;
      g.mult = g.baseMult * (ab.fMul || 2);
      g.feverIn = 1.2;
    }
  }
}
function drawFever(){
  var g = G;
  /* 게이지 — 단계 표시 줄 아래 얇은 막대 */
  var x = 18, y = 96, w = LW-36, h = 7;
  U.rr(ctx, x, y, w, h, 4); U.fs(ctx, "#efe5d6", null);
  if (g.fever > 0.01){
    ctx.save(); U.rr(ctx, x, y, w, h, 4); ctx.clip();
    var gr = ctx.createLinearGradient(x,0,x+w,0); gr.addColorStop(0,"#ffb347"); gr.addColorStop(1,"#ffd45e");
    ctx.fillStyle = g.feverT > 0 ? gr : "#ffcf6b"; ctx.fillRect(x, y, w*g.fever, h); ctx.restore();
  }
  if (g.feverT <= 0) return;
  /* 판 가장자리 금빛 테두리(천천히 숨쉬듯, 깜빡임 아님) */
  var a = 0.35 + 0.15*Math.sin(g.time*3);
  ctx.save();
  ctx.strokeStyle = "rgba(255,200,70,"+a+")"; ctx.lineWidth = 10;
  ctx.strokeRect(5, FY+5, LW-10, FH-10);
  ctx.restore();
  /* 처음 1.2초 큰 글씨, 그다음엔 아래쪽에 남은 시간 */
  var m = (g.ab && g.ab.fMul) || 2;
  if (g.feverIn > 0){
    ctx.save(); ctx.globalAlpha = Math.min(1, g.feverIn*2.5);
    U.ctext(ctx, "피버 타임!", LW/2, FY+FH*0.36, 46, "#ffd45e", OUT);
    U.ctext(ctx, "점수 ×" + m, LW/2, FY+FH*0.36+44, 22, "#fff", OUT);
    ctx.restore();
  }
}

/* 게임마다 코인 기준 점수(테스트 12/17: 무찔무찔만 코인이 많이 쌓여 맞춤) */
var COIN_DIV = { mujjil:15, meogeo:38, neomeo:45, dalyeo:52 };   /* 1분에 버는 코인이 게임끼리 비슷하게 */
/* 게임별 메달 기준 점수 [동, 은, 금] — 봇 측정(12/23): 동은 초보 중간, 은은 보통 중간, 금은 잘하는 봇 중간쯤.
   폴짝폴짝은 12/24 다시 재서 은·금을 낮춤 */
var MEDAL = { mujjil:[20000,60000,70000], meogeo:[8000,20000,60000], neomeo:[8000,17000,28000], dalyeo:[6000,42000,250000] };
var MEDAL_NM = ["", "동", "은", "금"];
function medalOf(k){ if (k === "dalyeo" && S.g0) return 3;   /* 기준을 올리기 전에 딴 금메달은 그대로 */
  var b = S.best[k] || 0, n = 0; while (n < 3 && b >= MEDAL[k][n]) n++; return Math.max(n, S.m0[k] || 0); }
function medalImg(n){ return n ? '<img class="medal" src="img/md_' + (4-n) + '.webp" alt="' + MEDAL_NM[n] + '메달">' : ""; }
function coinDiv(k){ return Object.prototype.hasOwnProperty.call(COIN_DIV,k) ? COIN_DIV[k] : 25; }
var DAY_COIN = 300, DAY_GEM = 3;   /* 오늘의 도전을 끝내면 더 받는 보상 */
/* 판 하나의 보상·기록을 저장본에 더한다. 끝난 판(finish)과 중간에 꺼진 판(settleRun)이 같이 쓴다 */
function settle(r){
  var c = Chars.byId(r.char), have = S.owned[c.id] === true, L = have ? lvOf(c.id) : { lv:1, exp:0 }, div = r.mode === "relay" ? RL_DIV : coinDiv(r.key), ab = Chars.abil(c.id).fx || {}, o = { c:c, L:L };
  /* 무한 모드는 기록용 — 코인·경험치는 5단계까지 얻은 점수로만 준다 */
  var coins = Math.floor(r.base/div * (ab.coin || 1));
  o.exp = have ? Math.floor(r.base/div * (ab.exp || 1)) : 0;
  o.isBest = !r.mode ? r.score > (S.best[r.key]||0) : r.mode === "relay" && r.score > S.relay;
  o.medal0 = medalOf(r.key);
  var coins0 = S.coins, gems0 = S.gems;
  if (o.isBest){ if (r.mode) S.relay = r.score; else S.best[r.key] = r.score; }
  if (r.mode === "daily"){ S.day.sc = Math.max(S.day.sc, r.score); S.coins += DAY_COIN; S.stats.coinsTotal += DAY_COIN; S.gems += DAY_GEM; }
  if (!r.mode) S.top[r.key] = Math.max(S.top[r.key] || 0, Math.min(5, r.stage));
  S.coins += coins; S.stats.coinsTotal += coins; S.gems += o.isBest ? 2 : ((S.stats.plays+1) % 3 === 0 ? 1 : 0);
  S.stats.plays++;
  if (r.combo > S.stats.bestCombo) S.stats.bestCombo = r.combo;

  var n = MEDAL[r.key].filter(function(p){ return r.score >= p; }).length, f = S.fm[c.id] || {};
  if (!r.mode && n > (f[r.key] || 0)){ f[r.key] = n; S.fm[c.id] = f; o.board = n; }

  o.lv0 = L.lv; o.lvUp = 0; L.exp += o.exp;
  while (L.lv < LV_MAX && L.exp >= expNeed(L.lv)){ L.exp -= expNeed(L.lv); L.lv++; o.lvUp++; }
  if (L.lv >= LV_MAX) L.exp = 0;

  ensureMissions();
  missionProgress("plays", 1);
  if (r.mode !== "relay") missionProgress("p_" + r.key, 1);
  if (r.mode) missionProgress(r.mode, 1);
  if (r.endless && r.mode !== "daily") missionProgress("endless", 1);
  missionProgress("fever", r.fever);
  missionProgress("coins", coins);
  missionProgress("combo", r.combo, true);
  if (!r.mode) missionProgress("stage", r.stage, true);
  missionProgress("stars", r.stars);
  save(); refreshAll(); checkAch(); flush();
  o.coins = S.coins - coins0; o.gems = S.gems - gems0;
  return o;
}
/* 하던 판을 5초마다, 그리고 앱을 나갈 때 적어 둔다. 휴대폰이 게임을 정리해도 다음에 열면 그때까지의 보상을 받는다 */
var runAt = 0;
function runOf(g){
  var rl = g.mode === "relay" && RL;
  if (rl && g === G) relayAdd();
  var score = Math.min(MAXN, Math.max(0, Math.floor(rl ? RL.score : g.score) || 0));
  return { u:2, key:g.key, mode:g.mode || "", endless:!rl && !!g.endless, char:g.char.id, score:score, base:rl ? (RL.cap ? Math.min(score, RL.cap) : score) : g.endless ? Math.min(score, Math.floor(g.coinScore) || 0) : score, combo:g.bestCombo, stars:g.stars, fever:g.feverN || 0, stage:g.stageIdx+1 };
}
function saveRun(){ runAt = 0; if (G && !G.over && !wiped && G.mode !== "practice" && G.mode !== "duel" && (G.score >= 1 || RL)) try{ localStorage.setItem("mgh_run", JSON.stringify(runOf(G))); }catch(e){} }
function clearRun(){ runAt = 0; try{ localStorage.removeItem("mgh_run"); }catch(e){} }
function settleRun(){
  var o = null;
  try{ o = safeParse(localStorage.getItem("mgh_run") || "null"); }catch(e){}
  clearRun();
  if (!isObj(o) || typeof o.key !== "string" || !own(MEDAL, o.key) || typeof o.char !== "string") return;
  if (o.mode && o.mode !== "daily" && o.mode !== "relay") return;
  var mode = o.mode || "";
  if (!Chars.CHARS.some(function(c){ return c.id === o.char; }) || !(own(S.owned, o.char) && S.owned[o.char] === true || mode === "daily" && S.day.d)) return;
  var score = Math.floor(num(o.score, 0, MAXN, 0));
  var old = o.u !== 2 && o.key === "mujjil" && mode !== "relay" ? MJ_UNIT : 1, base = Math.min(score, Math.floor(num(o.base, 0, MAXN, 0)));   /* 점수 단위를 줄이기 전에 하던 판 */
  score = Math.floor(score / old); base = Math.floor(base / old);
  if (score < 1) return;
  toastBag = [];                         /* 업적·미션 알림은 아래 한 줄로 모은다 */
  var r = settle({ key:o.key, mode:mode, endless:o.endless === true, char:o.char, score:score, base:base,
    combo:Math.floor(num(o.combo, 0, 1e5, 0)), stars:Math.floor(num(o.stars, 0, 1e5, 0)), fever:Math.floor(num(o.fever, 0, 1000, 0)), stage:Math.floor(num(o.stage, 1, 1000, 1)) });
  toastBag = null;
  toast("지난 판 보상을 받았어요 · 코인 +" + r.coins.toLocaleString() + (r.gems ? " · 보석 +" + r.gems.toLocaleString() : ""), true);
}
function finish(){
  saveWarned = false;   /* 저장이 안 되면 판이 끝날 때마다 다시 알린다 */
  if (G.mode === "duel"){ duelEnd(G); return; }
  var g = G, run = runOf(g), score = run.score;
  var mode = g.mode || "", legs = RL ? RL.n + 1 : 0, lc = Chars.byId(run.char);
  stopGame();
  toastBag = [];
  var o = mode === "practice" ? { c:lc, L:{}, lvUp:0, coins:0, exp:0, gems:0 } : settle(run), c = o.c, L = o.L, lvUp = o.lvUp, isBest = o.isBest;
  if (lvUp){ Snd.lvup(); toast("레벨 업! " + c.n + " Lv." + L.lv); }
  var gotEl = $("#resGot"), bag = toastBag; toastBag = null;
  [10,20,30].forEach(function(n){ if (o.lv0 < n && L.lv >= n) bag.unshift("레벨 선물 · " + giftText(c, n)); });
  var md = medalOf(g.key), nx = MEDAL[g.key][md];
  if (!mode){
    if (o.board) bag.unshift("메달판 · " + c.n + " " + g.def.name + " " + MEDAL_NM[o.board] + "메달");
    if (md > o.medal0) bag.unshift(MEDAL_NM[md] + "메달을 땄어요!");
    if (nx) bag.push(MEDAL_NM[md+1] + "메달까지 " + (nx - S.best[g.key]).toLocaleString() + "점");
    if (g.endless) bag.push("무한 모드는 기록용이라 코인은 5단계까지만 받아요");
  }
  if (mode === "daily") bag.push("오늘의 도전 보상 · 코인 +" + DAY_COIN + " · 보석 +" + DAY_GEM);
  setHTML(gotEl, ""); gotEl.hidden = !bag.length;
  bag.forEach(function(m){ var x = document.createElement("span"); x.textContent = m; gotEl.appendChild(x); });

  $("#resultTitle").textContent = (mode ? modeName(mode) + (isBest ? " 신기록!" : "") : isBest ? "신기록!" : "게임 종료");
  $("#btnRetry").textContent = "다시 도전하기"; $("#btnRetry").hidden = mode === "daily"; $("#btnCard").hidden = $("#btnShare").hidden = $("#resRewards").hidden = mode === "practice";
  $("#resScore").textContent = score.toLocaleString();
  Chars.paint($("#resultChar"), c, g.cos, { scale:1.2 });
  setHTML($("#resRewards"), '<div class="rw2"><i class="ic coin"></i><b>+'+o.coins.toLocaleString()+'</b><span>코인</span></div>' +
    '<div class="rw2"><i class="exp"></i><b>+'+o.exp.toLocaleString()+'</b><span>경험치</span></div>' +
    '<div class="rw2"><i class="ic gem"></i><b>+'+o.gems.toLocaleString()+'</b><span>보석</span></div>');
  /* 5단계를 넘겼으면 숫자 대신 '무한 모드'로 적는다 — 게임 안 표시와 맞춘다 */
  var reached = g.endless ? "무한 모드" : ((g.stageIdx+1) + "단계");
  var rows = [
    mode === "relay" ? ["이어 달린 게임", legs + "개"] : ["도달 단계", reached],
    ["최고 콤보", g.bestCombo + " 콤보"],
    ["버틴 시간", Math.round(g.time) + "초"],
    mode === "daily" ? ["규칙", g.opt.rule.t] : mode === "practice" ? ["시작 단계", (g.opt.stage+1) + "단계"] : ["최고 기록", (mode === "relay" ? S.relay : S.best[g.key]||0).toLocaleString()]
  ];
  setHTML($("#resRows"), rows.map(function(r,i){
    return '<div class="resRow'+((i===3&&isBest)?" hl":"")+'"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>';
  }).join(""));
  var d = new Date(), what = mode === "relay" ? "이어달리기" : mode === "daily" ? "오늘의 도전 " + (d.getMonth()+1) + "/" + d.getDate() + " · " + g.def.name : g.def.name;
  lastCard = { c:c, cos:g.cos, score:score, title:what, name:S.owned[c.id] ? titled(c) : c.n, frame:S.owned[c.id] ? frameOf(c.id) : "", medal:mode ? 0 : MEDAL[g.key].filter(function(p){ return score >= p; }).length,
    line:(mode === "daily" ? g.opt.rule.t : mode === "relay" ? legs + "게임 이어 달리기" : reached) + " · " + g.bestCombo + "콤보", date:d.getFullYear() + "." + (d.getMonth()+1) + "." + d.getDate() };
  lastShare = "미니27 " + what + " " + score.toLocaleString() + "점" +
    (" · " + g.bestCombo + "콤보") +
    " · " + (mode === "relay" ? legs + "게임" : mode === "daily" ? c.n + ", " + g.opt.rule.t : reached + "까지") + ". 이겨 보세요!";
  lastGameKey = g.key;
  go("result"); resultAt = Date.now();
}
/* 끝나는 순간 연타하던 손이 결과 화면 버튼까지 누르지 않게 0.6초만 막는다 */
var resultAt = 0;
document.addEventListener("click", function(e){
  if ((cur === "result" || DU) && Date.now() - resultAt < 600){ e.stopPropagation(); e.preventDefault(); }
}, true);
var lastOpt = null, lastGameKey = "dalyeo", lastShare = "";
function again(k, op){ if (op && op.mode === "relay") openRelay(); else if (op && op.mode === "duel") duelGo(k); else startGame(k, op && op.mode === "practice" ? op : null); }
$("#btnRetry").addEventListener("click", function(){ again(lastGameKey, lastOpt); });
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
  drawFever();
  if (RL && RL.wait > 0) drawRelay();
  else if (G.banner>0) drawBanner();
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
function goalOf(){
  var m = G.mode;
  return !m ? S.best[G.key] || 0 : m === "relay" ? S.relay : m === "duel" && DU.sc.length ? DU.sc[0] : 0;
}
function drawHUD(){
  var i;
  ctx.fillStyle="#fff8ec"; ctx.fillRect(0,0,LW,FY);
  for (i=0;i<3;i++){
    var him = U.img(i<G.hearts ? "ui_heart" : "ui_heart0");
    if (him) U.dBox(ctx, him, 26+i*32, 28, 28);
    else { heart(26+i*32,30,12); U.fs(ctx, i<G.hearts?"#ff9fc4":"#e6ddd2", OUT, 2.8); }
  }

  /* 점수 칸 바탕이 최고 기록(대결 2번은 1번 점수)까지 차오르고, 넘으면 진한 노랑이 된다 */
  var now = Math.floor(RL ? RL.score : G.score), goal = goalOf();
  U.rr(ctx,296,12,170,36,15); U.fs(ctx, goal && now > goal ? "#ffd45e" : "#fff", null);
  if (goal && now <= goal && now > 0){
    ctx.save(); U.rr(ctx,296,12,170,36,15); ctx.clip();
    ctx.fillStyle = "#ffeeb5"; ctx.fillRect(296,12,170*now/goal,36);
    ctx.fillStyle = "#f0b429"; ctx.fillRect(296,42,170*now/goal,6); ctx.restore();
  }
  U.rr(ctx,296,12,170,36,15); U.fs(ctx,null,OUT,3);
  var stm = U.img("ui_star"); if (stm) U.dBox(ctx, stm, 318, 30, 26); else { U.starPath(ctx,318,30,11); U.fs(ctx,"#ffd45e",OUT,2.4); }
  ctx.font='23px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
  ctx.textAlign="right"; ctx.textBaseline="middle"; ctx.fillStyle=OUT;
  ctx.fillText(now.toLocaleString(), 456, 30);

  /* 피버 중에는 이 칸에 남은 시간을 보여 준다 — 판 위에 쓰면 '거꾸로' 안내·우두머리 체력을 가렸다 */
  var fv = G.feverT > 0;
  U.rr(ctx,18,60,196,32,14); U.fs(ctx, fv ? "#ffd45e" : G.def.color, OUT, 3);
  U.ctext(ctx, fv ? "피버 ×" + ((G.ab && G.ab.fMul) || 2) + " · " + Math.ceil(G.feverT) + "초" : G.stageName, 116, 77, 17, OUT, null);

  var pg = RL ? Math.min(1, RL.t/LEG) : G.prog;   /* 이어달리기는 다음 게임까지 남은 시간 */
  U.rr(ctx,226,62,240,26,13); U.fs(ctx,"#e6ddd2",OUT,3);
  if (pg > 0.015){
    ctx.save(); U.rr(ctx,226,62,240,26,13); ctx.clip();
    ctx.fillStyle="#7fe0d0"; ctx.fillRect(226,62,240*pg,26); ctx.restore();
    U.rr(ctx,226,62,240,26,13); U.fs(ctx,null,OUT,3);
  }
  U.ctext(ctx, RL ? Math.max(0, Math.ceil(LEG - RL.t)) + "초" : Math.round(pg*100)+"%", 346, 76, 15, OUT, null);

  /* 콤보 — 입체로 세운다.
     평평한 노란 글씨는 배경이 매 게임·매 단계 바뀌는 자리(필드 오른쪽 위)에서
     번번이 묻혔다. 두께(압출) · 위아래 그라데이션 · 굵은 테두리 · 윗면 하이라이트.
     그리고 숫자가 올라가는 순간 잠깐 커졌다 돌아온다 — 움직임이 있어야 눈이 먼저 잡는다.
     같은 자리에 있던 게임별 'n / 12' 숫자는 전부 걷어냈다(겹쳐서 둘 다 안 읽혔다). */
  if (G.combo >= 2 && !(G.banner > 0)){   /* 단계 띠가 지나가는 동안은 겹치지 않게 숨긴다 */
    var ct = G.combo + " 콤보";
    var pop = comboBig > 0 ? comboBig / 0.6 : comboPop / COMBO_POP;   /* 1 → 0 */
    var sc  = 1 + pop * pop * (comboBig > 0 ? 0.6 : 0.26);
    var d, gr;
    ctx.save();
    ctx.translate(LW - 20, FY + 42);
    ctx.scale(sc, sc);
    ctx.font = '34px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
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
  if (bonusT > 0){                                  /* 10콤보마다 보너스 점수 */
    ctx.save(); ctx.globalAlpha = Math.min(1, bonusT * 2.5);
    ctx.font = '24px NotoKR,GameSym,GameEmoji,system-ui,sans-serif'; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeStyle = OUT;
    var by = FY + 84 - (1.4 - bonusT) * 14;
    ctx.strokeText(bonusTxt, LW - 20, by); ctx.fillStyle = "#fff"; ctx.fillText(bonusTxt, LW - 20, by);
    ctx.restore();
  }

  ctx.fillStyle="#fff8ec"; ctx.fillRect(0,FY+FH,LW,LH-FY-FH);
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
  U.ctext(ctx, G.stageTag, LW/2, y+46, 17, OUT, null);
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
window.onInfoOpen = function(){ if (G && !G.over && cur === "game") setPause(true); };
window.onAppPause = function(){ leaveSave(); flush(); Snd.rest(); };
load();
ensureMissions();
ensureWeek();
settleRun();
refreshAll();
go("lobby", false);
document.fonts.ready.then(()=>dispatchEvent(new Event('resize')));   /* 글꼴이 들어온 뒤 자리를 다시 맞춰요 */
})();







