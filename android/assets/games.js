/* 미니27 — 미니게임 2종 (DEV-F)
   공통 계약: 게임은 480×480 필드 안쪽만 그린다. HUD·배너·결과는 app.js가 그린다.
   게임 객체가 노출하는 것:
     hearts score combo bestCombo stageIdx stageName stageTag prog over time shake flash banner
     tap()  update(dt)  drawField(ctx)
   끝나는 조건은 단 하나 — 목숨 3개를 다 쓰면 끝. 단계는 무한히 이어진다. */
(function(global){
"use strict";

var FW = 480, FH = 480;
/* 세로로 긴 판(VOC '화면이 작다'): 보이는 필드는 480×VH. 게임 세계는 그대로 480×480이고,
   옆에서 보는 게임은 세계를 EXT만큼 아래로 내려 위쪽에 하늘을 더 보여 준다. 달려달려는 길이 더 보인다. */
var VH = 680, EXT = VH - FH;
var OUT = "#4a3a2e";
var GIMG = {};
(function(){ if (typeof Image === "undefined") return;
  ["f_apple","f_orange","f_grape","f_cherry","f_banana","f_bomb","f_basket","o_chick","o_squirrel","o_thorn","o_mole","o_fence","o_step","m_boss","m_boss_wind","m_boss_swing","m_boss_hit","m_slime_moon","m_sprout_cave","m_bat_lava","m_sprout_lava","m_slime_snow","m_bat_snow","m_sprout_snow","m_bat_abyss","m_sprout_abyss","m_frog_abyss","m_arrow","m_bullet","m_slash","w_sword","w_dagger","w_bow","w_gun","w_fan","ui_heart","ui_heart0","ui_star","ui_star0","u_dmg","u_speed","u_range","u_walk","u_heal","u_shield","u_push","u_ice","u_dbl","t_tree","t_pine","t_cactus"].forEach(function(k){ var i = new Image(); i.src = "img/"+k+".webp"; GIMG[k] = i; });
  ["snow","night","desert","meadow","space"].forEach(function(k){ ["fl_","wl_"].forEach(function(p){ var i = new Image(); i.src = "img/"+p+k+".webp"; GIMG[p+k] = i; }); });
  ["meadow","desert","snow","night","lava","space","bush"].forEach(function(k){ var i = new Image(); i.src = "img/gr_"+k+".webp"; GIMG["gr_"+k] = i; });
  ["meadow","sky","dusk","space","night","snow","desert","mint","cave","lava","gold","abyss"].forEach(function(k){ var i = new Image(); i.src = "img/bg_"+k+".webp"; GIMG["bg_"+k] = i; }); })();
/* 그림 그리기 — dBox: (x,y) 가운데, 긴 변을 s에 맞춤 / dFoot: 발이 (x,y), 높이 h */
function dBox(ctx, im, x, y, s){
  var k = s / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth*k, h = im.naturalHeight*k;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x-w/2, y-h/2, w, h); ctx.restore();
}
function dFoot(ctx, im, x, y, h, flip){
  var w = im.naturalWidth * h / im.naturalHeight;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -w/2, -h, w, h); ctx.restore();
}
/* 판 높이(480 기준)를 화면에 맞춘다 — 길쭉한 폰은 하늘·길이 더 보이고, 게임 세계(480×480)와 규칙은 그대로 */
function setView(h){ VH = Math.max(680, Math.min(830, Math.round(h))); EXT = VH - FH; }
function gimg(k){ var i = GIMG[k]; return i && i.complete && i.naturalWidth ? i : null; }
var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function lerp(a,b,t){ return a+(b-a)*(t<0?0:t>1?1:t); }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function rnd(a,b){ return a+Math.random()*(b-a); }
function wrapAng(a){ while(a>Math.PI) a-=Math.PI*2; while(a<-Math.PI) a+=Math.PI*2; return a; }
function hitCR(cx,cy,r,rx,ry,rw,rh){
  var nx=clamp(cx,rx,rx+rw), ny=clamp(cy,ry,ry+rh), dx=cx-nx, dy=cy-ny;
  return dx*dx+dy*dy < r*r;
}
function aabb(ax,ay,aw,ah,bx,by,bw,bh){ return ax<bx+bw && ax+aw>bx && ay<by+bh && ay+ah>by; }
function rr(ctx,x,y,w,h,r){
  ctx.beginPath(); ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);     ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function fs(ctx,f,s,lw){
  if (f){ ctx.fillStyle=f; ctx.fill(); }
  if (s){ ctx.strokeStyle=s; ctx.lineWidth=lw||3; ctx.lineJoin="round"; ctx.stroke(); }
}
function circ(ctx,x,y,r){ ctx.beginPath(); ctx.arc(x,y,r,0,6.2832); }
function starPath(ctx,x,y,r){
  ctx.beginPath();
  for (var k=0;k<10;k++){ var a=-Math.PI/2+k*Math.PI/5, q=(k%2===0)?r:r*0.46; ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); }
  ctx.closePath();
}
function ctext(ctx,str,x,y,size,fill,stroke){
  ctx.font=size+'px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
  ctx.textAlign="center"; ctx.textBaseline="middle";
  if (stroke){ ctx.lineWidth=Math.max(4,size*0.26); ctx.strokeStyle=stroke; ctx.lineJoin="round"; ctx.strokeText(str,x,y); }
  ctx.fillStyle=fill; ctx.fillText(str,x,y);
}

/* ══ 배경 ══
   전에는 단색 그라데이션 하나에 점 몇 개가 전부라 어느 게임이든 똑같이 밋밋했다.
   여기서 하늘 → 먼 산 → 가까운 산 → 땅 → 분위기 요소(별·눈·불티…) 다섯 겹을 깔고,
   게임은 테마 이름 하나만 넘긴다. 레이어마다 다른 속도로 흘러 깊이가 생긴다. */
var Scene = (function(){
  var T = {
    meadow:{ sky:["#9FD8FF","#E8F7FF"], far:"#BCE0A2", mid:"#95CE74", top:"#A3D35A", soil:"#8C5F3A", deco:"clouds" },
    dusk:  { sky:["#FFB07C","#FFE3C0"], far:"#E09A7B", mid:"#C97B63", top:"#E8A56E", soil:"#7A4A38", deco:"sun"    },
    snow:  { sky:["#BCD9F2","#F2FAFF"], far:"#D6E7F5", mid:"#BBD2E6", top:"#EAF3FB", soil:"#8FA6BC", deco:"snow"   },
    forest:{ sky:["#16212B","#2F4A54"], far:"#24383A", mid:"#182A29", top:"#3E5C44", soil:"#21201C", deco:"fire"   },
    sky:   { sky:["#7EC8F0","#D8F0FF"], far:"#BFE3F7", mid:"#A5D5F0", top:"#CFEAFB", soil:"#7FA8C4", deco:"clouds" },
    moon:  { sky:["#1B1836","#5B4A70"], far:"#3A3158", mid:"#2A2441", top:"#4A3A52", soil:"#241B2C", deco:"moon"   },
    cave:  { sky:["#161D26","#3E4C59"], far:"#2A3440", mid:"#1D252F", top:"#3A4550", soil:"#222A32", deco:"drip"   },
    lava:  { sky:["#2A1115","#8E3A2B"], far:"#5C2220", mid:"#3A1618", top:"#52262A", soil:"#2A1214", deco:"ember"  },
    abyss: { sky:["#120A20","#4E2259"], far:"#30183F", mid:"#1E1030", top:"#30203E", soil:"#160D22", deco:"rune"   },
    candy: { sky:["#FFD9E8","#FFF4F8"], far:"#FFC2DC", mid:"#FFA9CC", top:"#FFD3E4", soil:"#C97E9F", deco:"bubble" },
    mint:  { sky:["#BFF0E4","#F0FFFB"], far:"#9FE3D2", mid:"#7FD4BF", top:"#B6EADD", soil:"#5FA896", deco:"bubble" },
    grape: { sky:["#C9B6F5","#F0E9FF"], far:"#B49EEE", mid:"#9C83E2", top:"#CBBBF2", soil:"#6E5BA8", deco:"star"   },
    gold:  { sky:["#FFE9A8","#FFF8E0"], far:"#FFD873", mid:"#F5C34A", top:"#FFE49A", soil:"#B8903A", deco:"sun"    },
    night: { sky:["#0F1430","#2A2E5C"], far:"#1E2448", mid:"#151A36", top:"#262B50", soil:"#101428", deco:"star"   },
    desert:{ sky:["#FFDFA0","#FFF4D6"], far:"#EDD08C", mid:"#DCB86C", top:"#E8C87E", soil:"#AF8445", deco:"sun"    },
    space: { sky:["#0D0A1E","#2A2350"], far:"#241E48", mid:"#191436", top:"#2E2758", soil:"#120E26", deco:"star"   },
    /* ── 바다 (어푸어푸) ──
       "배경이 너무 무섭다"는 지적을 받고 다섯 장 전부 밝은 쪽으로 다시 잡았다.
       예전 deep/abyssal 은 하늘값이 #0C3E62 · #03101F 로 사실상 검정이었다 —
       캐릭터도 산호도 검은 판 위의 실루엣이 됐다.
       깊어지는 느낌은 **어둡게**가 아니라 **파랑이 진해지는 것**으로 낸다.
       가장 깊은 단계도 하늘 윗값을 #74CEEF 아래로 내리지 않는다. */
    shallow:{ sky:["#CFF7FF","#78DCF2"], far:"#92E4F4", mid:"#73CFE6", top:"#FBF0D2", soil:"#E3D3A8", deco:"bubble" },
    reef:   { sky:["#B6F0FF","#5FCCEC"], far:"#7CDAEE", mid:"#5CBEDC", top:"#F6E9C4", soil:"#DCC79C", deco:"bubble" },
    kelp:   { sky:["#9FE8FB","#49B9E2"], far:"#69CDE6", mid:"#4AAED2", top:"#EFE0B8", soil:"#CFBA90", deco:"bubble" },
    deep:   { sky:["#89DCF6","#38A6D4"], far:"#57BEE0", mid:"#3B9AC4", top:"#E6D8AE", soil:"#C2AE86", deco:"bubble" },
    abyssal:{ sky:["#74CEEF","#2A8EC2"], far:"#48AEDA", mid:"#2E86B4", top:"#DCCEA4", soil:"#B4A27C", deco:"bubble" }
  };

  /* 시드 난수 — 매 프레임 다시 뽑으면 배경이 지직거린다. 자리는 고정, 움직임만 시간으로. */
  function sr(i){ var x = Math.sin(i*127.1)*43758.5453; return x - Math.floor(x); }

  function hills(ctx, col, baseY, amp, period, off){
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-20, 480);
    for (var x=-20; x<=500; x+=12){
      ctx.lineTo(x, baseY - Math.sin((x+off)/period*6.2832)*amp);
    }
    ctx.lineTo(500, 480); ctx.closePath(); ctx.fill();
  }

  var DECO = {
    clouds: function(ctx, t, sc){
      ctx.fillStyle = "rgba(255,255,255,.85)";
      for (var i=0;i<5;i++){
        var x = ((sr(i)*600 - sc*(0.3+sr(i+9)*0.4)) % 620 + 620) % 620 - 70;
        var y = 26 + sr(i+3)*120, s = 0.6 + sr(i+5)*0.7;
        ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
        ctx.beginPath(); ctx.arc(0,0,20,0,6.2832); ctx.arc(19,5,15,0,6.2832);
        ctx.arc(-19,6,13,0,6.2832); ctx.fill(); ctx.restore();
      }
    },
    sun: function(ctx, t, sc){
      ctx.save(); ctx.globalAlpha = .55;
      ctx.fillStyle = "#FFF3C4"; ctx.beginPath(); ctx.arc(368, 72, 46, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = .9;
      ctx.fillStyle = "#FFE06B"; ctx.beginPath(); ctx.arc(368, 72, 30, 0, 6.2832); ctx.fill();
      ctx.restore();
      DECO.clouds(ctx, t, sc);
    },
    moon: function(ctx, t, sc){
      ctx.fillStyle = "#FFF6D8";
      ctx.beginPath(); ctx.arc(372, 70, 34, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.10)";
      ctx.beginPath(); ctx.arc(362, 62, 7, 0, 6.2832); ctx.arc(382, 80, 5, 0, 6.2832);
      ctx.arc(366, 84, 4, 0, 6.2832); ctx.fill();
      DECO.star(ctx, t, sc);
    },
    star: function(ctx, t, sc){
      for (var i=0;i<34;i++){
        var tw = 0.35 + 0.65*sr(i+3);
        ctx.fillStyle = "rgba(255,255,255," + tw.toFixed(2) + ")";
        var s = sr(i) < 0.18 ? 2.6 : 1.6;
        ctx.fillRect(sr(i)*480, sr(i+40)*250, s, s);
      }
    },
    snow: function(ctx, t, sc){
      ctx.fillStyle = "rgba(255,255,255,.92)";
      for (var i=0;i<30;i++){
        var x = (sr(i)*480 + Math.sin(t*0.7 + i)*14) % 480;
        var y = (sr(i+11)*480 + t*(22 + sr(i)*26)) % 480;
        ctx.beginPath(); ctx.arc(x, y, 1.4 + sr(i+5)*2, 0, 6.2832); ctx.fill();
      }
    },
    fire: function(ctx, t, sc){
      for (var i=0;i<12;i++){
        var x = sr(i)*480, y = 120 + sr(i+7)*200 + Math.sin(t*1.2+i*2)*18;
        var a = 0.25 + 0.75*sr(i+11);
        ctx.fillStyle = "rgba(255,226,120," + a.toFixed(2) + ")";
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.2832); ctx.fill();
      }
    },
    drip: function(ctx, t, sc){
      ctx.fillStyle = "#2A3440";
      for (var i=0;i<9;i++){
        var x = sr(i)*480, h = 26 + sr(i+3)*54;
        ctx.beginPath(); ctx.moveTo(x-11,0); ctx.lineTo(x+11,0); ctx.lineTo(x,h); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(190,225,255,.6)";
      for (var j=0;j<5;j++){
        var dx = sr(j+20)*480, dy = ((t*90 + sr(j)*300) % 320);
        ctx.beginPath(); ctx.ellipse(dx, dy, 1.6, 4, 0, 0, 6.2832); ctx.fill();
      }
    },
    ember: function(ctx, t, sc){
      for (var i=0;i<22;i++){
        var x = (sr(i)*480 + Math.sin(t + i)*10) % 480;
        var y = 460 - ((t*(40+sr(i)*60) + sr(i+9)*460) % 460);
        var a = clamp(y/460, 0, 1);
        ctx.fillStyle = "rgba(255," + Math.round(120+100*a) + ",60," + (0.85*a).toFixed(2) + ")";
        ctx.beginPath(); ctx.arc(x, y, 1.6 + sr(i)*2, 0, 6.2832); ctx.fill();
      }
    },
    rune: function(ctx, t, sc){
      ctx.save();
      for (var i=0;i<7;i++){
        var x = 40 + sr(i)*400, y = 50 + sr(i+13)*210;
        var a = 0.18 + 0.3*Math.abs(Math.sin(t*0.9 + i*1.3));
        ctx.strokeStyle = "rgba(185,167,255," + a.toFixed(2) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 12 + sr(i+2)*16, 0, 6.2832); ctx.stroke();
      }
      ctx.restore();
      DECO.star(ctx, t, sc);
    },
    bubble: function(ctx, t, sc){
      for (var i=0;i<16;i++){
        var x = (sr(i)*480 + Math.sin(t*0.6 + i)*16) % 480;
        var y = 470 - ((t*(26+sr(i)*34) + sr(i+6)*470) % 470);
        ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x, y, 3 + sr(i+4)*7, 0, 6.2832); ctx.stroke();
      }
    }
  };

  function paint(ctx, name, o){
    var th = T[name] || T.meadow;
    o = o || {};
    var gy = o.y == null ? 330 : o.y;
    var t  = o.t || 0, sc = o.scroll || 0;

    var BGM = { meadow:"meadow", sky:"sky", dusk:"dusk", snow:"snow", forest:"night", night:"night", desert:"desert", space:"space", moon:"space", mint:"mint", cave:"cave", lava:"lava", gold:"gold", abyss:"abyss" };
    if (o.only !== "ground"){
    var bi = gimg("bg_" + (BGM[name] || (T[name] ? "" : "meadow")));
    if (bi){
      /* 비율 그대로 덮기(가로가 남으면 가운데만) — 늘려 그리면 그림이 찌그러진다 */
      var bh = gy + 20 + EXT, bk = Math.max(480/bi.naturalWidth, bh/bi.naturalHeight);
      var bw2 = bi.naturalWidth*bk, bh2 = bi.naturalHeight*bk;
      ctx.drawImage(bi, (480-bw2)/2, gy + 20 - bh2, bw2, bh2);
    } else {
    var sky = ctx.createLinearGradient(0,-EXT,0,gy+40);
    sky.addColorStop(0, th.sky[0]); sky.addColorStop(1, th.sky[1]);
    ctx.fillStyle = sky; ctx.fillRect(0,-EXT,480,480+EXT);

    var d = DECO[th.deco]; if (d) d(ctx, t, sc);

    hills(ctx, th.far, gy - 36, 26, 420, -sc*0.28);
    hills(ctx, th.mid, gy - 10, 18, 260, -sc*0.55);
    }
    }
    if (o.only === "sky") return th;

    /* 땅 — 일러스트 바닥 띠를 옆으로 이어 깐다. 그림의 땅 표면(GRT)을 gy에 맞춘다 */
    var GRM = { meadow:"meadow", dusk:"meadow", sky:"meadow", mint:"meadow", candy:"meadow", grape:"meadow",
                desert:"desert", gold:"desert", shallow:"desert", reef:"desert", kelp:"desert", deep:"desert", abyssal:"desert",
                snow:"snow", forest:"night", night:"night", abyss:"desert", cave:"space", lava:"lava", space:"space", moon:"space" };
    var GRT = { meadow:[51,"#845736"], desert:[55,"#CE9657"], snow:[51,"#ADC4CB"], night:[52,"#392C3F"], lava:[53,"#543532"], space:[48,"#573F63"] };
    var gk = GRM[name] || "meadow", gm = gimg("gr_" + gk);
    if (gm){
      var gh = 110, gk2 = gh / gm.naturalHeight, gw = gm.naturalWidth * gk2, gtop = GRT[gk][0] * gk2;
      ctx.fillStyle = GRT[gk][1]; ctx.fillRect(0, gy + gh - gtop - 2, 480, 480);
      var gx = -(((sc % gw) + gw) % gw);
      ctx.save(); ctx.imageSmoothingEnabled = true;
      for (; gx < 480; gx += gw - 1) ctx.drawImage(gm, gx, gy - gtop, gw, gh);
      ctx.restore();
      return th;
    }
    ctx.fillStyle = th.soil; ctx.fillRect(0, gy, 480, 480-gy);
    ctx.fillStyle = th.top;  ctx.fillRect(0, gy, 480, 14);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, gy+1.5); ctx.lineTo(480, gy+1.5); ctx.stroke();

    /* 땅 결 — 흐르는 느낌이 있어야 달리는 게 보인다 */
    ctx.fillStyle = "rgba(0,0,0,.10)";
    var off = -(sc % 52);
    for (var i=0;i<11;i++){
      ctx.beginPath(); ctx.ellipse(off + i*52, gy + 32, 9, 3.4, 0, 0, 6.2832); ctx.fill();
    }
    return th;
  }

  return { paint:paint, themes:T, rnd:sr, hills:hills };
})();

/* 마지막 단계를 넘기면 번호를 더 붙이지 않는다. 그 뒤는 전부 '무한 모드' —
   목숨 셋이 다 빠질 때까지 점점 빨라지고, 목표는 최고 점수 하나다.
   "무한 1 · 무한 2 · 무한 3"은 단계가 계속 있는 것처럼 보여서 걷어냈다. */
function stLabel(i, st){ return i < st.length ? ((i+1) + "단계 · " + st[i].nm) : "무한 모드"; }
function stSub(i, st){   return i < st.length ? st[i].nm : "더 빨라져요"; }
function stTag(i, st){   return i < st.length ? st[i].tg : "기록 도전! 코인은 5단계까지만 받아요"; }
/* 무한 모드: 상한에 닿은 뒤에도 단계마다 1%씩 아주 천천히 (최대 2배) — 달려달려와 같은 방식 */
function endless(cap, v, over){ return Math.min(2.0, Math.min(cap, v) + Math.max(0, over-9)*0.01); }
/* 한 단계 안에서도 시간이 지날수록 조금씩 빨라진다 (40초에 +8%까지) */
function ramp(g){ return 1 + Math.min(0.08, (g.stT || 0) * 0.002); }
/* 단계가 넘어가는 순간 — 네 게임이 같은 느낌이어야 한다: 배경은 서서히(또는 앞에서부터) 바뀌고,
   속도는 EASE초 동안 이어지고, 캐릭터는 제자리에서 계속 움직인다 */
var EASE = 1.2;
function smooth(x){ x = clamp(x, 0, 1); return x*x*(3-2*x); }
function easeV(g, v){
  if (g.vFrom && g.inT < EASE) v = lerp(g.vFrom, v, smooth(g.inT/EASE));
  g.vNow = v; return v;
}
/* edge를 주면 땅은 그 x좌표 오른쪽부터 새 단계 땅이다 (달리는 게임) */
function paintShift(ctx, g, o, edge){
  if (!g.bgWas || (edge == null ? g.inT >= EASE : edge < -90)){ g.bgWas = null; Scene.paint(ctx, g.bgNow, o); return; }
  var k = smooth(g.inT/EASE), i, x0;
  function part(name, only, a){ ctx.save(); ctx.globalAlpha = a; o.only = only; Scene.paint(ctx, name, o); ctx.restore(); }
  part(g.bgWas, "sky", 1); part(g.bgNow, "sky", k);
  part(g.bgWas, "ground", 1);
  if (edge == null){ part(g.bgNow, "ground", k); return; }
  for (i=0;i<9;i++){                       /* 경계 160px은 여덟 줄로 나눠 섞는다 */
    x0 = edge - 80 + i*20;
    if (x0 >= FW || (i < 8 && x0 + 20 <= 0)) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, -EXT, i < 8 ? 20 : FW + 200, VH); ctx.clip();
    part(g.bgNow, "ground", (i+1)/9); ctx.restore();
  }
}
function setStage(g, i, st){
  var nb = st[Math.min(i, st.length-1)].bg;
  if (typeof nb === "string"){ g.bgWas = i > 0 && g.bgNow !== nb ? g.bgNow : null; g.bgNow = nb; }
  g.vFrom = i > 0 ? g.vNow || 0 : 0; g.inT = 0;
  g.stT = 0;
  g.stageName = stLabel(i, st); g.stageTag = stTag(i, st); g.bannerSub = stSub(i, st);
  g.endless = i >= st.length;
  var hl = g.ab && g.ab.heal;                          /* 캐릭터 능력: 정해진 단계에 닿으면 하트 1개 */
  if (hl && hl.indexOf(i) >= 0 && g.hearts < 3 && !g.over){ g.hearts++; g.pop(240, 260, "하트 회복!", "#ff9fc4"); }
  if (g.endless && g.coinScore == null) g.coinScore = Math.floor(g.score);   /* 무한 모드는 기록용 — 코인은 여기까지의 점수로만 */
}

/* 공통 베이스 */
function Base(char){
  this.char = char;
  this.mult = char ? char.mult : 1;
  this.ctl  = char ? (char.ctl || 1) : 1;
  this.hearts = 3; this.score = 0; this.combo = 0; this.bestCombo = 0;
  this.stageIdx = 0; this.prog = 0; this.over = false; this.time = 0;
  this.shake = 0; this.flash = 0; this.banner = 0; this.bannerSub = "";
  this.inv = 0; this.parts = []; this.pops = [];
  this.stars = 0;
}
Base.prototype.addScore = function(v){
  var e = this.ab && this.ab.early;                    /* 캐릭터 능력: 3단계까지 점수를 더 */
  this.score += v * (this.unit || 1) * this.mult * (e && this.stageIdx < 3 ? e : 1);
};
Base.prototype.burst = function(x,y,c,n){
  for (var i=0;i<(n||9);i++){
    if (this.parts.length >= 160) return;   /* 입자 상한 — 오래 해도 느려지지 않게 */
    var a=Math.random()*6.2832, s=rnd(55,185);
    this.parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.55,max:.55,c:c,r:3.4});
  }
};
Base.prototype.pop = function(x,y,t,c){ if (this.pops.length >= 20) this.pops.shift(); this.pops.push({x:x,y:y,t:t,life:.9,c:c||"#ffd45e"}); };
/* 캐릭터 머리 위 — 게임마다 좌표가 달라서 한곳에서 정한다 */
Base.prototype.headPop = function(t, c){
  var k = this.key, x = k === "neomeo" ? this.x : this.px;
  var y = k === "neomeo" ? this.y-82 : k === "dalyeo" ? this.py-40 : k === "meogeo" ? EA.MY-74 : MJ.GY-94;
  this.pop(x, y, t, c); this.pops[this.pops.length-1].me = 1;   /* 캐릭터를 따라간다 */
};
Base.prototype.hurt = function(){
  if (this.god) return;                 /* 관리자 무적 */
  if (this.inv > 0 || this.over) return;
  if (this.feverT > 0) return;          /* 피버 중엔 안 다친다 */
  var ab = this.ab || {};
  if (this.shield > 0){                 /* 캐릭터 능력: 보호막 */
    this.shield--; this.inv = 1.2 * (ab.inv || 1);
    this.headPop("보호막!", "#7fd4ff"); return;
  }
  this.hearts--; this.inv = 1.7 * (ab.inv || 1); this.flash = 1; this.combo = 0;
  if (this.hearts <= 0 && this.revive > 0){   /* 캐릭터 능력: 다시 일어나기 */
    this.revive--; this.hearts = 1; this.inv = 2.4;
    this.headPop("다시 일어났어요!", "#ffd45e"); return;
  }
  this.headPop("하트 -1", "#ff8d7a");
  /* 화면 흔들림은 사용자 규칙으로 없앴다 (shake는 항상 0) */
  if (this.hearts <= 0){ this.over = true; this.endedAt = this.time; }
};
Base.prototype.tickCommon = function(dt){
  /* 일시정지·다른 앱에 갔다 오면 실제 시간 공백이 생긴다 → 재개 직후 0.6초 유예 */
  var now = (typeof performance !== "undefined") ? performance.now() : 0;
  if (this._real && now - this._real > 300) this.grace = 0.6;
  this._real = now;
  this.grace = Math.max(0, (this.grace || 0) - dt);
  this.stT = (this.stT || 0) + dt;
  this.inT = (this.inT || 0) + dt;
  this.soft = Math.max(0, (this.soft || 0) - dt);   /* 단계가 막 바뀐 동안의 유예 — 맞은 모습(inv)으로 보이지 않게 따로 센다 */
  this.flash = Math.max(0, this.flash - dt*3);
  this.shake = 0;                        /* 흔들림 기능 제거 — 어느 게임이 값을 넣어도 화면은 안 흔들린다 */
  this.inv   = Math.max(0, this.inv - dt);
  this.banner = Math.max(0, this.banner - dt);
  var i;
  for (i=this.parts.length-1;i>=0;i--){
    var p=this.parts[i];
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=.91; p.vy*=.91; p.life-=dt;
    if (p.life<=0) this.parts.splice(i,1);
  }
  for (i=this.pops.length-1;i>=0;i--){
    this.pops[i].y-=34*dt; this.pops[i].life-=dt;
    if (this.pops[i].me) this.pops[i].x = this.key === "neomeo" ? this.x : this.px;
    if (this.pops[i].life<=0) this.pops.splice(i,1);
  }
};
Base.prototype.drawFx = function(ctx){
  var i;
  for (i=0;i<this.parts.length;i++){
    var p=this.parts[i];
    ctx.globalAlpha=p.life/p.max; circ(ctx,p.x,p.y,p.r); ctx.fillStyle=p.c; ctx.fill();
  }
  ctx.globalAlpha=1;
};
Base.prototype.drawPops = function(ctx){
  for (var i=0;i<this.pops.length;i++){
    var q=this.pops[i];
    ctx.globalAlpha=Math.min(1,q.life*1.7);
    ctext(ctx,q.t,q.x,q.y,20,q.c,OUT);
  }
  ctx.globalAlpha=1;
};

/* ════════════════════════════════════════════════════════
   01 달려달려 — 화면이 90도씩 돌아가는 러너
   ════════════════════════════════════════════════════════ */
var DD = {
  key:"dalyeo", name:"달려달려", color:"#ff9fc4",
  desc:"터치로 좌우만. 단계마다 화면이 90도씩 돌아가요",
  hint:"터치하면 방향이 바뀌어요",
  R:14, CW:360, BACK:150,
  /* v15 배경 재설계 — "게임은 재미있는데 배경이나 주변이 너무 촌스럽다"
     무엇이 촌스러웠는지 하나씩 적어 두고 하나씩 고쳤다:
       (1) 트랙이 단색 판 + 회색 타원 얼룩이었다 → 얼룩을 지우고 테마 소품으로
       (2) 속도감을 **가로** 흰 띠로 냈다 → 달리는 방향(세로)의 질주선으로
       (3) 쿠키 벽이 매번 무작위 파스텔 5색이라 어느 배경에도 안 붙었다 → 테마마다 3색 고정
       (4) 밤숲·우주가 탁한 진흙색이었다 → 하늘에 그라데이션을 주고 채도를 올렸다
       (5) 길가 소품이 화면 밖 가장자리에 있어 안 보였다 → 트랙 가까이, 크게
     bg: sky는 [위, 아래] 두 색. ink는 그 테마의 어두운 색(소품 테두리). */
  stages:[
    { nm:"정방향", tg:"터치하면 방향이 바뀌어요",       deg:0,   dist:8100,  sp:[230,262], st:215, gt:[1.60,1.30], hole:[190,150],
      bg:{ a:"#9FD75E", b:"#7CBE45", sky:["#CFEFF7","#EAF8D4"], ink:"#4C7A2E", nm:"초원",
           wall:["#FFE2A8","#FFC9A0","#FFF1D2"] } },
    { nm:"90도",   tg:"화면이 90도 돌았어요",    deg:90,  dist:9450, sp:[250,282], st:228, gt:[1.45,1.20], hole:[176,140],
      bg:{ a:"#F2D894", b:"#E0BE69", sky:["#FFE3A6","#FFF6DC"], ink:"#A87B36", nm:"사막",
           /* 모래 트랙 위에 연한 모래색 벽을 올렸더니 벽인지 바닥인지 구분이 안 됐다.
              벽은 트랙보다 반드시 진해야 한다. */
           wall:["#F09A52","#FFC078","#D97B36"] } },
    { nm:"180도",  tg:"위아래가 뒤집혔어요",     deg:180, dist:10800, sp:[268,300], st:240, gt:[1.26,1.05], hole:[162,126],
      bg:{ a:"#EAF3FC", b:"#CFE2F2", sky:["#A8D8F7","#E8F5FF"], ink:"#6D90AE", nm:"눈밭",
           /* 흰 트랙 위의 흰 벽 — 아홉 번째로 저지른 같은 실수다. 벽은 파랗게. */
           wall:["#7FC4EC","#A8DCF7","#5FA8D8"] } },
    { nm:"270도",  tg:"반대쪽으로 90도",       deg:270, dist:12150, sp:[288,320], st:252, gt:[1.18,0.98], hole:[160,124],
      bg:{ a:"#6FB36A", b:"#4F8F55", sky:["#2E5A6E","#5E9A86"], ink:"#2C5234", nm:"밤숲",
           wall:["#FFE0B0","#F3B37A","#FFD08A"] } },
    { nm:"랜덤",   tg:"화면이 계속 돌아가요",  deg:0,   dist:13500, sp:[300,336], st:264, gt:[1.10,0.92], hole:[166,130], rand:[3.5,5],
      bg:{ a:"#6E62B8", b:"#52479A", sky:["#2A2150","#5B4A96"], ink:"#2E2558", nm:"우주",
           wall:["#FFD7F0","#C9B6FF","#A8E8FF"] } }
  ]
};

function makeDalyeo(char){
  var g = new Base(char);
  var CW = DD.CW, R = DD.R;
  g.key = DD.key; g.name = DD.name;
  g.px = CW/2; g.py = 0; g.steer = 1;
  g.ang = 0; g.angTo = 0; g.randT = 0; g.warn = 0;
  g.obs = []; g.gems = []; g.paws = []; g.pawAcc = 0;
  var FAR = 520, TURN = .8;
  g.streak = 60;
  g.traveled = 0; g.lastHole = null; g.fUp = -400; g.bob = 0; g.anim = 0; g.grace = 0;

  function cfg(){
    var i = Math.min(g.stageIdx, DD.stages.length-1);
    var s = DD.stages[i];
    var over = Math.max(0, g.stageIdx - (DD.stages.length-1));
    /* 무한 11번째까지 1.6배, 그 뒤로도 단계마다 1%씩 아주 천천히 (최대 2.2배) — 끝없는 판 방지 */
    var boost = Math.min(2.2, Math.min(1.6, 1 + 0.10*over) + Math.max(0, over-11)*0.01);
    return { s:s, boost:boost*ramp(g), rand: s.rand || (over>0 ? [3.2,4.6] : null) };
  }
  function enter(i){
    var c, s, was = i > 0 ? cfg().s.bg : null;
    g.stageIdx = i; c = cfg(); s = c.s;
    /* 단계가 넘어가는 순간을 이어 준다: 새 풍경은 화면 밖 앞쪽(FAR)에서 시작해 달려 들어가고,
       속도와 회전은 뚝 바뀌지 않고 서서히 바뀐다 */
    g.bgOld = was && was !== s.bg ? was : null; g.bgY = g.py - FAR;
    g.rotF = g.ang;
    /* 단계가 바뀌어도 캐릭터 자리·남은 장애물은 그대로 — 순간이동 없음.
       좌표계를 0으로 당기지 않고 거리만 새로 센다. */
    if (i === 0){ g.px=CW/2; g.py=0; g.steer=1; g.fUp=-400; g.lastHole=null; g.obs=[]; g.gems=[]; g.paws=[]; }
    else { g.lastHole = g.obs.length ? g.lastHole : g.px; g.fUp = Math.min(g.fUp, g.py - 520); }
    g.traveled=0;
    g.grace=Math.max(g.grace||0,TURN); g.banner=1.3; g.warn=0;
    setStage(g, i, DD.stages);
    g.angTo = (c.rand ? Math.floor(Math.random()*4) : s.deg/90) * Math.PI/2;
    if (c.rand) g.randT = rnd(c.rand[0], c.rand[1]);
    if (i > 0) turnSafe();
  }
  enter(0);
  g._enter = enter;

  /* 화면이 도는 동안과 다 돈 직후에는 부딪혀도 다치지 않는다 (앞이 안 보일 때 맞는 건 실력이 아니다).
     회전이 끝날 때 코앞에 벽이 있으면 그 벽 하나만 더 지나갈 때까지 봐 준다 — 다음 벽까지는 늘 0.6초 넘게 남는다 */
  function turnSafe(){ g.turnT = TURN; g.soft = Math.max(g.soft || 0, TURN + .5); }
  function turnEnd(speed){
    var left = .2, i, t;
    for (i=0;i<g.obs.length;i++){
      t = (g.py - g.obs[i].y + 46)/speed;               /* 이 벽을 다 지나가기까지 남은 시간 */
      if (t > left && t - 92/speed < .5) left = t;
    }
    g.soft = left;
  }

  g.tap = function(){ if (g.over) return; g.steer *= -1; g.bob = 1; };

  function spawnBar(y, holeW, reach){
    var lo = holeW/2 + 28, hi = CW - holeW/2 - 28;
    var last = (g.lastHole===null) ? clamp(g.px, lo, hi) : g.lastHole;
    var a = Math.max(lo, last-reach), b = Math.min(hi, last+reach);
    if (a > b){ a = lo; b = hi; }
    var hx = rnd(a,b);
    g.lastHole = hx;
    g.obs.push({ y:y, hx:hx, hw:holeW, seed:Math.floor(Math.random()*5) });
    g.gems.push({ x:hx, y:y });
  }
  function rects(o){
    var l=o.hx-o.hw/2, r=o.hx+o.hw/2;
    return [[0,o.y-15,l,30],[r,o.y-15,CW-r,30]];
  }

  g.update = function(dt){
    g.tickCommon(dt);
    g.bob = Math.max(0, g.bob - dt*4);
    g.anim += dt;
    var d = wrapAng(g.angTo - g.ang);
    if (g.inT < TURN) g.ang = g.rotF + wrapAng(g.angTo - g.rotF) * smooth(g.inT/TURN);
    else if (Math.abs(d) > 0.0005) g.ang += d * (1 - Math.pow(0.008, dt));
    if (g.over) return;
    g.time += dt;

    var c = cfg(), s = c.s;
    var t = clamp(g.traveled / s.dist, 0, 1);
    g.prog = t;
    var speed = easeV(g, lerp(s.sp[0], s.sp[1], t) * c.boost);
    g.streak += (clamp(60 + t*70, 60, 140) - g.streak) * Math.min(1, dt*3);
    if (g.bgOld && g.bgY - g.py > 460) g.bgOld = null;      /* 지난 풍경이 화면 뒤로 다 지나갔다 */
    var steerV = s.st * c.boost;   /* 이동 속도 능력은 뺐다 — 빠를수록 구멍을 지나쳐 오히려 점수가 낮았다(12/23 테스트) */
    var gapT  = Math.max(0.85, lerp(s.gt[0], s.gt[1], t) - 0.02*Math.max(0, g.stageIdx-4));
    var gap   = speed * gapT;
    var holeW = lerp(s.hole[0], s.hole[1], t);
    var live  = g.banner <= 0.55;        /* 띠가 아직 보이는 동안에도 게임은 다시 흐른다 */

    if (c.rand && live){
      g.randT -= dt;
      g.warn = g.randT < 0.8 ? 1 : 0;
      if (g.randT <= 0){
        var cur = Math.round(g.angTo/(Math.PI/2)) % 4, nx;
        cur = ((cur%4)+4)%4;
        do { nx = Math.floor(Math.random()*4); } while (nx === cur);
        g.angTo = nx*Math.PI/2; turnSafe();
        g.randT = rnd(c.rand[0], c.rand[1]);
        g.warn = 0;
      }
    }

    g.py -= speed*dt;
    if (g.turnT > 0){ g.turnT -= dt; if (g.turnT <= 0) turnEnd(speed); }
    g.px += g.steer * steerV * dt;
    var wall = 20 + R;
    if (g.px < wall){ g.px = wall; g.steer = 1; }
    if (g.px > CW-wall){ g.px = CW-wall; g.steer = -1; }
    g.traveled += speed*dt;
    g.addScore(speed*dt*0.1);

    g.pawAcc += speed*dt;
    if (g.pawAcc > 32){ g.pawAcc = 0; g.paws.push({x:g.px,y:g.py,s:g.steer,life:1}); }
    for (var k=g.paws.length-1;k>=0;k--){ g.paws[k].life -= dt*.55; if (g.paws[k].life<=0) g.paws.splice(k,1); }

    if (live){
      var reach = gapT * steerV * 0.85;
      while (g.fUp > g.py - 620){ g.fUp -= gap; spawnBar(g.fUp, holeW, reach); }
    }

    var i, j;
    for (i=g.obs.length-1;i>=0;i--){
      var o=g.obs[i], dy=o.y-g.py;
      if (dy > 420){ g.obs.splice(i,1); continue; }
      if (Math.abs(dy) < 46 && g.inv <= 0 && !(g.grace > 0) && !(g.soft > 0)){
        var rs = rects(o);
        for (j=0;j<2;j++){
          if (rs[j][2] > 0 && hitCR(g.px,g.py,R,rs[j][0],rs[j][1],rs[j][2],rs[j][3])){
            g.burst(g.px,g.py,"#ff8d7a",14); g.hurt(); break;
          }
        }
      }
    }
    for (i=g.gems.length-1;i>=0;i--){
      var gm=g.gems[i];
      if (Math.hypot(gm.x-g.px, gm.y-g.py) < R+13){
        g.combo++; if (g.combo>g.bestCombo) g.bestCombo=g.combo;
        g.stars++;
        var gain = 60 + (Math.min(g.combo,30)-1)*20;
        g.addScore(gain);
        g.burst(gm.x,gm.y,"#ffd45e",9);
        g.pop(gm.x,gm.y-34,"+"+Math.round(gain*g.mult),"#ffd45e");
        g.gems.splice(i,1); continue;
      }
      if (gm.y - g.py > R+13){ if (!(g.soft > 0)) g.combo = 0; g.gems.splice(i,1); }   /* 놓치면 콤보 끊김 (화면이 돌 때는 빼고) */
    }

    if (live && g.traveled >= s.dist){
      g.addScore(1200);
      enter(g.stageIdx + 1);
    }
  };

  /* 쿠키 — 색은 단계가 정한다.
     예전엔 무작위 파스텔 5색을 돌려 써서, 초원에도 우주에도 같은 분홍·하늘색이 박혔다.
     벽이 배경과 따로 노는 게 '촌스럽다'의 큰 몫이었다. */
  var WALL = "";   /* 지금 단계의 벽 그림: 덤불·바위·눈덩이·버섯·소행성 */
  function cookie(ctx,x,y,r,seed,pal){
    var wi = gimg(WALL);
    if (wi){
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.translate(x, y); if (seed % 2) ctx.scale(-1, 1);
      ctx.drawImage(wi, -r*1.2, -r*1.2, r*2.4, r*2.4); ctx.restore(); return;
    }
    var cols = pal || ["#FFE2A8","#FFC9A0","#FFF1D2"];
    circ(ctx,x,y,r); fs(ctx, cols[seed % cols.length], OUT, 3);
    ctx.fillStyle="rgba(74,58,46,.30)";
    for (var k=0;k<3;k++){
      var a=seed*1.7+k*2.2;
      ctx.beginPath(); ctx.arc(x+Math.cos(a)*r*.42, y+Math.sin(a)*r*.42, r*.16, 0, 6.2832); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x-r*.28,y-r*.34,r*.32,Math.PI*1.08,Math.PI*1.78);
    ctx.strokeStyle="rgba(255,255,255,.72)"; ctx.lineWidth=2.6; ctx.stroke();
  }

  /* 길가 소품 — 트랙 바로 옆에, 알아볼 만한 크기로.
     예전엔 x=-18 / CW+18 에 4~7px 짜리를 찍어서 화면 가장자리에서 점처럼 보였다. */
  function roadside(ctx, deco, ink, sd){
    var i;
    var RSK = { "초원":"t_tree", "사막":"t_cactus", "눈밭":"t_pine", "밤숲":"t_pine" }, rim = RSK[deco] && gimg(RSK[deco]);
    if (rim){
      ctx.save();
      if (deco === "밤숲") ctx.filter = "brightness(.72) saturate(.85)";
      dFoot(ctx, rim, 0, 14, deco === "사막" ? 40 : 50, sd % 2 === 1);
      ctx.restore(); return;
    }
    if (deco === "초원"){
      ctx.fillStyle = "#5E9A3E";
      ctx.beginPath(); ctx.moveTo(0,-30); ctx.lineTo(15,7); ctx.lineTo(-15,7); ctx.closePath();
      fs(ctx,"#6CB048",ink,2.4);
      ctx.beginPath(); ctx.moveTo(0,-19); ctx.lineTo(11,4); ctx.lineTo(-11,4); ctx.closePath();
      fs(ctx,"#8ACB5E",null,0);
      rr(ctx,-3.5,6,7,10,2); fs(ctx,"#8A5A32",ink,2);
    } else if (deco === "사막"){
      rr(ctx,-6,-26,12,34,6); fs(ctx,"#7FBF5A",ink,2.4);
      rr(ctx,-17,-16,11,7,3.5); fs(ctx,"#7FBF5A",ink,2.4);
      rr(ctx,-17,-21,7,12,3.5); fs(ctx,"#7FBF5A",ink,2.4);
      rr(ctx,6,-20,11,7,3.5);  fs(ctx,"#7FBF5A",ink,2.4);
      rr(ctx,10,-27,7,14,3.5); fs(ctx,"#7FBF5A",ink,2.4);
    } else if (deco === "눈밭"){
      circ(ctx,0,2,11);   fs(ctx,"#FFFFFF",ink,2.4);
      circ(ctx,0,-12,8);  fs(ctx,"#FFFFFF",ink,2.4);
      ctx.fillStyle=ink;
      circ(ctx,-3,-14,1.3); ctx.fill(); circ(ctx,3,-14,1.3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0,-11.5); ctx.lineTo(6,-10); ctx.lineTo(0,-9);
      ctx.closePath(); fs(ctx,"#FF9F3C",null,0);
    } else if (deco === "밤숲"){
      rr(ctx,-4,-6,8,16,2); fs(ctx,"#6A4A2E",ink,2.2);
      for (i=0;i<3;i++){
        ctx.beginPath();
        ctx.moveTo(0,-32+i*9); ctx.lineTo(13-i*1.5,-12+i*9); ctx.lineTo(-13+i*1.5,-12+i*9);
        ctx.closePath(); fs(ctx, i?"#3E7A4E":"#4F9460", ink, 2.2);
      }
    } else {                                     /* 우주 — 떠다니는 작은 별과 돌 */
      if (sd % 3 === 0){
        starPath(ctx,0,0,10); fs(ctx,"#FFE07A",ink,2.2);
      } else {
        circ(ctx,0,0,9); fs(ctx,"#8C7FD6",ink,2.2);
        ctx.fillStyle="rgba(255,255,255,.35)";
        circ(ctx,-3,-3,3); ctx.fill();
      }
    }
  }

  /* 바닥은 단계마다 한 번만 작은 캔버스에 그려 두고 이어 붙인다 (매번 무늬·그라데이션을 칠하면 느린 폰에서 끊긴다) */
  var floors = {};
  function floorTile(k, bg){
    var im = gimg("fl_" + k), id = k + (im ? 1 : 0);
    if (floors[id]) return floors[id];
    var c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = CW; c.height = im ? im.naturalHeight : 240;
    function fill(st){ x.fillStyle = st; x.fillRect(0, 0, CW, c.height); }
    var tg = x.createLinearGradient(0,0,CW,0);
    tg.addColorStop(0, bg.b); tg.addColorStop(.22, bg.a);
    tg.addColorStop(.78, bg.a); tg.addColorStop(1, bg.b); fill(tg);
    if (im){
      fill(x.createPattern(im, "repeat"));
      var e = x.createLinearGradient(0,0,CW,0);
      e.addColorStop(0,"rgba(40,30,25,.18)"); e.addColorStop(.12,"rgba(40,30,25,0)");
      e.addColorStop(.88,"rgba(40,30,25,0)"); e.addColorStop(1,"rgba(40,30,25,.18)"); fill(e);
    }
    floors[id] = c; return c;
  }

  g.drawField = function(ctx){
    var bg = cfg().s.bg || DD.stages[0].bg;
    var old = g.bgOld;
    function at(y){ return old && y > g.bgY ? old : bg; }       /* 그 자리의 풍경: 경계 뒤쪽은 아직 지난 단계 */
    /* 화면 전체가 돌아가는 게임이라 풍경을 겹겹이 깔 수가 없다.
       대신 '하늘 / 길가 / 트랙 바닥 / 질주선 / 가장자리' 다섯 겹으로 입체를 만든다. */
    function paintSky(sky){
      if (typeof sky === "string") sky = [sky, sky];
      var skg = ctx.createLinearGradient(0,0,0,VH);
      skg.addColorStop(0, sky[0]); skg.addColorStop(1, sky[1]);
      ctx.fillStyle = skg; ctx.fillRect(0,0,FW,VH);
    }
    if (old) paintSky(old.sky);
    ctx.save();
    if (old) ctx.globalAlpha = smooth((g.bgY + FAR - g.py)/(FAR + 150));
    paintSky(bg.sky);
    ctx.restore();

    ctx.save();
    ctx.translate(FW/2, VH/2);
    ctx.rotate(g.ang);
    ctx.translate(0, DD.BACK);
    ctx.translate(-CW/2, -g.py);

    var i, j, y;
    var top = g.py - 620, hgt = 1240;

    /* 길가 — 트랙 바로 바깥. 소품이 트랙 밑으로 들어가지 않게 먼저 그린다. */
    var sBase = Math.floor(top/150)*150;
    for (i=0;i<12;i++){
      var sy2 = sBase + i*150, sd = Math.abs(Math.floor(sy2/150));
      for (j=0;j<2;j++){
        if ((sd+j) % 3 === 2) continue;                  /* 듬성듬성 */
        var sx2 = j ? CW + 30 + (sd*13)%18 : -30 - (sd*11)%18;
        ctx.save();
        var ry = sy2 + (sd*37)%110, rb = at(ry);
        ctx.translate(sx2, ry);
        roadside(ctx, rb.nm, rb.ink || OUT, sd+j);
        ctx.restore();
      }
    }

    /* 트랙 바닥 — 가운데가 밝고 가장자리로 갈수록 어두워진다 */
    ctx.fillStyle = "rgba(40,30,25,.16)";
    ctx.fillRect(-9, top, 9, hgt); ctx.fillRect(CW, top, 9, hgt);
    var FLK = { "초원":"meadow", "사막":"desert", "눈밭":"snow", "밤숲":"night", "우주":"space" };
    function paintFloor(b){
      var tile = floorTile(FLK[b.nm], b), fy = Math.floor(top/tile.height)*tile.height;
      for (; fy < top + hgt; fy += tile.height) ctx.drawImage(tile, 0, fy, CW, tile.height + 1);
    }
    function wallAt(y){ var b = at(y); WALL = "wl_" + FLK[b.nm]; return b.wall; }
    if (old){
      paintFloor(old);
      /* 경계 160px은 여덟 줄로 나눠 서서히 섞는다 */
      for (i=0;i<9;i++){
        var y0 = i < 8 ? g.bgY + 80 - (i+1)*20 : top, y1 = g.bgY + 80 - i*20;
        if (y1 <= top || y0 >= top + hgt) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(0, y0, CW, y1 - y0); ctx.clip();
        ctx.globalAlpha = (i+1)/9; paintFloor(bg); ctx.restore();
      }
    } else paintFloor(bg);

    /* 질주선 — 속도는 **달리는 방향**으로 읽혀야 한다.
       예전엔 가로 흰 띠라서 속도가 아니라 줄무늬 얼룩으로 보였다. */
    ctx.save();
    ctx.beginPath(); ctx.rect(0, top, CW, hgt); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,.10)";
    for (i=0;i<7;i++) ctx.fillRect(18 + i*48, top, 10, hgt);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    var dBase = Math.floor((g.py-620)/80)*80;
    for (i=0;i<17;i++) rr(ctx, CW/2-4, dBase + i*80, 8, 40, 4), ctx.fill();
    /* 흐른 거리에 맞춰 흘러가는 짧은 선 — 빠를수록 길어진다 */
    var streak = g.streak;
    ctx.fillStyle = "rgba(255,255,255,.14)";
    for (i=0;i<10;i++){
      var ly = dBase + ((i*173 + Math.floor(g.py*1.6)) % 1300) - 60;
      var lx = 24 + ((i*97) % (CW-56));
      rr(ctx, lx, ly, 5, streak, 2.5); ctx.fill();
    }
    ctx.restore();
    for (i=0;i<g.paws.length;i++){
      var pw=g.paws[i];
      ctx.globalAlpha=pw.life*.5; ctx.fillStyle="#fff8ec";
      ctx.beginPath(); ctx.ellipse(pw.x-pw.s*5,pw.y,4,5,0,0,6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(pw.x+pw.s*3,pw.y+6,3.4,4.2,0,0,6.2832); ctx.fill();
    }
    ctx.globalAlpha=1;

    var startY = Math.floor((g.py-620)/42)*42;
    for (y=startY; y<g.py+420; y+=42){
      var sd=Math.abs(Math.floor(y/42));
      var wall = wallAt(y);
      cookie(ctx,0,y,20,sd,wall); cookie(ctx,CW,y,20,sd+2,wall);
    }
    for (i=0;i<g.obs.length;i++){
      var o=g.obs[i], rs=rects(o); wall = wallAt(o.y);
      for (j=0;j<2;j++){
        var r=rs[j]; if (r[2]<=0) continue;
        var n=Math.max(1,Math.round(r[2]/34));
        for (var cI=0;cI<n;cI++) cookie(ctx, r[0]+(cI+.5)*(r[2]/n), o.y, 17, o.seed+cI+j, wall);
      }
    }
    for (i=0;i<g.gems.length;i++){
      var gm=g.gems[i], pulse=1;   /* 일시정지면 멈춘다 */
      var gi = gimg("ui_star");   /* 점수를 주는 별 — 보석 그림은 재화로 오해해서 바꿨다 */
      if (gi){ ctx.save(); ctx.translate(gm.x, gm.y); ctx.rotate(-g.ang); dBox(ctx, gi, 0, 0, 30); ctx.restore(); }
      else { starPath(ctx,gm.x,gm.y,12*pulse); fs(ctx,"#ffd45e",OUT,2.5); }
    }
    g.drawFx(ctx);

    /* 무적 표시는 깜빡임 대신 반투명 유지 (빠른 깜빡임 금지) */
    if (!g.over){
      ctx.save(); ctx.translate(g.px,g.py); ctx.rotate(-g.ang);
      if (g.inv > 0) ctx.globalAlpha = .5;
      else if (g.grace > 0 || g.soft > 0) ctx.globalAlpha = 1 - .5*smooth(Math.max(g.grace, g.soft || 0)/.4)*(g.turnT > 0 ? smooth((TURN - g.turnT)/.2) : 1);
      Chars.drawChar(ctx, g.char, g.cos, { scale:1.38, bob:g.bob, tilt:g.steer, pose:g.inv>0?"hit":"walk" });
      ctx.restore();
    }
    for (i=0;i<g.pops.length;i++){
      var q=g.pops[i];
      ctx.save(); ctx.translate(q.x,q.y); ctx.rotate(-g.ang);
      ctx.globalAlpha=Math.min(1,q.life*1.7);
      ctext(ctx,q.t,0,0,17,q.c,OUT);
      ctx.restore();
    }
    ctx.globalAlpha=1;
    ctx.restore();

    if (g.warn){                                 /* 회전 예고 — 깜빡이지 않고 0.8초 동안 서서히 진해진다 */
      ctx.save(); ctx.globalAlpha = clamp(1 - g.randT/0.8, 0.25, 1);
      ctx.beginPath(); ctx.rect(4,4,FW-8,VH-8);
      ctx.strokeStyle="#b9a7ff"; ctx.lineWidth=8; ctx.stroke(); ctx.restore();
    }
  };
  return g;
}

/* ════════════════════════════════════════════════════════
   02 넘어넘어 — 밟으면 한 번 더 뛰는 점프 러너
   ════════════════════════════════════════════════════════ */
var NN = {
  key:"neomeo", name:"폴짝폴짝", color:"#7fe0d0",
  desc:"터치하면 점프. 동물을 밟으면 한 번 더 뛰어요",
  hint:"터치 = 점프 · 동물을 밟으면 한 번 더 뛰어요",
  GY:380, PX:80, GRAV:1800, JUMP:640, STOMP:665,
  /* 울타리 발판은 화면 오른쪽(앞 400px)에 보인 뒤 마지막으로 뛰어야 하는 순간까지
     0.5초 이상 남아야 한다. 마지막 순간은 발판까지 약 0.6×속도-33px라서
     (438+33)/1.1 ≈ 428px/s가 한계 → 무한 모드도 이 속도를 넘지 않는다. */
  VMAX:425,
  /* 친구를 밟고 튀어 오르면 어디에 내려앉을지 고를 수 없는데, 그 자리의 장애물은 뛸 때 화면 밖이라
     안 보인다. 그래서 착지하고 SAFE초 동안은 안 부딪힌다 (울타리는 제외) */
  SAFE:0.35,
  stages:[
    { nm:"첫걸음",   tg:"터치하면 점프",           dist:4600, sp:[258,288], gt:[1.72,1.52], kinds:["run"], bg:"meadow" },
    { nm:"깡총깡총", tg:"점프하는 동물이 섞여요", dist:5300, sp:[288,318], gt:[1.50,1.34], kinds:["run","run","hop"], bg:"sky" },
    { nm:"조심조심", tg:"가시는 밟을 수 없어요",    dist:6000, sp:[318,348], gt:[1.33,1.18], kinds:["run","hop","spike"], bg:"dusk" },
    { nm:"두더지",   tg:"땅에서 불쑥 튀어나와요", dist:6700, sp:[342,372], gt:[1.18,1.05], kinds:["run","hop","mole"], bg:"desert" },
    { nm:"훌쩍훌쩍", tg:"발판을 밟고 울타리 넘기",    dist:7400, sp:[372,408], gt:[1.08,0.95], kinds:["run","hop","spike","wall","mole"], bg:"night" }
  ],
  /* 두더지 — 흙더미는 처음부터 보이고(어디), 가까이 가면 부르르 떨다가
     불쑥 솟는다(언제). 둘 다 안 보여주면 그냥 운이지 실력이 아니다. */
  /* 화면에 보이는 앞쪽은 FW-PX = 400px이다. 그보다 멀리서 솟게 하면
     플레이어 눈엔 이미 올라와 있는 상태로 등장해서 흙더미 예고가 무의미해진다.
     그래서 "남은 시간 LEAD초"로 잡되 330px을 넘지 않게 묶는다. */
  MOLE:{ W:38, H:36, LEAD:0.95, DMAX:330, WARN:0.18, RISE:0.12 },
  KIND:{
    run:  { w:34, h:34, stomp:true,  vx:-70, color:"#ffd45e" },
    hop:  { w:34, h:32, stomp:true,  vx:-18, color:"#9fe08a" },
    spike:{ w:36, h:38, stomp:false, vx:0,   color:"#ff8d7a" },
    /* 104이면 제자리 점프(최고 113)로도 그냥 넘어가서 "밟아야 넘는 벽"이 거짓말이 된다.
       118로 올리면 생점프는 절대 안 되고, 발판을 밟은 뒤에만 넘어간다. */
    wall: { w:30, h:118,stomp:false, vx:0,   color:"#d9a066" },
    /* 울타리 전용 발판 — 제자리에 선다. 움직이는 친구를 발판으로 쓰면
       걸어오는 사이 간격이 틀어져 아무리 해도 못 넘는다. (실제로 그랬다)
       발판 앞은 0.55×속도, 발판~울타리는 max(120, 0.33×속도)를 비운다.
       (앞 장애물을 넘고 착지한 뒤에도 늦지 않게 — 성공 입력창 약 0.28~0.30초) */
    step: { w:76, h:42, stomp:true,  vx:0,   color:"#9FE08A" },
    /* 높이 0으로 시작한다 — 솟아오르기 전에는 판정이 아예 없다 */
    mole: { w:38, h:0,  stomp:true,  vx:0,   color:"#C98F58" }
  }
};

function makeNeomeo(char){
  var g = new Base(char);
  var GY = NN.GY, PX = NN.PX;
  g.key = NN.key; g.name = NN.name;
  g.x = 0; g.y = GY; g.vy = 0; g.onGround = true; g.buf = 0; g.run = 0;
  g.foes = []; g.frontier = 0; g.traveled = 0; g.bounce = false; g.safe = 0;

  function cfg(){
    var i = Math.min(g.stageIdx, NN.stages.length-1);
    var s = NN.stages[i];
    var over = Math.max(0, g.stageIdx-(NN.stages.length-1));
    return { s:s, boost: endless(1.45, 1+0.05*over, over)*ramp(g) };
  }
  function enter(i){
    g.stageIdx = i;
    /* 화면에 있던 친구는 그대로 두고, 새 단계 장애물만 조금 뒤부터 깐다 */
    g.traveled=0; g.frontier = Math.max(g.frontier, g.x + 560);
    g.soft = .7; g.banner = 1.3;
    g.edgeX = g.x + FW;                 /* 새 단계 땅이 시작되는 곳 — 화면 오른쪽 밖에서 다가온다 */
    setStage(g, i, NN.stages);
  }
  enter(0);
  g._enter = enter;

  function jump(v){ g.vy = -v; g.onGround=false; g.buf=0; puff(g.x,GY); }
  function puff(x,y){
    for (var i=0;i<5;i++){
      var a=rnd(Math.PI*.8,Math.PI*2.2);
      g.parts.push({x:x,y:y,vx:Math.cos(a)*70,vy:Math.sin(a)*40,life:.4,max:.4,c:"#fff8ec",r:4.6});
    }
  }
  g.tap = function(){
    if (g.over) return;
    if (g.onGround) jump(NN.JUMP);
    else g.buf = 0.13;
  };

  function foe(k,x){
    var d = NN.KIND[k];
    return { k:k, x:x, y:GY, w:d.w, h:d.h, vx:d.vx, t:rnd(0,2), vyo:0, dead:0, ph:0, tt:0 };
  }
  function spawn(x, kinds, speed){
    var k = kinds[Math.floor(Math.random()*kinds.length)];
    if (k === "wall"){
      var pre = speed*0.55, gw = Math.max(120, speed*0.33);
      g.foes.push(foe("step", x+pre));      /* 고정 발판 — 앞 장애물 넘고 착지한 뒤 뛸 여유 */
      g.foes.push(foe("wall", x+pre+gw));   /* 밟고 튀면 넘어가는 거리 */
      return pre + gw + 80;
    }
    g.foes.push(foe(k,x));
    return 0;
  }

  g.update = function(dt){
    g.tickCommon(dt);
    if (g.over) return;
    g.time += dt;

    var c = cfg(), s = c.s;
    var t = clamp(g.traveled / s.dist, 0, 1);
    g.prog = t;
    var speed = Math.min(NN.VMAX, lerp(s.sp[0], s.sp[1], t) * c.boost);
    var gapT  = Math.max(0.90, lerp(s.gt[0], s.gt[1], t) - 0.015*Math.max(0,g.stageIdx-4));
    var gap   = speed * gapT;
    var live  = g.banner <= 0.55;

    var move = easeV(g, speed);          /* 장애물 간격은 speed로 — 이어 주는 동안에도 울타리 넘는 거리가 그대로다 */
    g.x += move*dt; g.traveled += move*dt; g.run += move*dt;
    g.addScore(move*dt*0.1);

    var i;

    g.vy += NN.GRAV*dt; g.y += g.vy*dt;
    if (g.y >= GY){
      if (!g.onGround){ puff(g.x,GY); if (g.bounce){ g.bounce = false; g.safe = NN.SAFE; } }
      g.y=GY; g.vy=0; g.onGround=true;
    } else g.onGround=false;
    g.safe = Math.max(0, g.safe-dt);
    g.buf = Math.max(0, g.buf-dt);
    if (g.buf>0 && g.onGround) jump(NN.JUMP);

    if (live){
      while (g.frontier < g.x + 600) g.frontier += gap + spawn(g.frontier, s.kinds, speed);
    }

    var pw=30, ph=38, pL=g.x-pw/2, pT=g.y-ph, pB=g.y;
    for (i=g.foes.length-1;i>=0;i--){
      var f=g.foes[i];
      if (f.dead>0){ f.dead-=dt; f.y+=250*dt; if (f.dead<=0) g.foes.splice(i,1); continue; }
      f.x += f.vx*dt;
      if (f.k==="hop"){ f.t+=dt; f.vyo = -Math.sin((f.t%1.5)/1.5*Math.PI)*60; }
      if (f.k==="mole"){
        var M = NN.MOLE;
        if (f.ph===0 && f.x - g.x < Math.min(speed*M.LEAD, M.DMAX)){ f.ph = 1; f.tt = 0; }
        if (f.ph > 0){
          f.tt += dt;
          if (f.ph===1 && f.tt >= M.WARN){ f.ph = 2; f.tt = 0; }
          if (f.ph===2) f.h = M.H * Math.min(1, f.tt / M.RISE);
        }
      }
      if (f.x < g.x-240){ g.foes.splice(i,1); continue; }
      /* 뛰어넘어도 성공 — 콤보를 잇고 피버 게이지를 채운다. 콤보는 다칠 때만 끊긴다 (안 다치는 동안 지나간 것은 세지 않는다) */
      if (live && !f.cnt && f.k!=="step" && f.x+f.w/2 < pL){
        f.cnt = 1;
        if (!f.pass && !(g.inv>0) && !(g.soft>0)){
          g.combo++; if (g.combo>g.bestCombo) g.bestCombo=g.combo;
          g.addScore(40); g.headPop("+"+Math.round(40*g.mult), "#fff8ec");
        }
      }
      /* 무적 중에도 발판은 밟힌다 — 안 그러면 무적이 끝나는 순간 울타리에 또 맞는다 */
      if (f.pass || ((g.inv>0 || g.soft>0) && f.k!=="step")) continue;
      var fy=f.y+f.vyo, fL=f.x-f.w/2, fT=fy-f.h;
      if (!aabb(pL,pT,pw,ph,fL,fT,f.w,f.h)) continue;

      if (NN.KIND[f.k].stomp && g.vy>0 && pB < fT + f.h*(g.bounce ? 1 : 0.62)){   /* 튀어 오른 뒤에는 조금 늦게 닿아도 밟은 걸로 */
        f.dead = .35;
        g.combo++; if (g.combo>g.bestCombo) g.bestCombo=g.combo;
        g.stars++;
        var gain = 90 + (Math.min(g.combo,8)-1)*30;
        g.addScore(gain);
        g.burst(f.x, fT, NN.KIND[f.k].color, 11);
        g.pop(f.x, fT-14, "+"+Math.round(gain*g.mult), "#ffd45e");
        g.y = fT; g.vy = -NN.STOMP; g.onGround=false; g.bounce = true;
        pT = g.y-ph; pB = g.y;
      } else if (g.safe>0 && f.k!=="wall") {
        f.pass = 1;                        /* 착지 여유 동안 닿은 친구는 끝까지 그냥 지나간다 */
      } else if (g.inv<=0 && !(g.soft>0)) {
        g.burst(g.x, g.y-20, "#ff8d7a", 13);
        g.hurt();
      }
    }

    if (live && g.traveled >= s.dist){
      g.addScore(1200);
      enter(g.stageIdx+1);
    }
  };

  /* 그림 높이 — 판정(NN.KIND)은 그대로라 난이도는 안 바뀐다 */
  var NNS = { run:["o_chick",54], hop:["o_squirrel",52], spike:["o_thorn",50], step:["o_step",30] };
  function drawFoe(ctx,f){
    var ns = NNS[f.k], nim = ns && gimg(ns[0]);
    if (nim && f.k==="step"){ ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(nim, -40, -43, 80, 45); ctx.restore(); return; }
    if (nim){ dFoot(ctx, nim, 0, 2, ns[1], f.k==="run"||f.k==="hop"); return; }
    if (f.k==="wall" && gimg("o_fence")){ var fi = gimg("o_fence"); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(fi, -21, -f.h, 42, f.h+2); ctx.restore(); return; }
    if (f.k==="mole" && gimg("o_mole") && f.h/NN.MOLE.H > 0.02){
      ctx.save(); ctx.beginPath(); ctx.rect(-42,-90,84,90); ctx.clip();
      dFoot(ctx, gimg("o_mole"), 0, 8 + (1 - f.h/NN.MOLE.H)*58, 58, false); ctx.restore(); return;
    }
    if (f.k==="run"){
      ctx.beginPath(); ctx.ellipse(0,0,15,4.5,0,0,6.2832); ctx.fillStyle="rgba(74,58,46,.16)"; ctx.fill();
      var w=Math.sin(performance.now()/90+f.x)*.5;
      rr(ctx,-5,-9,4,9,2); fs(ctx,"#ff9f4a",OUT,2);
      rr(ctx,2,-9,4,9,2);  fs(ctx,"#ff9f4a",OUT,2);
      circ(ctx,0,-19,15); fs(ctx,"#ffd45e",OUT,3);
      ctx.save(); ctx.translate(-13,-19); ctx.rotate(w);
      ctx.beginPath(); ctx.ellipse(0,0,5,8,0,0,6.2832); fs(ctx,"#ffe9a0",OUT,2); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-15,-19); ctx.lineTo(-23,-16); ctx.lineTo(-15,-13); ctx.closePath();
      fs(ctx,"#ff9f4a",OUT,2);
      circ(ctx,-6,-22,2); fs(ctx,OUT,null);
      circ(ctx,2,-22,2);  fs(ctx,OUT,null);
    } else if (f.k==="hop"){
      ctx.beginPath(); ctx.ellipse(0,-f.vyo,14,4.5,0,0,6.2832); ctx.fillStyle="rgba(74,58,46,.16)"; ctx.fill();
      rr(ctx,-15,-9,8,9,4); fs(ctx,"#7fc96a",OUT,2);
      rr(ctx,7,-9,8,9,4);   fs(ctx,"#7fc96a",OUT,2);
      rr(ctx,-14,-26,28,20,10); fs(ctx,"#9fe08a",OUT,3);
      circ(ctx,-7,-28,7); fs(ctx,"#fff8ec",OUT,2.5);
      circ(ctx,7,-28,7);  fs(ctx,"#fff8ec",OUT,2.5);
      circ(ctx,-7,-28,3); fs(ctx,OUT,null);
      circ(ctx,7,-28,3);  fs(ctx,OUT,null);
      ctx.beginPath(); ctx.arc(0,-16,5,0,Math.PI); fs(ctx,null,OUT,2.4);
    } else if (f.k==="spike"){
      ctx.beginPath(); ctx.ellipse(0,0,16,5,0,0,6.2832); ctx.fillStyle="rgba(74,58,46,.16)"; ctx.fill();
      rr(ctx,-7,-16,14,16,5); fs(ctx,"#fff8ec",OUT,3);
      ctx.beginPath(); ctx.moveTo(-18,-16); ctx.quadraticCurveTo(0,-50,18,-16); ctx.closePath();
      fs(ctx,"#ff8d7a",OUT,3);
      ctx.fillStyle="#fff8ec";
      circ(ctx,-8,-22,2.6); ctx.fill(); circ(ctx,6,-26,2.4); ctx.fill(); circ(ctx,0,-18,2); ctx.fill();
      circ(ctx,-4,-10,1.8); fs(ctx,OUT,null);
      circ(ctx,4,-10,1.8);  fs(ctx,OUT,null);
    } else if (f.k==="mole"){
      /* 흙더미는 항상 보인다. 가까워지면 떨고(ph1), 그 다음 솟는다(ph2). */
      var up = f.h / NN.MOLE.H;
      if (up > 0.02){
        ctx.save();
        ctx.beginPath(); ctx.rect(-26,-f.h-14,52,f.h+14); ctx.clip();
        ctx.translate(0,-f.h);
        rr(ctx,-7,10,5,10,2); fs(ctx,"#8A5E3C",OUT,2);
        rr(ctx,2,10,5,10,2);  fs(ctx,"#8A5E3C",OUT,2);
        rr(ctx,-15,-14,30,28,12); fs(ctx,"#A3704A",OUT,3);
        rr(ctx,-17,-2,8,12,4); fs(ctx,"#8A5E3C",OUT,2.4);
        rr(ctx,9,-2,8,12,4);   fs(ctx,"#8A5E3C",OUT,2.4);
        ctx.strokeStyle="#FFF8EC"; ctx.lineWidth=2; ctx.lineCap="round";
        ctx.beginPath();
        ctx.moveTo(-15,2); ctx.lineTo(-19,5); ctx.moveTo(-15,6); ctx.lineTo(-19,9);
        ctx.moveTo(15,2);  ctx.lineTo(19,5);  ctx.moveTo(15,6);  ctx.lineTo(19,9);
        ctx.stroke();
        circ(ctx,0,-2,5); fs(ctx,"#FF9FC4",OUT,2.2);
        circ(ctx,-7,-10,2.6); fs(ctx,OUT,null);
        circ(ctx,7,-10,2.6);  fs(ctx,OUT,null);
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-26,0); ctx.quadraticCurveTo(-20,-15,0,-15);
      ctx.quadraticCurveTo(20,-15,26,0); ctx.closePath();
      fs(ctx,"#8C5F3A",OUT,3);
      ctx.fillStyle="rgba(255,255,255,.18)";
      circ(ctx,-11,-7,2.6); ctx.fill(); circ(ctx,6,-9,2.2); ctx.fill();
      ctx.restore();
      if (f.ph===1){
        ctx.fillStyle="rgba(140,95,58,.8)";
        for (var m=0;m<3;m++){
          var ma = -0.5 - m*0.6, md = 20 + Math.sin(performance.now()/90+m)*6;
          circ(ctx, Math.cos(ma)*md, -14 + Math.sin(ma)*md*0.5, 2.4); ctx.fill();
        }
      }
    } else if (f.k==="step"){
      /* 발판 — 밟으라고 대놓고 생긴 스프링 */
      ctx.beginPath(); ctx.ellipse(0,0,19,5,0,0,6.2832); ctx.fillStyle="rgba(74,58,46,.16)"; ctx.fill();
      rr(ctx,-20,-10,40,10,4); fs(ctx,"#7FC96A",OUT,2.8);
      rr(ctx,-16,-20,32,11,5); fs(ctx,"#9FE08A",OUT,2.8);
      rr(ctx,-22,-34,44,15,7); fs(ctx,"#BFF2A8",OUT,3);
      ctx.fillStyle="rgba(255,255,255,.6)"; ctx.fillRect(-16,-31,14,4);
      ctx.strokeStyle=OUT; ctx.lineWidth=2.6; ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(-8,-26); ctx.lineTo(0,-31); ctx.lineTo(8,-26); ctx.stroke();
    } else {
      for (var i=0;i<3;i++){ rr(ctx,-15+i*10,-f.h,9,f.h,4); fs(ctx,i%2?"#c98f58":"#d9a066",OUT,2.6); }
      rr(ctx,-18,-f.h+22,36,9,4); fs(ctx,"#b87f4c",OUT,2.4);
      rr(ctx,-18,-28,36,9,4);     fs(ctx,"#b87f4c",OUT,2.4);
    }
  }

  g.drawField = function(ctx){
    var i;
    /* 하늘·먼산·가까운산·땅을 Scene이 다른 속도로 깔아 준다.
       구름을 직접 굴리던 코드는 Scene 안으로 들어갔다. */
    ctx.translate(0, EXT);
    paintShift(ctx, g, { y:GY, t:g.time, scroll:g.x }, g.edgeX - g.x + PX);

    for (i=0;i<g.foes.length;i++){
      var f=g.foes[i], fx=f.x-g.x+PX;
      if (fx<-80||fx>FW+80) continue;
      ctx.save(); ctx.translate(fx, f.y+f.vyo);
      if (f.dead>0){ ctx.globalAlpha=Math.max(0,f.dead/.35); ctx.scale(1,.4); }
      drawFoe(ctx,f);
      ctx.restore();
    }
    ctx.globalAlpha=1;

    if (!g.over){
      ctx.save();
      if (g.inv>0 || g.safe>0) ctx.globalAlpha = 0.5;   /* 무적 표시 — 깜빡임 대신 반투명 유지 */
      else if (g.soft>0) ctx.globalAlpha = 1 - .5*smooth(g.soft/.4)*smooth(g.inT/.2);
      ctx.translate(PX, g.y-18);
      var hop = g.onGround ? Math.abs(Math.sin(g.run*0.035))*0.5 : 1.1;
      Chars.drawChar(ctx, g.char, g.cos, { scale:1.42, bob:hop, tilt:0.6, pose:g.inv>0?"hit":(g.onGround?"walk":"jump") });
      ctx.restore();
    }

    ctx.save();
    ctx.translate(PX-g.x, 0);
    g.drawFx(ctx);
    g.drawPops(ctx);
    ctx.restore();
  };
  return g;
}

/* ════════════════════════════════════════════════════════
   02 받아받아 — 좌우로 움직이며 받는다. 터치하면 방향이 바뀐다.
   ════════════════════════════════════════════════════════ */
var EA = {
  key:"meogeo", name:"받아받아", color:"#FFB4C8",
  desc:"좌우로 움직여 과일을 받고 폭탄은 피해요",
  hint:"터치하면 방향이 바뀌어요 · 폭탄 피하기",
  MY:396, PAD:34,
  ITEM:38,          /* 떨어지는 과일·폭탄 그림 크기. 받는 판정(±28)은 그림 크기와 따로다 */
  GOOD:[ {k:"apple", c:"#FF5B5B", v:90,  n:"사과"}, {k:"orange",c:"#FF9F3C", v:100, n:"귤"},
         {k:"grape", c:"#A86BE0", v:120, n:"포도"}, {k:"cherry",c:"#E8445A", v:110, n:"체리"},
         {k:"banana",c:"#FFD945", v:130, n:"바나나"} ],
  BAD:[  {k:"bomb", c:"#3B3B46"} ],
  stages:[
    /* 단계마다 받는 기준 자체가 바뀐다.
         1단계 : 과일만 받기
         2단계 : 지그재그 — 낙하 지점 예측
         3단계 : 가끔 뒤집힌다(1초 전 예고) — 과일을 피하고 폭탄을 받는다
         4단계 : 주문한 과일만 — 고르기(주문 과일이 45% 확률로 나온다)
         5단계 : 주문과 거꾸로가 번갈아 */
    { nm:"또박또박", tg:"과일만 받으세요",       need:12, mv:200, fall:[220,265], rate:[.95,.78], bad:.26, bg:"meadow" },
    { nm:"흔들흔들", tg:"지그재그로 떨어져요",    need:15, mv:218, fall:[262,305], rate:[.82,.66], bad:.36, twin:true, sway:58, bg:"mint" },
    { nm:"거꾸로",   tg:"가끔 뒤집혀요! 과일을 피해요", need:18, mv:234, fall:[300,350], rate:[.72,.58], bad:.38, twin:true, sway:50,
      flip:{ every:7.5, dur:3.0 }, bg:"dusk" },
    { nm:"주문대로", tg:"주문한 과일만! 틀리면 하트가 깎여요", need:15, mv:246, fall:[330,380], rate:[.68,.56], bad:.24,
      twin:true, sway:40, order:true, orderHurt:true, bg:"gold" },
    /* 5단계는 '주문'과 '거꾸로'를 **번갈아** 돌린다.
       둘을 동시에 켰더니 주문한 과일이 바로 그 순간 독이 되는 구간이 생겨서,
       화면이 시키는 것과 규칙이 시키는 것이 정면으로 어긋났다. 풀 수 없는 순간이었다.
       이제는 주문을 끝내면 바로 거꾸로가 오고, 거꾸로가 끝나면 다음 주문이 온다.
       한 번에 신경 쓸 규칙은 언제나 하나다. */
    { nm:"정신없이", tg:"주문 → 거꾸로 → 주문… 번갈아 와요", need:24, mv:258, fall:[372,428], rate:[.58,.46], bad:.42,
      twin:true, sway:74, triple:true,
      order:true, orderHurt:true, alt:{ dur:3.2 }, bg:"night" }
  ]
};
/* 과일과 폭탄 — 멀리서도 "먹을 것 / 터질 것"이 바로 구분되어야 한다 */
function drawItem(ctx, def, t, size){
  var k = def.k, fim = gimg("f_" + k), sz = size || 30;
  if (fim){ dBox(ctx, fim, 0, 0, sz); return; }
  ctx.scale(sz/30, sz/30);
  ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; ctx.lineJoin = "round";
  if (k === "apple"){
    circ(ctx,0,2,12); fs(ctx,def.c,OUT,2.8);
    ctx.fillStyle="rgba(255,255,255,.5)"; ctx.fillRect(-7,-5,5,4);
    ctx.fillStyle="#7A4A2A"; ctx.fillRect(-1,-13,2,6);
    ctx.fillStyle="#6FCF5E"; ctx.fillRect(1,-12,8,4); fs(ctx,null,OUT,2);
  } else if (k === "orange"){
    circ(ctx,0,2,12); fs(ctx,def.c,OUT,2.8);
    ctx.fillStyle="rgba(255,255,255,.45)"; ctx.fillRect(-7,-4,5,4);
    ctx.fillStyle="#6FCF5E"; ctx.fillRect(-5,-13,10,4); fs(ctx,null,OUT,2);
  } else if (k === "grape"){
    [[-6,-2],[6,-2],[0,-8],[-4,7],[4,7],[0,2]].forEach(function(p){
      circ(ctx,p[0],p[1],6); fs(ctx,def.c,OUT,2.2);
    });
    ctx.fillStyle="#6FCF5E"; ctx.fillRect(-4,-15,9,4); fs(ctx,null,OUT,2);
  } else if (k === "cherry"){
    circ(ctx,-6,5,7); fs(ctx,def.c,OUT,2.4);
    circ(ctx,7,6,7);  fs(ctx,def.c,OUT,2.4);
    ctx.strokeStyle="#6B4A2A"; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(-6,-1); ctx.quadraticCurveTo(0,-12,2,-13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7,0);  ctx.quadraticCurveTo(4,-10,2,-13); ctx.stroke();
    ctx.fillStyle="#6FCF5E"; ctx.fillRect(1,-16,8,4);
  } else if (k === "banana"){
    /* 초승달 모양 — 바깥 곡선과 안쪽 곡선이 양끝에서 만나야 바나나로 보인다 */
    ctx.beginPath();
    ctx.moveTo(-12,-8);
    ctx.quadraticCurveTo(-13, 10, 6, 12);     /* 바깥 */
    ctx.quadraticCurveTo(12, 12, 13, 7);      /* 오른쪽 끝 */
    ctx.quadraticCurveTo(4, 6, -2, 0);        /* 안쪽 */
    ctx.quadraticCurveTo(-6, -4, -7, -9);     /* 왼쪽 끝 */
    ctx.closePath();
    fs(ctx, def.c, OUT, 2.8);
    ctx.fillStyle = "rgba(255,255,255,.42)";
    ctx.beginPath();
    ctx.moveTo(-9,-5); ctx.quadraticCurveTo(-10,6,2,9);
    ctx.quadraticCurveTo(-5,4,-7,-5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7A5A2A";                /* 꼭지 */
    ctx.fillRect(-12,-12,5,5);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(-12,-12,5,5);
  } else {                                   /* 폭탄 */
    circ(ctx,0,4,12); fs(ctx,def.c,OUT,2.8);
    ctx.fillStyle="rgba(255,255,255,.35)"; ctx.fillRect(-7,-2,5,4);
    ctx.fillStyle="#6B5848"; ctx.fillRect(-3,-11,6,6); fs(ctx,null,OUT,2);
    ctx.strokeStyle="#C9A06A"; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(0,-11); ctx.quadraticCurveTo(7,-17,4,-22); ctx.stroke();
    var f = 2.4 + Math.abs(Math.sin(t*9))*1.8;
    ctx.fillStyle="#FFD45E"; circ(ctx,4,-23,f); ctx.fill();
    ctx.fillStyle="#FF8D3C"; circ(ctx,4,-23,f*0.55); ctx.fill();
  }
}

function makeEat(char){
  var g = new Base(char);
  g.key = EA.key; g.name = EA.name;
  g.px = FW/2; g.dir = 1; g.items = []; g.spawnT = 0; g.got = 0; g.step2 = 0;
  g.order = null; g.orderN = 0;          /* 주문대로 */
  g.flip = 0; g.flipT = 0; g.warnT = 0; /* 거꾸로 · warnT>0 이면 '곧 거꾸로' 예고 중 */
  var WARN = 1.5, ORDER_P = 0.45;

  function newOrder(){
    var pool = EA.GOOD.filter(function(d){ return !g.order || d.k !== g.order.k; });
    g.order = pool[Math.floor(Math.random()*pool.length)];
    g.orderN = 2 + Math.floor(Math.random()*3);
    g.orderSafe = 0.8;
  }

  function cfg(){
    var i = Math.min(g.stageIdx, EA.stages.length-1);
    var s = EA.stages[i];
    var over = Math.max(0, g.stageIdx-(EA.stages.length-1));
    return { s:s, boost: endless(1.5, 1+0.055*over, over)*ramp(g), need: s.need + over*2 };
  }
  function enter(i){
    g.stageIdx = i;
    var c = cfg(), s = c.s;
    g.got = 0; g.spawnT = 0.6;
    if (i === 0){ g.items = []; g.px = FW/2; g.dir = 1; }
    /* 떨어지던 과일은 마저 떨어진다(받으면 점수만, 놓쳐도 괜찮다). 폭탄은 스르르 사라진다 */
    g.items.forEach(function(it){ it.old = true; });
    g.flip = 0; g.warnT = 0;
    g.flipT = s.flip ? s.flip.every : 0;
    g.order = null;
    if (s.order) newOrder();
    g.banner = 1.3;
    setStage(g, i, EA.stages);
  }
  enter(0);
  g._enter = enter;

  g.tap = function(){ if (!g.over && (g.stageIdx > 0 || g.banner <= 0.55)) g.dir *= -1; };

  g.update = function(dt){
    g.tickCommon(dt);
    if (g.over) return;
    g.time += dt;

    var c = cfg(), s = c.s, i;
    g.prog = clamp(g.got / c.need, 0, 1);
    var live = g.banner <= 0.55;        /* 띠가 내려오는 동안에도 캐릭터와 남은 과일은 움직인다. 새 규칙만 기다린다 */
    if (!live && g.stageIdx === 0) return;
    if (live){
    g.orderSafe = Math.max(0, (g.orderSafe || 0) - dt);
    g.flipSafe = Math.max(0, (g.flipSafe || 0) - dt);

    /* 번갈아(alt) — 주문을 끝내면 거꾸로, 거꾸로가 끝나면 다음 주문.
       타이머가 아니라 '방금 무엇을 끝냈는가'가 다음 구간을 정한다. */
    if (s.alt){
      if (g.warnT > 0){
        g.warnT -= dt;
        if (g.warnT <= 0){ g.warnT = 0; g.flip = 1; g.flipT = s.alt.dur; }
      } else if (g.flip > 0){
        g.flipT -= dt;
        if (g.flipT <= 0){
          g.flip = 0; g.flipSafe = 0.8;
          newOrder();
          g.pop(FW/2, 150, "주문!", "#FFD45E");
        }
      }
    }
    /* 거꾸로 — 몇 초간 과일이 위험해지고 폭탄이 점수가 된다.
       "더 빨리"가 아니라 "규칙이 뒤집힌다"라서 단계가 확실히 달라 보인다. */
    else if (s.flip){
      g.flipT -= dt;
      /* 뒤집히기 1초 전부터 예고 — 바구니 앞 과일이 갑자기 독이 되지 않게 */
      g.warnT = (g.flip <= 0 && g.flipT > 0 && g.flipT <= WARN) ? g.flipT : 0;
      if (g.flipT <= 0){
        if (g.flip > 0){ g.flip = 0; g.flipSafe = 0.8; g.flipT = s.flip.every / c.boost; }
        else { g.flip = 1; g.flipT = s.flip.dur; g.warnT = 0; }
      }
    }
    }

    g.px += g.dir * easeV(g, s.mv * c.boost) * g.ctl * dt;
    g.step2 += dt;
    if (g.px < EA.PAD){ g.px = EA.PAD; g.dir = 1; }
    if (g.px > FW-EA.PAD){ g.px = FW-EA.PAD; g.dir = -1; }

    if (live) g.spawnT -= dt;
    if (g.spawnT <= 0){
      g.spawnT = lerp(s.rate[0], s.rate[1], g.prog) / c.boost;
      var n = 1;
      if (s.triple && Math.random() < 0.3) n = 3;
      else if (s.twin && Math.random() < 0.5) n = 2;
      var xs = [], sw = s.sway || 0;
      for (i=0;i<n;i++){
        var isBad = Math.random() < s.bad;
        /* 주문 단계: 주문 과일이 1/5뿐이면 '받을 것'이 너무 드물어 벽이 된다 */
        var def = isBad ? EA.BAD[Math.floor(Math.random()*EA.BAD.length)]
                : (s.order && g.order && Math.random() < ORDER_P) ? g.order
                : EA.GOOD[Math.floor(Math.random()*EA.GOOD.length)];
        /* 같이 나온 물건 전부와 78px 이상 띄우고, 흔들려도 벽에 붙지 않게 */
        var ix = 0, best = -1;
        for (var tr=0; tr<20 && best < 78; tr++){   /* 못 찾으면 가장 멀리 떨어진 자리 */
          var cx = rnd(40+sw, FW-40-sw), gap = 999;
          for (var q=0;q<xs.length;q++) gap = Math.min(gap, Math.abs(cx-xs[q]));
          if (gap > best){ best = gap; ix = cx; }
        }
        xs.push(ix);
        g.items.push({ x:ix, x0:ix, sw:sw, y:-20-EXT, bad:isBad, def:def, rot:rnd(-1,1), t:rnd(0,6),
                       /* 판이 길어져 떨어지는 길이 늘었다 — 너무 쉬워지지 않게 속도를 조금 올린다(시간은 약 1.15배) */
                       v:lerp(s.fall[0], s.fall[1], g.prog)*c.boost*(EA.MY+20+EXT)/((EA.MY+20)*1.15) });
      }
    }

    for (i=g.items.length-1;i>=0;i--){
      var it = g.items[i];
      it.y += it.v*dt; it.rot += dt*1.5; it.t += dt;
      if (it.sw) it.x = clamp(it.x0 + Math.sin(it.t*2.1)*it.sw, 28, FW-28);
      if (it.old && it.bad){ if (g.inT > .4) g.items.splice(i,1); continue; }
      if (it.y > FH+30){
        /* 받아야 했던 과일을 놓쳤을 때만 콤보가 끊긴다 — 일부러 피한 과일은 그대로 */
        var shouldCatch = !it.old && !it.bad && g.flip <= 0 &&
              !(s.order && g.order && it.def.k !== g.order.k);
        if (!it.hit && shouldCatch) g.combo = 0;
        g.items.splice(i,1); continue;
      }
      if (it.hit) continue;
      if (Math.abs(it.y - EA.MY) < 20 && Math.abs(it.x - g.px) < 28){
        it.hit = true;
        if (it.old){                      /* 지난 단계 과일 — 새 규칙과 상관없이 점수만 */
          var og = Math.round(it.def.v + (Math.min(Math.max(g.combo,1),30)-1)*35);
          g.addScore(og); g.burst(it.x, it.y, it.def.c, 10);
          g.pop(it.x, it.y-24, "+"+Math.round(og*g.mult), "#FFD45E");
          g.items.splice(i,1); continue;
        }
        /* 거꾸로 구간에선 좋은 것과 나쁜 것이 통째로 뒤바뀐다 */
        var harmful = g.flip > 0 ? !it.bad : it.bad;
        if (harmful){
          if (g.flip <= 0 && g.flipSafe > 0) g.burst(it.x, it.y, "#C9D4F0", 7);   /* 거꾸로가 막 끝난 순간의 폭탄은 봐준다 */
          else if (g.inv <= 0){ g.burst(it.x, it.y, "#FF8D7A", 13); g.hurt(); }
        } else if (s.order && g.order && !it.bad && it.def.k !== g.order.k){
          /* 주문이 아닌 과일.
             4단계부터는 점수만 없는 게 아니라 하트가 깎인다 — 그래야
             "아무거나 받으면 그만"이 아니라 '고르는 게임'이 된다. */
          if (g.orderSafe > 0){
            g.burst(it.x, it.y, "#C9D4F0", 7);      /* 주문이 막 바뀐 순간 — 이미 닿던 과일은 봐준다 */
          } else if (s.orderHurt){
            g.burst(it.x, it.y, "#FF8D7A", 14);
            g.pop(it.x, it.y-24, "주문 아님", "#FF8D7A");
            g.hurt();
          } else {
            g.combo = 0;
            g.burst(it.x, it.y, "#C9D4F0", 7);
            g.pop(it.x, it.y-24, "주문 아님", "#A8B2C4");
          }
        } else {
          g.got++; g.combo++; g.stars++;
          if (g.combo>g.bestCombo) g.bestCombo = g.combo;
          var onOrder = s.order && !it.bad && g.order && it.def.k === g.order.k;
          var base = it.bad ? 180 : it.def.v;       /* 뒤집힌 동안의 폭탄은 보너스 */
          var gain = Math.round((base + (Math.min(g.combo,30)-1)*35) * (onOrder ? 1.5 : 1));
          g.addScore(gain);
          g.burst(it.x, it.y, it.bad ? "#FFD45E" : it.def.c, 10);
          g.pop(it.x, it.y-24, "+"+Math.round(gain*g.mult), "#FFD45E");
          if (onOrder){
            g.orderN--;
            if (g.orderN <= 0){
              g.addScore(300); g.pop(FW/2, 184, "주문 완료!", "#FFD45E");
              if (s.alt){
                /* 주문을 끝낸 그 순간 거꾸로로 넘어간다 — 주문표는 치운다.
                   표가 떠 있는 채로 뒤집히면 "저걸 받으라는 거야 피하라는 거야"가 된다. */
                g.order = null; g.orderN = 0;
                g.warnT = WARN;            /* 1초 예고 뒤 거꾸로 */
              } else newOrder();
            }
          }
          if (g.got >= c.need){ g.addScore(1200); g.items.splice(i,1); enter(g.stageIdx+1); return; }
        }
        g.items.splice(i,1);
      }
    }
  };

  g.drawField = function(ctx){
    var i;
    ctx.translate(0, EXT);
    paintShift(ctx, g, { y:FH-48, t:g.time, scroll:g.time*22 });

    /* 과수원 — 위에서 과일이 떨어지는 이유를 화면이 설명해 줘야 한다 */
    var bsh = gimg("gr_bush");
    if (bsh){
      var bh3 = 92, bw3 = bsh.naturalWidth*bh3/bsh.naturalHeight;
      ctx.save(); ctx.imageSmoothingEnabled = true;
      for (var bxx = 0; bxx < FW; bxx += bw3 - 1) ctx.drawImage(bsh, bxx, -EXT - 4, bw3, bh3);
      ctx.restore();
    } else {
    ctx.fillStyle = "rgba(60,90,45,.55)";
    for (i=0;i<7;i++){
      var bx = i*78 - 20, bw = 54 + Scene.rnd(i)*36;
      ctx.beginPath(); ctx.ellipse(bx+bw/2, -8-EXT + Scene.rnd(i+5)*18, bw/2, 26, 0, 0, 6.2832); ctx.fill();
    }
    ctx.fillStyle = "rgba(40,70,30,.45)";
    for (i=0;i<5;i++){
      var tx = 24 + i*112;
      ctx.fillRect(tx-4, -EXT, 8, 16 + Scene.rnd(i+2)*10);
    }
    }

    /* 받는 선 */
    ctx.save(); ctx.globalAlpha=.3; ctx.setLineDash([6,6]);
    ctx.strokeStyle=OUT; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,EA.MY); ctx.lineTo(FW,EA.MY); ctx.stroke();
    ctx.restore();

    for (i=0;i<g.items.length;i++){
      var it = g.items[i];
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot*0.18);
      if (it.old && it.bad) ctx.globalAlpha = 1 - smooth(g.inT/.4);
      drawItem(ctx, it.def, g.time, EA.ITEM);
      ctx.restore();
    }

    /* 바구니 — 갈색 네모 하나였던 걸 제대로 짠 등나무 바구니로 바꿨다.
       손잡이 · 테두리 · 세로살 · 가로살 · 안쪽 그늘까지 넣어야 바구니로 읽힌다. */
    (function(){
      /* 폭 56 = 판정 폭(±28)과 정확히 같다(그림 파일도 폭 56으로 맞춘다). 그림이 판정보다 넓으면
         테두리에 맞았는데 안 들어가는 것처럼 보여 억울해진다. */
      var bx = g.px, by = EA.MY, BW = 56, BH2 = 26;
      var L = bx-BW/2, R = bx+BW/2, T = by-9;
      var bim = gimg("f_basket");
      if (bim){ dFoot(ctx, bim, bx, T+BH2+2, BW*bim.naturalHeight/bim.naturalWidth, false); return; }
      ctx.save();
      /* 손잡이 */
      ctx.strokeStyle="#8A5A32"; ctx.lineWidth=5; ctx.lineCap="round";
      ctx.beginPath(); ctx.arc(bx, T+1, BW*0.40, Math.PI*1.08, Math.PI*1.92); ctx.stroke();
      ctx.strokeStyle="#C9834A"; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(bx, T+1, BW*0.40, Math.PI*1.08, Math.PI*1.92); ctx.stroke();
      /* 몸통 — 위가 넓고 아래가 좁은 사다리꼴 */
      ctx.beginPath();
      ctx.moveTo(L, T); ctx.lineTo(R, T);
      ctx.lineTo(R-7, T+BH2); ctx.lineTo(L+7, T+BH2); ctx.closePath();
      fs(ctx, "#C9834A", OUT, 3);
      /* 세로살 */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(L, T); ctx.lineTo(R, T);
      ctx.lineTo(R-7, T+BH2); ctx.lineTo(L+7, T+BH2); ctx.closePath();
      ctx.clip();
      ctx.strokeStyle="rgba(122,74,42,.55)"; ctx.lineWidth=2;
      for (var wv=1; wv<6; wv++){
        var wx = L + (BW/6)*wv;
        ctx.beginPath(); ctx.moveTo(wx, T); ctx.lineTo(wx - (wx-bx)*0.22, T+BH2); ctx.stroke();
      }
      ctx.strokeStyle="rgba(255,228,190,.45)"; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(L, T+9);  ctx.lineTo(R, T+9);  ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L+3, T+18); ctx.lineTo(R-3, T+18); ctx.stroke();
      ctx.restore();
      /* 입구 테두리 */
      rr(ctx, L-3, T-5, BW+6, 8, 4); fs(ctx, "#E0A06A", OUT, 2.6);
      ctx.fillStyle="rgba(255,255,255,.38)"; ctx.fillRect(L+1, T-3.5, BW*0.42, 2.4);
      /* 안쪽 그늘 — 과일이 들어가는 곳처럼 보이게 */
      ctx.fillStyle="rgba(74,45,24,.30)";
      ctx.beginPath(); ctx.ellipse(bx, T-1, BW/2-4, 3.2, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    })();
    /* 무적 중엔 깜빡이지 않고 반투명으로 유지 */
    {
      ctx.save(); ctx.translate(g.px, EA.MY+34);
      if (g.inv > 0) ctx.globalAlpha = 0.5;
      var hop = Math.abs(Math.sin(g.step2*9))*0.7;
      Chars.drawChar(ctx, g.char, g.cos, { scale:1.5, bob:hop, tilt:g.dir*0.6, face:g.dir<0?-1:1, pose:g.inv>0?"hit":"walk" });
      ctx.restore();
    }
    /* 진행 방향 */
    ctx.fillStyle = OUT;
    var ax = g.px + g.dir*42;
    ctx.beginPath(); ctx.moveTo(ax+g.dir*9, EA.MY+6);
    ctx.lineTo(ax-g.dir*5, EA.MY+1); ctx.lineTo(ax-g.dir*5, EA.MY+11);
    ctx.closePath(); ctx.fill();

    /* 주문판 — 뭘 받아야 하는지가 항상 보여야 한다 */
    if (cfg().s.order && g.order){
      ctx.save();
      /* 판 뒤로 과일이 지나가면 흐리게 — 떨어지는 물건을 가리지 않게 */
      for (i=0;i<g.items.length;i++){
        var bi = g.items[i];
        if (bi.x > -4 && bi.x < 180 && bi.y > 34 && bi.y < 120){ ctx.globalAlpha = 0.35; break; }
      }
      rr(ctx, 12, 54, 152, 46, 12); fs(ctx, "rgba(255,248,236,.94)", OUT, 3);
      ctx.save(); ctx.translate(38, 77); ctx.scale(1.05,1.05);
      drawItem(ctx, g.order, g.time); ctx.restore();
      ctx.textAlign="left"; ctx.textBaseline="middle";
      ctx.font='600 11px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
      ctx.fillStyle="#8a7a6d"; ctx.fillText("주문", 62, 66);
      ctx.font='19px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
      ctx.fillStyle=OUT; ctx.fillText(g.order.n || "", 62, 85);
      ctx.textAlign="right";
      ctx.fillStyle="#E05C87"; ctx.fillText("×"+g.orderN, 154, 85);
      ctx.restore();
    }

    /* 거꾸로 — 화면 전체에 보라 테를 둘러서 "지금은 다르다"를 못 놓치게 */
    /* 깜빡이지 않는 고정 색. 예고(1초 전)는 얇은 테, 거꾸로 중엔 굵은 테 */
    if (g.flip > 0 || g.warnT > 0){
      var on = g.flip > 0;
      ctx.save();
      ctx.globalAlpha = on ? 0.9 : 0.6;
      ctx.strokeStyle = "#B9A7FF"; ctx.lineWidth = on ? 9 : 5;
      ctx.strokeRect(4.5, 4.5-EXT, FW-9, VH-9);
      ctx.globalAlpha = 1;
      rr(ctx, FW/2-134, 10-EXT, 168, 34, 17); fs(ctx, on ? "#B9A7FF" : "#FFF8EC", OUT, 3);
      ctext(ctx, on ? "거꾸로! 과일을 피해" : "곧 거꾸로!", FW/2-50, 27-EXT, 15, on ? "#FFFFFF" : "#7A5FD0", null);
      ctx.restore();
    }
    /* 'n / 12' 숫자는 없앴다 — 필드 오른쪽 위는 콤보 자리라 글자가 겹쳐 읽혔다.
       같은 정보가 위쪽 HUD의 진행 막대(%)에 이미 있다. */
    g.drawFx(ctx); g.drawPops(ctx);
  };
  return g;
}

/* ════════════════════════════════════════════════════════
   무찔무찔 — 터치하면 좌우로 방향을 바꿔 걷는다. 공격은 자동.
   무기는 새 게임마다 무작위(대검·활·단검·총·부채)로 정해지고 그 판 내내 그대로다.
   ════════════════════════════════════════════════════════ */
var MJ = {
  key:"mujjil", name:"무찔무찔", color:"#FF8D7A",
  desc:"좌우로 걸으며 몬스터를 물리쳐요. 무기는 무작위",
  hint:"터치 = 걷는 방향 바꾸기",
  GY:330, PAD:46, WALK:118,
  /* 무한 모드에서 단계마다 적 체력이 느는 양. 강화는 판 내내 쌓이는데 적 체력이 그대로라
     보통 실력이면 17분씩 안 끝났다(봇 측정 12/24) */
  HPUP:0.8,
  /* 몬스터 그림 높이. 판정(몸 24 · 화살 18)은 그대로라 난이도는 안 바뀐다 */
  FOE:{ /* 이름은 m_종류_배경. 단계의 hp·from을 바꾸면 새 조합의 그림도 있어야 한다 */
        m_slime_moon:51, m_slime_snow:49, m_bat_lava:58, m_bat_snow:58, m_bat_abyss:58,
        m_sprout_cave:66, m_sprout_lava:70, m_sprout_snow:66, m_sprout_abyss:70, m_frog_abyss:63 }, BOSS:120,
  PANEL:388,                       /* 이 아래는 무기 정보판 — 세상이 아니라 UI다 */

  /* 무기 5종. 같은 "자동 공격"인데 체감이 전부 달라야 한다.
     dmg 높으면 cd 길게, 사거리 길면 dmg 낮게 — 어느 하나가 정답이 되면 안 된다. */
  /* 무기 밸런스 v13 — 기준은 하나: "편할수록 약하다".
     사거리가 길거나 양쪽을 치는 무기는 초당 피해를 낮추고,
     바짝 붙어야 하는 무기는 높인다. 보스(44) 기준 예상 격파 시간을 같이 적어 둔다.
     난이도(lv)는 '이 무기로 플레이하기가 얼마나 까다로운가'다 — 세기가 아니다. */
  /* up = 공격력 카드 한 장에 오르는 양. 모두 +1이면 단검은 2배, 대검은 1.25배라 카드 하나가 정답이 됐다(봇 측정 12/31).
     공격 속도 카드만 고를 때와 비슷하게 맞춘 값 */
  WEAPONS:[
    { id:"sword", n:"대검", type:"melee", dmg:4, up:0.8, cd:0.86, range:96,  lv:2,
      col:"#DDE3EC", acc:"#C97C33", d:"느리지만 한 방이 가장 커요" },        /* 4.65/s · 보스 9.5초 */
    { id:"dagger",n:"단검", type:"melee", dmg:1.5, up:1, cd:0.18, range:54,  lv:3,
      col:"#F2F5FA", acc:"#7FE0D0", d:"짧아요. 붙어야 하지만 가장 빨라요" },   /* 8.33/s — 짧아서 붙어야 하는 만큼 높인다(봇 12/31) */
    { id:"bow",   n:"활",   type:"shot",  dmg:3, up:0.8, cd:1.30, range:FW, sv:380, pierce:true, lv:1,
      col:"#C9A227", acc:"#8A5E3C", d:"화살이 줄줄이 꿰뚫어요. 떼에 강해요" }, /* 2.86/s · 보스는 제일 느리지만 떼는 제일 빠르다 (0.80초일 때 봇 점수가 다른 무기의 2배라 늦춤) */
    { id:"gun",   n:"총",   type:"shot",  dmg:2, up:0.6, cd:0.45, range:FW, sv:660, lv:1,
      col:"#8A94A6", acc:"#3A4150", d:"탄이 빨라요. 거리를 벌려도 닿아요" },  /* 3.57/s · 보스 12.3초 */
    { id:"fan",   n:"부채", type:"melee", dmg:2, up:0.7, cd:0.72, range:84, both:true, lv:2,
      col:"#FF9FC4", acc:"#B9A7FF", d:"앞뒤 양쪽을 동시에. 끼었을 때 강해요" } /* 한쪽 2.78/s · 양쪽 5.56/s */
  ],

  stages:[
    { nm:"홀로",   tg:"좌우에서 한 마리씩 와요",   need:10, hp:[1,1], sp:[46,58], rate:[1.6,1.3],
      max:1, from:"side",
      bg:"moon" },
    { nm:"둘씩",   tg:"땅에서 솟아 나와요",        need:16, hp:[1,2], sp:[52,66], rate:[1.3,1.05],
      max:2, from:"ground",
      bg:"cave" },
    { nm:"셋씩",   tg:"머리 위로 뛰어넘어요",      need:22, hp:[2,2], sp:[60,76], rate:[1.1,0.9],
      max:3, from:"both", leap:true,
      bg:"lava" },
    { nm:"우두머리", tg:"끝으로 가면 반대편에서 나와요", need:0, hp:[1,2], sp:[56,70], rate:[2.2,1.8],
      max:2, from:"both", leap:true, boss:true, wrap:true,
      bg:"snow" },
    /* 무기 교체는 걷어냈다 — 한 판 내내 같은 무기여야 손에 익는다.
       대신 '파도'로 간다. 한꺼번에 몰려왔다가 잠시 비는 리듬. */
    { nm:"파도",   tg:"떼로 몰려왔다가 잠시 비어요",   need:30, hp:[2,3], sp:[66,84], rate:[0.95,0.78],
      max:5, from:"both", leap:true, wave:{ n:4, every:5.0 },
      bg:"abyss" }
  ],

  /* w = 나올 무게(클수록 자주). 공격력은 세서 가장 드물게, 효과가 순한 카드는 자주 나온다 */
  UPGRADES:[
    { id:"dmg",   w:1, t:"공격력 ↑",    d:"한 방이 더 세져요", c:"#FF8D7A" },
    { id:"speed", w:3,   t:"공격 속도 ↑", d:"휘두르는 간격이 짧아져요", c:"#7FE0D0" },
    { id:"range", w:3,   t:"공격 범위 ↑", d:"더 멀리서도 닿아요",       c:"#B9A7FF" },
    { id:"walk",  w:2,   t:"이동 속도 ↑", d:"더 빨리 걸어요",           c:"#FFD45E" },
    { id:"heal",  w:4,   t:"하트 회복",   d:"하트를 하나 되찾아요",     c:"#FF9FC4" },
    { id:"shield",w:2.5,   t:"보호막",      d:"한 번 맞아도 하트가 안 깎여요", c:"#D7F0FF" },
    { id:"push",  w:3,   t:"밀치기 ↑",    d:"때리면 주변 몬스터가 밀려나요", c:"#C9E8A6" },
    { id:"ice",   w:2.5,   t:"꽁꽁 ↑",      d:"가끔 주변 몬스터가 얼어붙어요", c:"#8FA8F0" },
    { id:"dbl",   w:2,   t:"점수 2배",    d:"10초 동안 점수를 두 배로 받아요", c:"#CFC4FF" }
  ],
  UPMAX:3,                         /* 밀치기·꽁꽁은 3번까지 */
  PUSH:[0,30,44,58], PUSHR:80, PUSHCD:0.9,   /* 밀리는 거리 · 맞은 자리에서 이만큼 안 · 한 몬스터가 다시 밀리기까지(단검이 계속 밀지 않게) */
  ICE:[0,6,4.5,3.2], ICER:95, ICET:1,        /* 몇 초마다 · 범위 · 얼어 있는 시간 */
  DBLT:10
};

function makeBattle(char){
  var g = new Base(char);
  var GY = MJ.GY;
  g.key = MJ.key; g.name = MJ.name;
  g.unit = 0.2;   /* 콤보로 점수가 크게 붙는 게임이라 다른 게임과 단위를 맞춘다. 바꾸면 app.js의 MEDAL·COIN_DIV도 같이 */
  g.px = FW/2; g.face = 1; g.cd = 0; g.swing = 0; g.walkT = 0;
  g.foes = []; g.shots = []; g.spawnT = 0; g.killed = 0;
  g.lv = 1; g.exp = 0; g.need = 4; g.comboT = 0;
  g.up = { dmg:0, cdMul:1, range:0, walk:1, push:0, ice:0 }; g.iceT = 0; g.dblT = 0;
  g.boss = null; g.waveT = 0;
  g.choosing = false; g.cards = []; g.cursor = 0; g.curT = 0; g.lvFx = 0;
  g.wp = MJ.WEAPONS[Math.floor(Math.random()*MJ.WEAPONS.length)];

  function dmgNow(){  return Math.round((g.wp.dmg + g.wp.up*g.up.dmg)*10)/10; }
  function cdNow(){   return Math.max(0.06, g.wp.cd * g.up.cdMul); }
  function rangeNow(){ return g.wp.type === "shot" ? FW : g.wp.range + g.up.range; }
  function walkNow(){ return MJ.WALK * g.up.walk; }

  /* 무기는 게임을 시작할 때 한 번만 정해진다. 판이 끝날 때까지 안 바뀐다.
     (단계마다 바꿨더니 방금 익힌 감각이 매번 초기화돼서 늘 처음 같았다.) */

  function cfg(){
    var i = Math.min(g.stageIdx, MJ.stages.length-1);
    var s = MJ.stages[i];
    var over = Math.max(0, g.stageIdx-(MJ.stages.length-1));
    return { s:s, boost: endless(1.5, 1+0.055*over, over)*ramp(g), need: s.need + over*5, hpUp: Math.round(over*MJ.HPUP) };
  }
  function enter(i){
    g.stageIdx = i;
    var c = cfg(), s = c.s;
    g.killed = 0; g.spawnT = 0.9;
    /* 남은 적은 스르르 사라지고, 쓰러지던 적과 날아가던 화살은 마저 끝난다. 캐릭터는 그 자리에서 계속 걷는다 */
    g.ghost = i > 0 ? g.foes.filter(function(f){ return !(f.dead > 0); }) : [];
    g.foes = i > 0 ? g.foes.filter(function(f){ return f.dead > 0; }) : [];
    if (i === 0){ g.shots = []; g.px = FW/2; }
    g.banner = 1.4;   /* choosing은 건드리지 않는다 — 단계를 끝낸 처치로 레벨업하면 강화창이 사라졌다 */
    g.boss = null; g.waveT = (s.wave ? s.wave.every : 0);
    setStage(g, i, MJ.stages);
    /* 무기는 한 판 내내 고정이다. 단계마다 바꾸면 방금 익힌 감각이 매번 리셋돼서
       "강해지는 느낌"이 안 났다. 새 게임을 시작할 때만 새로 뽑는다.
    */
    if (s.boss){
      var hp = 26 + Math.round(g.stageIdx*6);
      g.boss = { x: g.px > FW/2 ? 70 : FW-70, hp:hp, maxHp:hp, v:34, t:0, flash:0, dead:0, swing:0, atk:1.9, wind:0 };
    }
  }
  /* 입자 상한 — 떼를 빠른 무기로 치면 한 번에 수십 개씩 쌓인다 */
  var PART_MAX = 400;
  g.burst = function(x,y,c,n){
    n = Math.min(n||9, PART_MAX - g.parts.length);
    if (n > 0) Base.prototype.burst.call(g, x, y, c, n);
  };
  enter(0);
  g._enter = enter;

  function offerUpgrades(){
    /* 효과 없는 카드는 뺀다: 활·총의 범위(항상 화면 끝), 상한에 닿은 공격 속도·이동 속도 */
    var pool = MJ.UPGRADES.filter(function(u){
      if (u.id === "heal")  return g.hearts < 3;
      if (u.id === "range") return g.wp.type !== "shot";
      if (u.id === "speed") return cdNow() > 0.06 + 1e-6 && g.up.cdMul > 0.34;
      if (u.id === "walk")  return g.up.walk < 2.0;
      if (u.id === "shield") return !(g.shield > 0);
      if (u.id === "push" || u.id === "ice") return g.up[u.id] < MJ.UPMAX;
      if (u.id === "dbl")   return !(g.dblT > 0);
      return true;
    });
    var pick = [];                          /* 무게대로 서로 다른 3장 */
    while (pick.length < 3 && pool.length){
      var sum = 0, n; for (n=0;n<pool.length;n++) sum += pool[n].w;
      var r = Math.random()*sum; for (n=0;n<pool.length-1 && (r -= pool[n].w) >= 0;n++);
      pick.push(pool.splice(n, 1)[0]);
    }
    g.cards = pick; g.cursor = 0; g.curT = 0; g.choosing = true; g.chooseT = 0;
  }
  function applyUpgrade(u){
    if (u.id === "dmg")   g.up.dmg += 1;
    if (u.id === "speed") g.up.cdMul = Math.max(0.34, g.up.cdMul*0.84);
    if (u.id === "range") g.up.range += 18;
    if (u.id === "walk")  g.up.walk = Math.min(2.0, g.up.walk*1.18);
    if (u.id === "heal")  g.hearts = Math.min(3, g.hearts+1);
    if (u.id === "shield") g.shield = (g.shield || 0) + 1;
    if (u.id === "push" || u.id === "ice") g.up[u.id]++;
    if (u.id === "dbl")   g.dblT = MJ.DBLT;
    g.choosing = false; g.lvFx = 1.1;
    g.addScore(200);
    if (g.pend > 0){ g.pend--; offerUpgrades(); }   /* 한 번에 두 레벨이 올랐으면 카드도 두 번 */
  }

  g.tap = function(x, y){
    if (g.over || (g.banner > 0.55 && (g.stageIdx === 0 || g.choosing))) return;
    if (g.choosing){
      /* 방향을 바꾸려던 터치가 창이 뜨자마자 카드를 고르지 않게 0.4초는 받지 않는다 */
      if (g.chooseT < 0.4) return;
      /* 누른 카드로 정한다. 카드 밖을 누르거나 키보드면 지금 표시된 카드 */
      for (var ci=0; x != null && ci<g.cards.length; ci++){
        var ty = 150 + EXT/2 + ci*96;
        if (x >= 40 && x <= FW-40 && y >= ty-9 && y < ty+87){ g.cursor = ci; break; }
      }
      applyUpgrade(g.cards[g.cursor]);
      return;
    }
    g.face *= -1;
  };

  function gainKill(x, hp){
    g.combo++; g.comboT = 0;
    if (g.combo > g.bestCombo) g.bestCombo = g.combo;
    g.killed++; g.stars++;
    var gain = 110 + (Math.min(g.combo,30)-1)*30;
    g.addScore(gain); gain *= g.unit;
    g.burst(x, GY-18, "#FFD45E", 11);
    g.pop(x, GY-58, "+"+Math.round(gain*g.mult), "#FFD45E");
    g.exp += 1 + hp;
    if (g.exp >= g.need){
      g.exp -= g.need; g.need = Math.round(g.need*1.5) + 2;
      g.lv++;
      if (g.choosing) g.pend = (g.pend || 0) + 1; else offerUpgrades();
    }
  }
  function stageDone(){
    g.addScore(1500); enter(g.stageIdx+1);
  }

  /* 피격 판정은 한 군데로 모은다 — 근접·화살·탄이 전부 이걸 쓴다 */
  /* 밀치기·꽁꽁 — 맞은 자리 둘레의 졸개에게. 한 방에 잡는 무기도 이득을 보게 주변까지 건다. 우두머리에겐 안 통한다 */
  function spread(x){
    var ice = g.up.ice > 0 && !(g.iceT > 0), any = false;
    if (!g.up.push && !ice) return;
    for (var i=0;i<g.foes.length;i++){
      var f = g.foes[i], d = Math.abs(f.x - x);
      if (f.dead > 0 || f.ph < 2 || f.air > 0) continue;
      if (g.up.push && d < MJ.PUSHR && !(f.pushT > g.time)){
        f.pushT = g.time + MJ.PUSHCD; f.kb = MJ.PUSH[g.up.push]; f.kbd = f.x < g.px ? -1 : 1;
      }
      if (ice && d < MJ.ICER){ f.stun = Math.max(f.stun, MJ.ICET); f.ice = 1; any = true; g.burst(f.x, GY-22, "#CDEBFF", 5); }
    }
    if (any) g.iceT = MJ.ICE[g.up.ice];
  }
  function damage(f, amt, x){
    f.hp -= amt; f.flash = 0.18;
    if (f.hp > 1e-6){ g.burst(x, GY-20, "#FFFFFF", 5); spread(x); return false; }
    f.dead = 0.3; spread(x);
    gainKill(f.x, Math.min(3, f.maxHp));   /* 무한 모드에서 체력이 늘어도 경험치는 그대로 */
    return true;
  }
  function hitBoss(amt){
    var b = g.boss;
    b.hp -= amt; b.flash = 0.16;
    g.burst(b.x, GY-46, "#FFFFFF", 6);
    if (b.hp <= 1e-6){
      b.dead = 0.9;
      g.combo++; g.comboT = 0;
      if (g.combo > g.bestCombo) g.bestCombo = g.combo;
      g.addScore(2600);
      g.burst(b.x, GY-50, "#FFD45E", 26);
      g.pop(b.x, GY-MJ.BOSS-26, "쓰러뜨렸어요!", "#FFD45E");
      return true;
    }
    return false;
  }

  /* 몸이 겹칠 만큼 가까우면 방향을 안 따진다.
     안 그러면 몬스터 위에 올라선 순간 휘두르는 칼이 전부 허공을 가른다 —
     걸어서 지나치는 게임이라 '딱 겹친 상태'가 수시로 나온다. */
  var CLOSE = 26;   /* 몸 판정(24)보다 넓게 — 등 뒤에서 닿은 적도 벤다 */
  function inSwing(rel, dir, R){
    if (Math.abs(rel) > R) return false;
    return rel*dir > 0 || Math.abs(rel) <= CLOSE;
  }
  function meleeHit(dir){
    var any = false, R = rangeNow(), i;
    for (i=g.foes.length-1;i>=0;i--){
      var f = g.foes[i];
      if (f.dead > 0 || f.ph < 2 || f.air > 0) continue;
      if (!inSwing(f.x - g.px, dir, R)) continue;
      damage(f, dmgNow(), f.x); any = true;
    }
    var b = g.boss;
    if (b && b.dead <= 0 && inSwing(b.x - g.px, dir, R + 20)){
      hitBoss(dmgNow()); any = true;
    }
    return any;
  }

  /* 근접 무기는 닿는 적이 있을 때만 휘두른다. 허공에 휘두르면 쿨타임 중에
     적이 들어와서 맞았다(헛스윙 65~88%). */
  function meleeTarget(){
    var R = rangeNow(), dirs = g.wp.both ? [1,-1] : [g.face], i, d;
    for (d=0; d<dirs.length; d++){
      for (i=0;i<g.foes.length;i++){
        var f = g.foes[i];
        if (f.dead > 0 || f.ph < 2 || f.air > 0) continue;
        if (inSwing(f.x - g.px, dirs[d], R)) return true;
      }
      var b = g.boss;
      if (b && b.dead <= 0 && inSwing(b.x - g.px, dirs[d], R + 20)) return true;
    }
    return false;
  }
  function attack(){
    g.cd = cdNow(); g.swing = 1;
    if (g.wp.type === "shot"){
      g.shots.push({ x:g.px + g.face*20, y:GY-26, dir:g.face, v:g.wp.sv,
                     dmg:dmgNow(), life:1.8, kind:g.wp.id, pierce:!!g.wp.pierce, seen:[] });
      return;
    }
    var dirs = g.wp.both ? [1,-1] : [g.face];
    for (var d=0; d<dirs.length; d++) meleeHit(dirs[d]);
  }

  g.update = function(dt){
    g.tickCommon(dt);
    g.cd    = Math.max(0, g.cd - dt);
    g.swing = Math.max(0, g.swing - dt*5);
    g.lvFx  = Math.max(0, g.lvFx - dt);
    if (g.over){ g.choosing = false; return; }

    if (g.choosing){                      /* 고르는 동안 세상이 멈춘다 */
      g.curT += dt; g.chooseT += dt;
      if (g.curT > 0.75){ g.curT = 0; g.cursor = (g.cursor+1) % g.cards.length; }
      if (g.chooseT > 5) applyUpgrade(g.cards[g.cursor]);   /* 안 누르면 5초 뒤 지금 카드로 — 멈춘 채 남지 않게 */
      return;
    }
    g.time += dt;

    /* 콤보는 헛스윙이 아니라 '한동안 못 잡았을 때' 끊긴다.
       단검처럼 빠른 무기는 헛스윙 기준이면 콤보가 설 자리가 없다. */
    g.comboT += dt;
    if (g.combo > 0 && g.comboT > 2.6) g.combo = 0;

    var c = cfg(), s = c.s, i;
    g.prog = s.boss && g.boss
      ? clamp(1 - g.boss.hp/g.boss.maxHp, 0, 1)
      : clamp(g.killed / c.need, 0, 1);
    var live = g.banner <= 0.55;        /* 띠가 내려오는 동안에는 걷기만 한다 */
    if (!live && g.stageIdx === 0) return;
    g.iceT = Math.max(0, g.iceT - dt); g.dblT = Math.max(0, g.dblT - dt);
    g.unit = g.dblT > 0 ? 0.4 : 0.2;

    /* 파도 — 때가 되면 정원을 무시하고 한꺼번에 쏟아지고, 그 뒤엔 잠시 빈다.
       "쉬지 않고 많이"보다 "몰렸다 비었다"가 훨씬 읽기 쉽다. */
    if (s.wave && live){
      g.waveT -= dt;
      if (g.waveT <= 0){
        g.waveT = s.wave.every / c.boost;
        /* 적은 최대 20 — 안 잡으면 끝없이 쌓였다(60초에 49마리) */
        var nAlive = 0;
        for (var wa=0; wa<g.foes.length; wa++) if (g.foes[wa].dead <= 0) nAlive++;
        var wn = Math.max(0, Math.min(s.wave.n, 20 - nAlive));
        for (var wv=0; wv<wn; wv++){
          var wsd = (wv % 2) ? 1 : -1;
          var whp = Math.round(rnd(s.hp[0], s.hp[1])) + c.hpUp;
          g.foes.push({ x: wsd < 0 ? -30 - wv*34 : FW + 30 + wv*34, side:wsd,
                        hp:whp, maxHp:whp,
                        v: lerp(s.sp[0], s.sp[1], g.prog)*c.boost*rnd(.9,1.12),
                        dead:0, flash:0, t:rnd(0,6), ph:2, tt:0, air:0, rise:1,
                        leapT:rnd(.8,2), stun:0 });
        }
        if (wn > 0) g.pop(FW/2, GY-120, "파도!", "#FF8D7A");
      }
    }

    /* 걷기 — 클릭으로 방향만 정하고 몸은 알아서 간다.
       보스 단계에선 끝에서 튕기지 않고 반대편으로 넘어간다. 벽에 몰려
       보스 앞에 갇히는 일이 없어지고, 도망칠 길이 한 줄 생긴다. */
    g.px += g.face * walkNow() * g.ctl * dt;
    g.walkT += dt;
    if (s.wrap){
      if (g.px < -18) g.px = FW + 18;
      if (g.px > FW + 18) g.px = -18;
    } else {
      /* 보스 단계에서 화면 끝에 걸친 채 넘어왔으면 걸어서 들어온다 */
      var walkIn = g.stageIdx > 0 && g.inT < 1;
      if (g.px < MJ.PAD){ if (!walkIn) g.px = MJ.PAD; g.face = 1; }
      if (g.px > FW-MJ.PAD){ if (!walkIn) g.px = FW-MJ.PAD; g.face = -1; }
    }

    if (live && g.cd <= 0 && (g.wp.type === "shot" || meleeTarget())) attack();

    /* ── 발사체 ── */
    for (i=g.shots.length-1;i>=0;i--){
      var sh = g.shots[i];
      sh.x += sh.dir * sh.v * dt; sh.life -= dt;
      var gone = (sh.life <= 0 || sh.x < -20 || sh.x > FW+20), hit = false;
      sh.seen = sh.seen || [];
      for (var j=0;j<g.foes.length;j++){
        var tf = g.foes[j];
        if (tf.dead > 0 || tf.ph < 2 || tf.air > 0) continue;
        if (Math.abs(tf.x - sh.x) >= 18) continue;
        if (sh.pierce){
          /* 관통 — 같은 적을 두 번 때리지 않게 기억해 둔다 */
          if (sh.seen.indexOf(tf) >= 0) continue;
          sh.seen.push(tf); damage(tf, sh.dmg, sh.x);
        } else { damage(tf, sh.dmg, sh.x); hit = true; break; }
      }
      if (!hit && live && g.boss && g.boss.dead <= 0 && Math.abs(g.boss.x - sh.x) < 30){
        if (!sh.pierce){ hitBoss(sh.dmg); hit = true; }
        else if (sh.seen.indexOf(g.boss) < 0){ sh.seen.push(g.boss); hitBoss(sh.dmg); }
      }
      if (hit || gone) g.shots.splice(i,1);
    }

    /* ── 졸개 소환 ── */
    var alive = 0;
    for (i=0;i<g.foes.length;i++) if (g.foes[i].dead <= 0) alive++;
    if (live) g.spawnT -= dt;
    if (g.spawnT <= 0 && alive < s.max){
      g.spawnT = lerp(s.rate[0], s.rate[1], g.prog) / c.boost;
      var hp = Math.round(rnd(s.hp[0], s.hp[1])) + c.hpUp;
      var v  = lerp(s.sp[0], s.sp[1], g.prog) * c.boost * rnd(.9,1.12);
      var mode = s.from === "both" ? (Math.random() < 0.45 ? "ground" : "side") : s.from;
      if (mode === "ground"){
        /* 땅에서 솟는다 — 흙더미가 먼저 뜨고 0.5초 뒤에 올라온다 */
        /* 플레이어와 120px 이상 떨어져서 솟는다. 가는 쪽 앞이면 솟는 0.72초 동안
           걸어오는 거리(약 85px)만큼 더 멀리. 벽에 막혀 가까우면 반대쪽에. */
        var gs = Math.random()<0.5 ? -1 : 1;
        var gx = clamp(g.px + gs*(gs === g.face ? rnd(205,260) : rnd(120,190)), 40, FW-40);
        if (Math.abs(gx - g.px) < 120) gx = clamp(g.px - gs*rnd(120,190), 40, FW-40);
        if (Math.abs(gx - g.px) < 120) gx = g.px < FW/2 ? FW-40 : 40;
        g.foes.push({ x:gx, side:gx < g.px ? -1 : 1, hp:hp, maxHp:hp, v:v, gnd:1,
                      dead:0, flash:0, t:rnd(0,6), ph:0, tt:0, air:0, rise:0, leapT:rnd(.8,2), stun:0 });
      } else {
        var side = Math.random()<0.5 ? -1 : 1;
        g.foes.push({ x: side < 0 ? -28 : FW+28, side:side, hp:hp, maxHp:hp, v:v,
                      dead:0, flash:0, t:rnd(0,6), ph:2, tt:0, air:0, rise:1, leapT:rnd(.8,2), stun:0 });
      }
    }

    /* ── 졸개 ── */
    for (i=g.foes.length-1;i>=0;i--){
      var f = g.foes[i];
      f.flash = Math.max(0, f.flash - dt);
      if (f.dead > 0){ f.dead -= dt; if (f.dead<=0) g.foes.splice(i,1); continue; }
      f.t += dt;

      if (f.ph < 2){                      /* 솟는 중 — 아직 못 때리고 안 맞는다 */
        f.tt += dt;
        if (f.ph === 0 && f.tt >= 0.5){ f.ph = 1; f.tt = 0; }
        if (f.ph === 1){
          f.rise = Math.min(1, f.tt/0.22);
          if (f.rise >= 1){ f.ph = 2; }
        }
        continue;
      }

      if (f.air > 0){                     /* 머리 위를 넘는 중 */
        f.air -= dt;
        var k = 1 - f.air/f.airMax;
        f.x = lerp(f.ax, f.bx, k);
        if (f.air <= 0){ f.air = 0; f.side = f.bx < g.px ? -1 : 1; f.leapT = rnd(1.4,2.6); }
        continue;
      }

      if (f.kb > 0){                      /* 밀치기 — 순간 이동 대신 미끄러지듯 */
        var km = Math.min(f.kb, 320*dt); f.kb -= km; f.x = clamp(f.x + f.kbd*km, -40, FW+40); continue;
      }
      if (f.stun > 0){ f.stun -= dt; if (f.stun <= 0) f.ice = 0; continue; }   /* 밀려난 직후엔 못 움직인다 */

      var toward = (g.px - f.x) > 0 ? 1 : -1;
      f.x += toward * f.v * dt;

      if (s.leap){
        f.leapT -= dt;
        if (f.leapT <= 0 && Math.abs(f.x - g.px) < 76){
          /* 반대편으로 뛰어넘는다 — 넘는 동안은 서로 못 건드린다 */
          var lb = clamp(g.px + toward*150, 24, FW-24);
          if (Math.abs(lb - g.px) >= 80){        /* 벽에 막혀 바로 위에 떨어질 자리면 안 뛴다 */
            f.ax = f.x; f.bx = lb;
            f.airMax = 0.62; f.air = 0.62;
            continue;
          }
          f.leapT = rnd(1.4,2.6);
        }
      }

      /* 부딪히면 몬스터가 스스로 죽던 구조라, 가만히 있어도 몬스터가 알아서
         사라졌다 — 아무 데나 눌러도 180초를 버텼다. 이제는 밀려날 뿐
         죽지 않는다. 내버려 두면 다시 와서 또 때린다. */
      if (Math.abs(f.x - g.px) < 24 && f.stun <= 0){
        if (g.inv <= 0){
          g.burst(f.x, GY-18, "#FF8D7A", 13); g.hurt();
          /* 크게 밀어내고 잠깐 멈춰 세운다. 안 그러면 몸이 겹친 채로
             무적이 풀릴 때마다 또 맞아서 실력과 상관없이 죽는다. */
          f.x += (f.x > g.px ? 1 : -1) * 92;
          f.x = clamp(f.x, -40, FW+40);
          f.stun = 0.55;
        }
      }
    }

    /* ── 보스 ── */
    var b = g.boss;
    if (b && live){
      if (b.dead > 0){
        b.dead -= dt;
        if (b.dead <= 0){ g.boss = null; stageDone(); return; }
      } else {
        b.flash = Math.max(0, b.flash - dt);
        b.t += dt;
        b.swing = Math.max(0, b.swing - dt*3);
        var bt = (g.px - b.x) > 0 ? 1 : -1;
        if (!(b.wind > 0)) b.x = clamp(b.x + bt*b.v*dt, 36, FW-36);   /* 예고 중엔 멈춘다 */
        b.atk -= dt;
        /* 할퀴기는 0.6초 예고 뒤에 나간다 — 멈춰서 손을 드는 동안 피할 수 있다 */
        if (b.wind > 0){
          b.wind -= dt;
          if (b.wind <= 0){
            b.wind = 0; b.atk = 1.9; b.swing = 1;
            if (Math.abs(b.x - g.px) < 46 && g.inv <= 0){
              g.burst(g.px, GY-24, "#FF8D7A", 15); g.hurt();
            }
          }
        } else if (Math.abs(b.x - g.px) < 70 && b.atk <= 0){
          b.wind = 0.6;
        }
      }
    }

    if (!s.boss && g.killed >= c.need){ stageDone(); return; }
  };

  /* ══════════ 그리기 ══════════ */

  /* 배경 — 단계마다 분위기가 완전히 달라야 한다. Scene이 레이어를 깔아 준다. */
  function paintBg(ctx){
    paintShift(ctx, g, { y:GY, t:g.time, scroll:g.px*0.12 });
  }

  /* 무한 모드처럼 체력이 많으면 칸 대신 막대 하나로 */
  function hpBar(ctx, f, y){
    ctx.fillStyle = "rgba(74,58,46,.55)"; ctx.fillRect(-18, y-1, 36, 7);
    ctx.fillStyle = "#FF6B6B"; ctx.fillRect(-17, y, 34*Math.max(0, f.hp/f.maxHp), 5);
  }
  function drawFoe(ctx, f){
    var col = (f.maxHp>=3 ? "#A05CC0" : f.maxHp===2 ? "#D4604E" : "#E8846E");
    if (f.ph === 0){
      ctx.beginPath();
      ctx.moveTo(-30,0); ctx.quadraticCurveTo(-22,-16,0,-16);
      ctx.quadraticCurveTo(22,-16,30,0); ctx.closePath();
      fs(ctx,"#6B5848",OUT,2.6);
      return;
    }
    ctx.save();
    if (f.ph === 1){
      ctx.beginPath(); ctx.rect(-40,-80,80,80); ctx.clip();
      ctx.translate(0, (1-f.rise)*74);
    }
    var bob = f.air>0 || f.ice ? 0 : Math.abs(Math.sin(f.t*7))*3;
    var lift = f.air>0 ? -Math.sin((1-f.air/f.airMax)*Math.PI)*74 : 0;
    ctx.translate(0, -bob + lift);
    var mk = f.gnd ? "m_sprout" : f.maxHp>=3 ? "m_frog" : f.maxHp===2 ? "m_bat" : "m_slime", bat = mk==="m_bat";
    f.map = f.map || g.bgNow;                       /* 단계가 바뀌어도 나올 때 모습 그대로 */
    mk += "_"+f.map;
    var mim = gimg(mk);
    if (mim){
      var fy = bat ? -6 : 0, fh = MJ.FOE[mk], hy = fy - fh - 11;
      dFoot(ctx, mim, 0, fy, fh, f.side > 0);
      /* 맞으면 밝게 — ctx.filter는 iOS Safari에서 안 돼서 '더하기 합성'으로 한 번 더 그린다 */
      if (f.maxHp > 4) hpBar(ctx, f, hy);
      else if (f.maxHp > 1){
        ctx.fillStyle = "rgba(74,58,46,.7)"; ctx.fillRect(-f.maxHp*6 - 1, hy-2, f.maxHp*12 + 2, 9);   /* 붉은 배경에서도 보이게 */
        for (var h2=0; h2<f.maxHp; h2++){
          ctx.fillStyle = h2 < f.hp ? "#FF6B6B" : "rgba(255,255,255,.25)";
          ctx.fillRect(-f.maxHp*6 + h2*12 + 1, hy, 10, 5);
        }
      }
      if (f.ice && !(f.dead > 0)){                 /* 얼음 덩어리 */
        rr(ctx, -31, fy-fh-4, 62, fh+7, 12); ctx.fillStyle = "rgba(170,222,255,.5)"; ctx.fill();
        ctx.strokeStyle = "#7DBDE8"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-22, fy-fh+16); ctx.lineTo(-12, fy-fh+6); ctx.moveTo(-22, fy-fh+28); ctx.lineTo(-17, fy-fh+23); ctx.stroke();
      }
      ctx.restore(); return;
    }
    ctx.fillStyle = col;       ctx.fillRect(-14,-30,28,30);
    ctx.fillStyle = "#2B231E"; ctx.fillRect(-9,-22,6,6); ctx.fillRect(3,-22,6,6);
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(-8,-11,16,4);
    ctx.fillStyle = col;       ctx.fillRect(-18,-36,8,8); ctx.fillRect(10,-36,8,8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(-14,-30,28,30);
    if (f.maxHp > 4) hpBar(ctx, f, -42);
    else if (f.maxHp > 1){
      for (var h=0; h<f.maxHp; h++){
        ctx.fillStyle = h < f.hp ? "#FF6B6B" : "rgba(255,255,255,.25)";
        ctx.fillRect(-13 + h*10, -40, 8, 4);
      }
    }
    ctx.restore();
  }

  /* 보스 — 커다란 고양이. 몸 색은 지금 든 무기 색을 따라간다. */
  function drawBoss(ctx, b){
    ctx.save(); ctx.translate(clamp(b.x, 50, FW-50), GY);   /* 커진 몸이 화면 끝에서 잘리지 않게 그림만 안쪽으로 */
    if (g.inT < .5) ctx.globalAlpha = smooth(g.inT/.5);      /* 보스는 서서히 나타난다 */
    if (b.dead > 0){ ctx.globalAlpha = Math.max(0, b.dead/0.9); ctx.rotate((1-b.dead/0.9)*0.5); }
    var sway = Math.sin(b.t*3)*3;
    ctx.translate(sway, 0);
    /* 보스 고양이 v2 — 전엔 둥근 네모에 삼각 귀 둘이라 '큰 상자'로 보였다.
       고양이로 읽히려면 (1) 둥근 머리와 통통한 몸이 따로 (2) 귀 안쪽 분홍
       (3) 세로 동공 (4) 볼 라인과 수염 (5) 앞발 — 이 다섯이 필요하다. */
    var body = g.wp.col;
    var dark = g.wp.acc;
    var face = g.px < b.x ? -1 : 1;            /* 플레이어 쪽을 본다 */
    var br   = 0;
    var bim = gimg(b.dead > 0 ? "m_boss_hit" : b.wind > 0 ? "m_boss_wind" : b.swing > 0 ? "m_boss_swing" : "m_boss") || gimg("m_boss");
    if (bim){
      dFoot(ctx, bim, 0, 0, MJ.BOSS + br, face < 0);
    } else {

    /* 꼬리 — 뒤쪽에서 느리게 흔들린다 */
    ctx.save();
    ctx.translate(-face*30, -18);
    ctx.rotate(Math.sin(b.t*1.8)*0.35);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(-face*22, -4, -face*26, -34);
    ctx.quadraticCurveTo(-face*18, -16, 0, -8);
    ctx.closePath();
    fs(ctx,dark,OUT,3);
    ctx.restore();

    /* 몸통 */
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-34, -40, 0, -42);
    ctx.quadraticCurveTo(34, -40, 26, 0);
    ctx.closePath();
    fs(ctx, body, OUT, 3.5);
    ctx.fillStyle = "rgba(255,255,255,.34)";
    ctx.beginPath(); ctx.ellipse(0,-12,13,16,0,0,6.2832); ctx.fill();

    /* 앞발 */
    rr(ctx,-22,-10,16,11,5); fs(ctx, body, OUT, 2.6);
    rr(ctx, 6,-10,16,11,5);  fs(ctx, body, OUT, 2.6);
    ctx.strokeStyle=OUT; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(-17,-6); ctx.lineTo(-17,-1);
    ctx.moveTo(-12,-6); ctx.lineTo(-12,-1);
    ctx.moveTo(12,-6);  ctx.lineTo(12,-1);
    ctx.moveTo(17,-6);  ctx.lineTo(17,-1); ctx.stroke();

    ctx.save();
    ctx.translate(0, -44 + br);

    /* 귀 — 바깥 삼각 + 안쪽 분홍 */
    ctx.beginPath(); ctx.moveTo(-26,-8); ctx.lineTo(-30,-40); ctx.lineTo(-6,-22); ctx.closePath();
    fs(ctx, body, OUT, 3);
    ctx.beginPath(); ctx.moveTo(-24,-12); ctx.lineTo(-26,-32); ctx.lineTo(-12,-21); ctx.closePath();
    fs(ctx, "#FF9FC4", null, 0);
    ctx.beginPath(); ctx.moveTo(26,-8); ctx.lineTo(30,-40); ctx.lineTo(6,-22); ctx.closePath();
    fs(ctx, body, OUT, 3);
    ctx.beginPath(); ctx.moveTo(24,-12); ctx.lineTo(26,-32); ctx.lineTo(12,-21); ctx.closePath();
    fs(ctx, "#FF9FC4", null, 0);

    /* 머리 */
    ctx.beginPath(); ctx.ellipse(0,0,30,25,0,0,6.2832); fs(ctx, body, OUT, 3.5);
    /* 볼 — 고양이는 양 볼이 불룩하다 */
    ctx.beginPath(); ctx.ellipse(-15,9,12,9,0,0,6.2832); fs(ctx, body, OUT, 2.4);
    ctx.beginPath(); ctx.ellipse( 15,9,12,9,0,0,6.2832); fs(ctx, body, OUT, 2.4);

    /* 눈 — 노란 흰자에 세로 동공. 공격할 땐 가늘어진다. */
    var sq = b.swing>0 ? 0.42 : 1;
    ctx.beginPath(); ctx.ellipse(-12,-3,7.5,8.5*sq,0,0,6.2832); fs(ctx,"#FFE98A",OUT,2.4);
    ctx.beginPath(); ctx.ellipse( 12,-3,7.5,8.5*sq,0,0,6.2832); fs(ctx,"#FFE98A",OUT,2.4);
    ctx.fillStyle = "#1C1118";
    ctx.beginPath(); ctx.ellipse(-12+face*1.6,-3,2.3,7*sq,0,0,6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse( 12+face*1.6,-3,2.3,7*sq,0,0,6.2832); ctx.fill();
    if (sq > 0.9){
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath(); ctx.arc(-14,-6,1.8,0,6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc( 10,-6,1.8,0,6.2832); ctx.fill();
    }

    /* 코 · 입 */
    ctx.beginPath(); ctx.moveTo(-4,7); ctx.lineTo(4,7); ctx.lineTo(0,11); ctx.closePath();
    fs(ctx,"#FF7FA8",OUT,1.8);
    ctx.strokeStyle=OUT; ctx.lineWidth=2.2; ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(0,11); ctx.lineTo(0,14);
    ctx.moveTo(0,14); ctx.quadraticCurveTo(-6,18,-9,13);
    ctx.moveTo(0,14); ctx.quadraticCurveTo( 6,18, 9,13);
    ctx.stroke();
    /* 송곳니 — 보스니까 */
    ctx.fillStyle="#FFFFFF";
    ctx.beginPath(); ctx.moveTo(-5,15); ctx.lineTo(-2,15); ctx.lineTo(-3.5,20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo( 5,15); ctx.lineTo( 2,15); ctx.lineTo( 3.5,20); ctx.closePath(); ctx.fill();
    /* 수염 */
    ctx.strokeStyle="rgba(58,46,40,.75)"; ctx.lineWidth=1.8;
    ctx.beginPath();
    ctx.moveTo(-22,5);  ctx.lineTo(-40,1);  ctx.moveTo(-22,9);  ctx.lineTo(-41,10);
    ctx.moveTo( 22,5);  ctx.lineTo( 40,1);  ctx.moveTo( 22,9);  ctx.lineTo( 41,10);
    ctx.stroke();
    ctx.restore();
    }

    /* 할퀴기 예고 — 고정색 '!'와 옅은 발톱 자국 (깜빡이지 않는다) */
    if (b.wind > 0){
      ctext(ctx, "!", 0, -MJ.BOSS-22, 30, "#FF6B6B", OUT);
      ctx.save(); ctx.globalAlpha = 0.35;
      ctx.strokeStyle="#FF6B6B"; ctx.lineWidth=5; ctx.lineCap="round";
      for (var q0=0;q0<3;q0++){
        ctx.beginPath();
        ctx.moveTo(face*(48 + q0*6), -72 + q0*18);
        ctx.lineTo(face*(74 + q0*6), -50 + q0*18);
        ctx.stroke();
      }
      ctx.restore();
    }
    /* 할퀴기 */
    if (b.swing > 0){
      ctx.save(); ctx.globalAlpha = Math.min(1,b.swing);
      ctx.strokeStyle="#FFF1F1"; ctx.lineWidth=5; ctx.lineCap="round";
      for (var q=0;q<3;q++){
        ctx.beginPath();
        ctx.moveTo(face*(48 + q*6), -72 + q*18);
        ctx.lineTo(face*(74 + q*6), -50 + q*18);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    /* 보스 체력 — 화면 위쪽 한 줄 */
    var bw = 300, bx = (FW-bw)/2, by = 18-EXT;
    rr(ctx,bx-3,by-3,bw+6,22,11); fs(ctx,"rgba(28,20,34,.72)",OUT,2.6);
    ctx.save(); rr(ctx,bx,by,bw,16,8); ctx.clip();
    ctx.fillStyle="#3A2E28"; ctx.fillRect(bx,by,bw,16);
    ctx.fillStyle="#FF6B6B"; ctx.fillRect(bx,by,bw*Math.max(0,b.hp/b.maxHp),16);
    ctx.restore();
    ctext(ctx,"우두머리",FW/2,by+8,13,"#FFF8EC",OUT);
  }

  /* 무기 — 손 높이에서 뻗는다. 무기마다 모양도 휘두르는 폭도 다르다. */
  function drawWeapon(ctx, dir){
    var w = g.wp, R = w.range + g.up.range;
    ctx.save();
    ctx.translate(dir*11, 9);
    ctx.scale(dir, 1);
    var wim = gimg("w_" + w.id);
    if (wim){
      if (w.id === "sword" || w.id === "dagger"){
        ctx.rotate(w.id === "sword" ? (g.swing>0 ? (-1.25 + (1-g.swing)*1.7) : -0.12)
                                    : (g.swing>0 ? (-0.5 + (1-g.swing)*0.9) : 0.05));
        var L = w.id === "sword" ? R*0.52 + 18 : R*0.5 + 14;
        ctx.rotate(Math.PI/4); ctx.imageSmoothingEnabled = true;
        ctx.drawImage(wim, -L*0.14, -L*0.86, L, L);
      } else if (w.id === "fan"){
        ctx.rotate(g.swing>0 ? (-0.6 + (1-g.swing)*0.9) : -0.1);
        dBox(ctx, wim, 12, 0, 30);
      } else if (w.id === "gun"){
        ctx.scale(-1, 1); dBox(ctx, wim, -10, 0, 30);
      } else {
        dBox(ctx, wim, 6, 0, 32);
      }
      ctx.restore();
      var slm = gimg("m_slash");
      if (slm && g.swing > 0.2 && w.type === "melee"){
        ctx.save(); ctx.globalAlpha = Math.min(1, g.swing*1.4); ctx.translate(dir*(R*0.45), -4); ctx.scale(dir, 1);
        dBox(ctx, slm, 0, 0, Math.min(70, R*0.7)); ctx.restore();
      }
      return;
    }
    if (w.id === "sword"){
      ctx.rotate(g.swing>0 ? (-1.25 + (1-g.swing)*1.7) : -0.12);
      var bl = R*0.52;
      ctx.fillStyle=w.acc; ctx.fillRect(-7,-4,11,8); ctx.strokeStyle=OUT; ctx.lineWidth=2.2;
      ctx.strokeRect(-7,-4,11,8);
      ctx.fillStyle="#6B5848"; ctx.fillRect(4,-7,5,14); ctx.strokeRect(4,-7,5,14);
      ctx.fillStyle=w.col;    ctx.fillRect(9,-5, bl, 10);
      ctx.fillStyle="#9AA3B4"; ctx.fillRect(9, 2, bl, 3);
      ctx.strokeRect(9,-5, bl, 10);
    } else if (w.id === "dagger"){
      ctx.rotate(g.swing>0 ? (-0.5 + (1-g.swing)*0.9) : 0.05);
      var dl = R*0.5;
      ctx.fillStyle=w.acc; ctx.fillRect(-5,-3,9,6); ctx.strokeStyle=OUT; ctx.lineWidth=2;
      ctx.strokeRect(-5,-3,9,6);
      ctx.fillStyle=w.col; ctx.beginPath();
      ctx.moveTo(4,-4); ctx.lineTo(4+dl,-1); ctx.lineTo(4+dl,1); ctx.lineTo(4,4); ctx.closePath();
      fs(ctx,w.col,OUT,2);
    } else if (w.id === "bow"){
      ctx.rotate(-0.08);
      ctx.strokeStyle=w.acc; ctx.lineWidth=4; ctx.lineCap="round";
      ctx.beginPath(); ctx.arc(2,0,15,-1.25,1.25); ctx.stroke();
      ctx.strokeStyle="#FFF8EC"; ctx.lineWidth=1.6;
      var pull = g.swing>0 ? -5*g.swing : 0;
      ctx.beginPath();
      ctx.moveTo(2+Math.cos(-1.25)*15, Math.sin(-1.25)*15);
      ctx.lineTo(2+pull, 0);
      ctx.lineTo(2+Math.cos(1.25)*15, Math.sin(1.25)*15);
      ctx.stroke();
      if (g.swing>0.5){
        ctx.fillStyle=w.col; ctx.fillRect(2+pull,-1.5,22,3);
      }
    } else if (w.id === "gun"){
      ctx.rotate(-0.04);
      ctx.fillStyle=w.acc; ctx.fillRect(-4,-2,8,11); ctx.strokeStyle=OUT; ctx.lineWidth=2;
      ctx.strokeRect(-4,-2,8,11);
      ctx.fillStyle=w.col; ctx.fillRect(-4,-6,22,8); ctx.strokeRect(-4,-6,22,8);
      if (g.swing>0.55){
        ctx.save(); ctx.globalAlpha=(g.swing-0.55)*2.2;
        ctx.fillStyle="#FFD45E";
        ctx.beginPath(); ctx.moveTo(18,-2); ctx.lineTo(32,-9); ctx.lineTo(28,-2);
        ctx.lineTo(32,5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else {                                   /* 부채 */
      ctx.rotate(g.swing>0 ? (-0.6 + (1-g.swing)*0.9) : -0.1);
      var open = 0.5 + (g.swing>0 ? g.swing*0.5 : 0);
      ctx.beginPath(); ctx.moveTo(0,0);
      ctx.arc(0,0, 24, -0.95*open, 0.95*open); ctx.closePath();
      fs(ctx,w.col,OUT,2.4);
      ctx.strokeStyle=w.acc; ctx.lineWidth=1.8;
      for (var r=-1;r<=1;r++){
        ctx.beginPath(); ctx.moveTo(0,0);
        ctx.lineTo(Math.cos(r*0.62*open)*23, Math.sin(r*0.62*open)*23); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPanel(ctx){
    var y = MJ.PANEL, w = g.wp;
    ctx.fillStyle = "rgba(24,18,30,.90)"; ctx.fillRect(0,y,FW,FH-y);
    ctx.fillStyle = w.col; ctx.fillRect(0,y,FW,3);

    /* 무기 아이콘 칸 */
    rr(ctx,13,y+10,46,38,10); fs(ctx,"rgba(255,255,255,.10)",w.col,2.4);
    ctx.save(); ctx.translate(36, y+29);
    ctx.scale(0.9,0.9);
    var pim = gimg("w_" + w.id);
    if (pim){ if (w.id === "gun") ctx.scale(-1,1); dBox(ctx, pim, 0, 0, 36); }
    else if (w.id==="sword"){ ctx.rotate(-0.7); ctx.fillStyle=w.acc; ctx.fillRect(-4,8,8,8);
      ctx.fillStyle=w.col; ctx.fillRect(-3,-18,6,26); }
    else if (w.id==="dagger"){ ctx.rotate(-0.7); ctx.fillStyle=w.acc; ctx.fillRect(-4,6,8,8);
      ctx.fillStyle=w.col; ctx.fillRect(-2.5,-10,5,16); }
    else if (w.id==="bow"){ ctx.strokeStyle=w.acc; ctx.lineWidth=4; ctx.lineCap="round";
      ctx.beginPath(); ctx.arc(4,0,15,-1.3,1.3); ctx.stroke();
      ctx.strokeStyle="#FFF8EC"; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(4+Math.cos(-1.3)*15,Math.sin(-1.3)*15);
      ctx.lineTo(-6,0); ctx.lineTo(4+Math.cos(1.3)*15,Math.sin(1.3)*15); ctx.stroke(); }
    else if (w.id==="gun"){ ctx.fillStyle=w.acc; ctx.fillRect(-8,0,8,12);
      ctx.fillStyle=w.col; ctx.fillRect(-8,-8,22,9); }
    else { ctx.rotate(-0.4); ctx.beginPath(); ctx.moveTo(0,10);
      ctx.arc(0,10,22,-2.1,-1.05); ctx.closePath(); fs(ctx,w.col,w.acc,2); }
    ctx.restore();

    ctx.textAlign="left"; ctx.textBaseline="middle";
    ctx.font='20px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
    ctx.fillStyle=w.col; ctx.fillText(w.n, 74, y+24);
    /* 무기 난이도 — 세기가 아니라 "다루기 까다로운 정도" */
    var nw = ctx.measureText(w.n).width;
    for (var dl=0; dl<3; dl++){
      ctx.fillStyle = dl < w.lv ? "#FFD45E" : "rgba(255,255,255,.18)";
      ctx.beginPath(); ctx.arc(74 + nw + 12 + dl*10, y+24, 3.4, 0, 6.2832); ctx.fill();
    }
    ctx.font='600 13px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
    ctx.fillStyle="rgba(255,255,255,.62)"; ctx.fillText(w.d, 74, y+42);

    /* 레벨 · 경험치 — 오른쪽 위 구석 */
    ctx.textAlign="right";
    ctx.font='17px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
    ctx.fillStyle="#FFD45E"; ctx.fillText("Lv."+g.lv, FW-14, y+22);
    ctx.fillStyle="rgba(255,255,255,.16)"; ctx.fillRect(FW-70, y+34, 56, 5);
    ctx.fillStyle="#7FE0D0";
    ctx.fillRect(FW-70, y+34, 56*clamp(g.exp/g.need,0,1), 5);

    /* 능력치 막대 — 숫자만 적으면 비교가 안 된다. 길이로도 보여 준다.
       아래 한 줄을 통째로 셋으로 나눠 쓴다 (전엔 설명 글과 겹쳐 뭉개졌다). */
    var stats = [
      { n:"공격력", v:dmgNow()/8,                  tx:String(dmgNow()) },
      { n:"공격 속도", v:clamp((0.9-cdNow())/0.85,0,1), tx:"1초 "+(1/cdNow()).toFixed(1)+"번" },
      { n:"공격 범위", v:g.wp.type==="shot" ? 1 : clamp(rangeNow()/170,0,1),
        tx:g.wp.type==="shot" ? "화면 끝" : String(Math.round(rangeNow())) }
    ];
    var cw = 144, gap = 10, x0 = 14;
    for (var i=0;i<3;i++){
      var sx = x0 + i*(cw+gap), sy = y+62;
      ctx.font='600 13px NotoKR,GameSym,GameEmoji,system-ui,sans-serif';
      ctx.textAlign="left";  ctx.fillStyle="rgba(255,255,255,.62)";
      ctx.fillText(stats[i].n, sx, sy);
      ctx.textAlign="right"; ctx.fillStyle="rgba(255,255,255,.88)";
      ctx.fillText(stats[i].tx, sx+cw, sy);
      ctx.fillStyle="rgba(255,255,255,.14)"; ctx.fillRect(sx, sy+10, cw, 6);
      ctx.fillStyle=w.col;
      ctx.fillRect(sx, sy+10, cw*clamp(stats[i].v,0.05,1), 6);
    }
  }

  g.drawField = function(ctx){
    var i;
    ctx.translate(0, EXT);
    paintBg(ctx);

    /* 사거리 — 땅에 그은 가는 선. 발사형은 화면 끝까지라 선을 안 그린다. */
    if (g.wp.type !== "shot"){
      var dirs = g.wp.both ? [1,-1] : [g.face];
      ctx.save(); ctx.globalAlpha = g.cd>0 ? .22 : .55;
      ctx.strokeStyle = g.wp.col; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (i=0;i<dirs.length;i++){
        var d = dirs[i], R = rangeNow();
        ctx.beginPath();
        ctx.moveTo(g.px + d*16, GY-3); ctx.lineTo(g.px + d*R, GY-3); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(g.px + d*R, GY-10); ctx.lineTo(g.px + d*R, GY+2); ctx.stroke();
      }
      ctx.restore();
    }

    if (g.boss) drawBoss(ctx, g.boss);

    for (i=0; g.ghost && g.inT < .5 && i<g.ghost.length; i++){      /* 지난 단계에 남은 적 — 스르르 사라진다 */
      ctx.save(); ctx.translate(g.ghost[i].x, GY); ctx.globalAlpha = 1 - smooth(g.inT/.5);
      drawFoe(ctx, g.ghost[i]); ctx.restore();
    }
    for (i=0;i<g.foes.length;i++){
      var f = g.foes[i];
      ctx.save(); ctx.translate(f.x, GY);
      if (f.dead>0){ ctx.globalAlpha = Math.max(0,f.dead/0.3); ctx.scale(1, 0.5); }
      drawFoe(ctx, f);
      ctx.restore();
    }

    /* 화살 · 탄 */
    for (i=0;i<g.shots.length;i++){
      var sh = g.shots[i];
      ctx.save(); ctx.translate(sh.x, sh.y); ctx.scale(sh.dir,1);
      var shm = gimg(sh.kind === "bow" ? "m_arrow" : "m_bullet");
      if (shm) dBox(ctx, shm, -4, 0, sh.kind === "bow" ? 36 : 20);
      else if (sh.kind === "bow"){
        ctx.fillStyle="#8A5E3C"; ctx.fillRect(-14,-1.5,22,3);
        ctx.fillStyle="#C9A227";
        ctx.beginPath(); ctx.moveTo(8,-5); ctx.lineTo(18,0); ctx.lineTo(8,5); ctx.closePath(); ctx.fill();
        ctx.fillStyle="#FFF8EC"; ctx.fillRect(-14,-4,5,8);
      } else {
        ctx.fillStyle="rgba(255,212,94,.45)"; ctx.fillRect(-20,-2,20,4);
        circ(ctx,0,0,4.5); fs(ctx,"#FFD45E","#8A6A20",2);
      }
      ctx.restore();
    }

    /* 다친 뒤 무적은 깜빡임 대신 반투명 유지 (빠른 깜빡임 금지) */
    {
      var hop = Math.abs(Math.sin(g.walkT*9))*0.6;
      /* 넘어가는 단계에선 가장자리에서 반대편에도 한 번 더 그린다.
         안 그리면 몸이 화면 밖에서 뚝 끊겼다가 반대편에 뿅 나타난다. */
      var xs = [g.px];
      if (cfg().s.wrap){
        if (g.px < 60)      xs.push(g.px + FW);
        else if (g.px > FW-60) xs.push(g.px - FW);
      }
      for (i=0;i<xs.length;i++){
        ctx.save(); ctx.translate(xs[i], GY);
        if (g.inv > 0) ctx.globalAlpha = 0.5;
        Chars.drawChar(ctx, g.char, g.cos, { scale:1.5, tilt:g.face*0.8, bob:hop, face:g.face, pose:g.inv>0?"hit":"walk" });
        drawWeapon(ctx, g.face);
        if (g.wp.both) drawWeapon(ctx, -g.face);
        ctx.restore();
        if (g.shield > 0){                         /* 보호막 */
          ctx.save(); ctx.translate(xs[i], GY-27); circ(ctx, 0, 0, 44);
          ctx.fillStyle = "rgba(150,215,255,.2)"; ctx.fill(); ctx.strokeStyle = "rgba(150,215,255,.95)"; ctx.lineWidth = 3; ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.arc(0, 0, 34, 3.6, 4.4); ctx.stroke(); ctx.restore();
        }
      }
    }

    /* 휘두른 자국 */
    if (g.swing > 0.45 && g.wp.type !== "shot"){
      var sd = g.wp.both ? [1,-1] : [g.face];
      ctx.save(); ctx.globalAlpha=(g.swing-0.45)*1.7;
      ctx.strokeStyle=g.wp.col; ctx.lineWidth=4; ctx.lineCap="round";
      for (i=0;i<sd.length;i++){
        var q = sd[i];
        ctx.beginPath();
        ctx.arc(g.px, GY-12, rangeNow()*0.62, q>0 ? -0.9 : Math.PI+0.9,
                q>0 ? 0.5 : Math.PI-0.5, q<0);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (g.lvFx > 0){
      ctx.save(); ctx.globalAlpha = Math.min(1, g.lvFx);
      ctext(ctx, "강화 완료!", FW/2, 110, 26, "#FFD45E", OUT);
      ctx.restore();
    }
    /* 'n / 12' 숫자 제거 — 콤보 글씨와 같은 자리였다 (HUD 진행 막대로 충분하다) */
    g.drawFx(ctx); g.drawPops(ctx);

    drawPanel(ctx);

    if (g.dblT > 0){                                /* 점수 2배 남은 시간 */
      var di = gimg("u_dbl"); if (di) dBox(ctx, di, 32, 34-EXT, 36);
      ctext(ctx, String(Math.ceil(g.dblT)), 66, 35-EXT, 24, "#FFD45E", OUT);
    }

    /* 강화 선택 — 커서가 돌고, 클릭하면 그 카드로 결정된다 */
    if (g.choosing){
      ctx.fillStyle="rgba(28,20,34,.86)"; ctx.fillRect(0,-EXT,FW,VH);
      ctext(ctx, "Lv." + g.lv + " 강화 선택", FW/2, 86-EXT/2, 28, "#FFD45E", OUT);
      ctext(ctx, "원하는 카드를 터치해 주세요", FW/2, 118-EXT/2, 15, "#FFFFFF", null);
      for (i=0;i<g.cards.length;i++){
        var u = g.cards[i], cy = 150-EXT/2 + i*96, on = (i === g.cursor);
        ctx.save();
        if (on){ ctx.translate(FW/2, cy+38); ctx.scale(1.04,1.04); ctx.translate(-FW/2, -(cy+38)); }
        rr(ctx, 44, cy, FW-88, 78, 16);
        fs(ctx, on ? "#FFF6DD" : "rgba(255,255,255,.82)", on ? "#FFD45E" : OUT, on ? 5 : 3);
        rr(ctx, 60, cy+18, 42, 42, 10); fs(ctx, u.c, OUT, 3);
        var uim = gimg("u_" + u.id); if (uim) dBox(ctx, uim, 81, cy+39, 34);
        ctext(ctx, u.t, FW/2+24, cy+30, 21, OUT, null);
        ctext(ctx, u.d, FW/2+24, cy+56, 14, "#6B5C50", null);
        ctx.restore();
      }
    }
  };
  return g;
}


/* 가이드 — 게임이 열 개가 되면 "해 보면서 익히세요"는 안내가 아니다.
   클릭의 뜻 · 목표 · 단계 흐름 · 요령을 게임 정의 바로 옆에 둔다. */
function stNames(st){ return st.map(function(s,i){ return (i+1)+"단계 " + s.nm + " — " + s.tg; }); }

global.Games = {
  FW:FW, setView:setView,
  list:[
    { key:MJ.key, name:MJ.name, color:MJ.color, desc:MJ.desc, hint:MJ.hint, make:makeBattle,  diff:1, reward:"+420",
      guide:{ click:"터치 = 걷는 방향 바꾸기", goal:"공격은 자동으로 나가요. 방향만 정하면 돼요. 무기는 새 게임을 시작할 때마다 무작위로 정해지고, 그 판 내내 그대로예요.",
        steps:stNames(MJ.stages), tip:"화면 아래 칸에서 지금 무기의 공격력·공격 속도·공격 범위를 볼 수 있어요. 활·총은 멀리서, 단검은 붙어서 싸워요." } },
    { key:EA.key, name:EA.name, color:EA.color, desc:EA.desc, hint:EA.hint, make:makeEat,     diff:1, reward:"+300",
      guide:{ click:"터치하면 방향이 바뀌어요", goal:"바구니를 좌우로 움직여 과일을 받아요. 폭탄은 받으면 안 돼요.",
        steps:stNames(EA.stages), tip:"폭탄은 검은 공에 심지가 달려 있어요. 색이 아니라 모양으로 구분해요." } },
    { key:NN.key, name:NN.name, color:NN.color, desc:NN.desc, hint:NN.hint, make:makeNeomeo,  diff:2, reward:"+350",
      guide:{ click:"터치 = 점프", goal:"달려오는 동물을 뛰어넘으면 콤보가 쌓여요. 위에서 밟으면 한 번 더 높이 뛰고, 부딪히면 하트가 줄어요.",
        steps:stNames(NN.stages), tip:"높은 울타리는 그냥 점프로는 못 넘어요. 앞의 초록 발판을 먼저 밟으세요." } },
    { key:DD.key, name:DD.name, color:DD.color, desc:DD.desc, hint:DD.hint, make:makeDalyeo,  diff:3, reward:"+300",
      guide:{ click:"터치하면 방향이 바뀌어요", goal:"자동으로 달리는 동안 벽의 구멍으로 빠져나가며 별을 모아요. 별은 점수가 돼요. 단계가 오르면 화면이 통째로 90도씩 돌아가서, 같은 터치가 다른 방향이 돼요.",
        steps:stNames(DD.stages), tip:"화면이 돌면 손이 아니라 눈을 믿어요. 캐릭터가 가는 쪽이 항상 '앞'이에요. 화면이 도는 동안 캐릭터가 반투명해지면 부딪혀도 안 다쳐요." } }
  ],
  util:{ rr:rr, fs:fs, circ:circ, starPath:starPath, ctext:ctext, img:gimg, dBox:dBox }
};
})(window);












