/* 미니27 — 캐릭터 시스템 v4.0 "24×24 도트" (DS-01)
   v3(16×18) 대비: 해상도 1.5배, 3톤 음영, 3px 눈 + 눈빛, 볼터치, 코,
   귀 8종 · 얼굴 3종 · 무늬 6종으로 실루엣 분리.
   코스튬은 6슬롯 28종. v3에서 코스튬이 안 붙던 버그 수정
   (스프라이트를 객체로 넘겨 길이 기반 루프가 한 번도 돌지 않았다).
   이미지 파일 0개 — 전부 HEX 지정 픽셀. */
(function(global){
"use strict";


var SH = { K:"#3A2E28", W:"#FFF8EC", E:"#2B231E", H:"#FFFFFF", P:"#FF9FC4", N:"#4A3A32" };

var RARITY = {
  N:{ key:"N", name:"일반", color:"#8FA3BA", g1:"#F4F7FA", g2:"#DCE5EF", glow:"#B9C7D8", odds:60, mult:1.00 },
  R:{ key:"R", name:"희귀", color:"#4C9BEF", g1:"#E6F2FF", g2:"#BFDDFF", glow:"#7FBDFF", odds:25, mult:1.10 },
  E:{ key:"E", name:"에픽", color:"#A85FEF", g1:"#F5EAFF", g2:"#DCC4FF", glow:"#C79BFF", odds:12, mult:1.22 },
  L:{ key:"L", name:"전설", color:"#F5A524", g1:"#FFF6DD", g2:"#FFE0A3", glow:"#FFCF6B", odds:3,  mult:1.40 }
};

/* 12간지 v5 — 벡터 본체용.
   ear/face/mark는 옛 도트 세트와 이름이 같지만 이제 벡터 함수를 가리킨다.
   tail이 새로 생겼다 — 12마리를 뒤에서 봐도 구분되게 하는 게 목적이다.
   (도트 시절엔 꼬리를 넣을 칸 자체가 없었다. x3~20을 벗어나면 잘렸다.) */
var CHARS = [
  { id:"rat",    n:"쥐",     r:"N", ear:"bigRound", tail:"thin",
                                    B:"#C6CDD9", D:"#8E97A8", L:"#EEF2F8", A:"#8E97A8" },
  { id:"ox",     n:"소",     r:"N", ear:"horn",  face:"snout", mark:"patch", tail:"tuft",
                                    B:"#D6C4AE", D:"#A08A71", L:"#F6EDE0", A:"#FFF2D8" },
  { id:"tiger",  n:"호랑이", r:"R", ear:"round",    mark:"stripes", tail:"longt",
                                    B:"#FFB15F", D:"#7A4A1E", L:"#FFDCB4", A:"#E8903F" },
  { id:"rabbit", n:"토끼",   r:"E", ear:"long", tail:"puff",
                                    B:"#FFFBF2", D:"#CDBFAC", L:"#FFFFFF", A:"#FFC9DC" },
  { id:"dragon", n:"용",     r:"L", ear:"horn",     mark:"scale",  tail:"spike",
                                    B:"#74E3D2", D:"#2FA896", L:"#DBFFF9", A:"#FFE07A" },
  { id:"snake",  n:"뱀",     r:"R", ear:"hood",     mark:"spots",  tail:"coil",
                                    B:"#AFE06F", D:"#6DA239", L:"#E6F9C6", A:"#6DA239" },
  { id:"horse",  n:"말",     r:"N", ear:"pointy", face:"snout", mark:"mane", tail:"tuft",
                                    B:"#D29A63", D:"#5F3F23", L:"#F0CCA2", A:"#5F3F23" },
  { id:"sheep",  n:"양",     r:"N", ear:"fluff", tail:"puff",
                                    B:"#EFE3D2", D:"#C2AF97", L:"#FFFDF8", A:"#FFFDF8" },
  { id:"monkey", n:"원숭이", r:"R", ear:"bigRound", face:"disc",   tail:"longt",
                                    B:"#CB9160", D:"#8F603A", L:"#F0C093", A:"#FFD9B8" },
  { id:"chicken",n:"닭",     r:"N", ear:"comb",  face:"beak", tail:"feather",
                                    B:"#FFDB63", D:"#D3A61F", L:"#FFF6CE", A:"#FF9F3C" },
  { id:"dog",    n:"개",     r:"E", ear:"pointy",   mark:"patch",  tail:"plume",
                                    B:"#F9AA5C", D:"#BE712A", L:"#FFDCB2", A:"#DB8536" },
  { id:"pig",    n:"돼지",   r:"N", ear:"pointy", face:"pignose", tail:"curl",
                                    B:"#FFBCCB", D:"#DE8097", L:"#FFE9EE", A:"#F294AA" }
];

var BY_ID = {};
CHARS.forEach(function(c){
  c.rar = RARITY[c.r];
  c.mult = c.rar.mult;
  c.ctl = ({ rat:1.08, ox:0.94, tiger:1.04, rabbit:1.14, dragon:1.16, snake:1.12,
             horse:1.02, sheep:0.96, monkey:1.10, chicken:1.00, dog:1.12, pig:0.98 })[c.id];
  BY_ID[c.id] = c;
});


/* ══ 치장 — 벡터 ══
   "효과는 잘 만들었는데 다른 건 촌스럽다"는 말을 세 번 들었다. 이유는 분명했다:
   효과만 그 자리에서 그리는 벡터였고, 나머지는 24×24 픽셀 문자열이었다.
   모자 하나를 담기에 24×24는 너무 거칠다 — 곡선도 음영도 안 들어간다.

   그래서 모자·얼굴·목·등을 전부 벡터로 다시 그린다. 캐릭터 본체는 픽셀 그대로다
   (12간지 실루엣이 그 해상도에 맞춰 설계돼 있다). 게임 안의 보스 고양이·바구니·
   풍선이 이미 벡터이고 그건 괜찮다는 평을 받았으니, 기준을 거기에 맞춘다.

   좌표는 예전 픽셀 격자를 그대로 쓴다 — gx(11.5), gy(9)가 머리 한가운데다.
   덕분에 "모자는 행 0~6"처럼 그동안 쌓인 규칙이 그대로 유효하다. */
var OUTC = "#3A2E28";
function gx(x){ return -23.4 + x*1.95; }
function gy(y){ return -26   + y*1.95; }
/* 머리: 중심 (-1, -8.4), 반지름 16.6×12.9 · 위 끝 -20.6
   몸통: 중심 (-1, 11)  · 폭 22 */
var HCX = -1, HCY = -8.4, HTOP = -20.6, BCY = 10.6;

function P(ctx){ ctx.beginPath(); }
function FS2(ctx, fill, lw, stroke){
  if (fill){ ctx.fillStyle = fill; ctx.fill(); }
  if (lw){ ctx.strokeStyle = stroke || OUTC; ctx.lineWidth = lw;
           ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}
function ell(ctx,x,y,rx,ry,rot){ ctx.beginPath(); ctx.ellipse(x,y,rx,ry,rot||0,0,6.2832); }
function rrc(ctx,x,y,w,h,r){
  ctx.beginPath(); ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);     ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function tri(ctx,ax,ay,bx,by,cx,cy){ ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.lineTo(cx,cy); ctx.closePath(); }
/* 리본 한 짝 — 여러 치장이 같은 모양을 쓴다 */
function bowAt(ctx, x, y, s, c1, c2){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.beginPath();
  ctx.moveTo(0,0); ctx.quadraticCurveTo(-11,-8,-12,-1);
  ctx.quadraticCurveTo(-13,6,0,2); ctx.closePath(); FS2(ctx,c1,2);
  ctx.beginPath();
  ctx.moveTo(0,0); ctx.quadraticCurveTo(11,-8,12,-1);
  ctx.quadraticCurveTo(13,6,0,2); ctx.closePath(); FS2(ctx,c1,2);
  ell(ctx,0,0.6,3.4,3.2); FS2(ctx,c2,2);
  ctx.restore();
}
/* 깃털/날개 한 장 */
function wingAt(ctx, dir, col, tip, n){
  ctx.save(); ctx.scale(dir,1);
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.quadraticCurveTo(24,-10, 27,-2);
  ctx.quadraticCurveTo(29, 8, 20, 12);
  ctx.quadraticCurveTo(13, 14, 8, 8);
  ctx.closePath(); FS2(ctx,col,2.6);
  ctx.strokeStyle = tip; ctx.lineWidth = 1.8;
  for (var i=0;i<(n||3);i++){
    ctx.beginPath();
    ctx.moveTo(11+i*1.4, 4+i*2);
    ctx.quadraticCurveTo(19+i*2, 1+i*2.4, 24-i*1.6, 2+i*2.6);
    ctx.stroke();
  }
  ctx.restore();
}

var CV = {
hat:{
  bow: function(c){
    bowAt(c, gx(6.5), HTOP+1.5, 0.78, "#FF8FB4", "#FFD45E");
    bowAt(c, gx(16.5), HTOP+1.5, 0.78, "#FF8FB4", "#FFD45E");
  },
  party: function(c){
    tri(c, HCX, HTOP-20, HCX-11, HTOP+4, HCX+11, HTOP+4); FS2(c,"#FF8FB4",2.6);
    c.save(); c.beginPath(); c.moveTo(HCX,HTOP-20); c.lineTo(HCX-11,HTOP+4); c.lineTo(HCX+11,HTOP+4); c.closePath(); c.clip();
    c.fillStyle="#FFF8EC";
    for (var i=0;i<3;i++) c.fillRect(HCX-12+i*8, HTOP-22, 3.4, 30);
    c.restore();
    tri(c, HCX, HTOP-20, HCX-11, HTOP+4, HCX+11, HTOP+4); FS2(c,null,2.6);
    rrc(c, HCX-13, HTOP+2, 26, 5, 2.5); FS2(c,"#E05C87",2.2);
    ell(c, HCX, HTOP-21, 3.2, 3.2); FS2(c,"#FFD45E",2);
  },
  flower: function(c){
    var x = gx(4.5), y = HTOP+2;
    for (var i=0;i<5;i++){
      var a = i*1.2566 - 1.57;
      ell(c, x+Math.cos(a)*5.4, y+Math.sin(a)*5.4, 4.2, 3.4, a); FS2(c,"#FF8FB4",1.8);
    }
    ell(c,x,y,3.4,3.4); FS2(c,"#FFD45E",1.8);
  },
  cap: function(c){
    c.beginPath(); c.arc(HCX, HTOP+6, 15.5, Math.PI, 0); c.closePath(); FS2(c,"#5FA8F5",2.8);
    c.save(); c.beginPath(); c.arc(HCX, HTOP+6, 15.5, Math.PI, 0); c.clip();
    c.fillStyle="rgba(255,255,255,.28)"; c.fillRect(HCX-16, HTOP-12, 10, 22);
    c.restore();
    c.beginPath(); c.arc(HCX, HTOP+6, 15.5, Math.PI, 0); FS2(c,null,2.8);
    ell(c, HCX+10, HTOP+7, 15, 4.6); FS2(c,"#2F77C4",2.6);
    ell(c, HCX, HTOP-8.2, 2.6, 2.6); FS2(c,"#2F77C4",1.8);
  },
  straw: function(c){
    ell(c, HCX, HTOP+6, 25, 6.4); FS2(c,"#E8C987",2.8);
    c.beginPath(); c.arc(HCX, HTOP+6, 12.4, Math.PI, 0); c.closePath(); FS2(c,"#F2D89C",2.6);
    rrc(c, HCX-12.6, HTOP+1.4, 25.2, 4.4, 2); FS2(c,"#C9545E",2.2);
  },
  witch: function(c){
    c.beginPath();
    c.moveTo(HCX-3, HTOP-26); c.quadraticCurveTo(HCX+6, HTOP-10, HCX+13, HTOP+3);
    c.lineTo(HCX-13, HTOP+3); c.quadraticCurveTo(HCX-9, HTOP-12, HCX-3, HTOP-26);
    c.closePath(); FS2(c,"#8871E0",2.6);
    ell(c, HCX, HTOP+4, 22, 5.6); FS2(c,"#6E5BD8",2.6);
    rrc(c, HCX-9, HTOP-5, 18, 4.6, 2); FS2(c,"#FFD45E",2);
    ell(c, HCX-3, HTOP-26, 2.4, 2.4); FS2(c,"#FFD45E",1.6);
  },
  crown: function(c){
    c.beginPath();
    c.moveTo(HCX-13, HTOP+5); c.lineTo(HCX-13, HTOP-6); c.lineTo(HCX-6.5, HTOP+0.5);
    c.lineTo(HCX, HTOP-9); c.lineTo(HCX+6.5, HTOP+0.5); c.lineTo(HCX+13, HTOP-6);
    c.lineTo(HCX+13, HTOP+5); c.closePath(); FS2(c,"#FFD45E",2.6);
    rrc(c, HCX-13.5, HTOP+3.4, 27, 4.4, 2); FS2(c,"#D9A316",2.2);
    ell(c,HCX,HTOP-0.4,2.4,2.4); FS2(c,"#FF8FB4",1.6);
    ell(c,HCX-8,HTOP+1.6,1.8,1.8); FS2(c,"#7FE0D0",1.4);
    ell(c,HCX+8,HTOP+1.6,1.8,1.8); FS2(c,"#7FE0D0",1.4);
  },
  halo: function(c){
    c.save();
    ell(c, HCX, HTOP-7, 12.5, 4.2); FS2(c,null,4.2,"#FFD45E");
    ell(c, HCX, HTOP-7, 12.5, 4.2); FS2(c,null,1.4,"rgba(255,255,255,.75)");
    c.restore();
  },
  horn: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.scale(d,1);
      c.beginPath();
      c.moveTo(8, HTOP+4); c.quadraticCurveTo(13, HTOP-6, 10, HTOP-13);
      c.quadraticCurveTo(16, HTOP-6, 14, HTOP+3); c.closePath();
      FS2(c,"#FF5B5B",2.4);
      c.restore();
    });
  },
  beanie: function(c){
    c.beginPath(); c.arc(HCX, HTOP+5, 14.5, Math.PI, 0); c.closePath(); FS2(c,"#8871E0",2.6);
    rrc(c, HCX-15, HTOP+2, 30, 6.4, 3); FS2(c,"#FFF8EC",2.6);
    c.strokeStyle="rgba(255,255,255,.3)"; c.lineWidth=1.6;
    for (var i=-2;i<=2;i++){ c.beginPath(); c.moveTo(HCX+i*5.4, HTOP+2); c.lineTo(HCX+i*4.2, HTOP-9); c.stroke(); }
    ell(c, HCX, HTOP-11, 4, 4); FS2(c,"#FFF8EC",2.2);
  },
  band: function(c){
    rrc(c, HCX-16, HTOP+2.5, 32, 5, 2.5); FS2(c,"#FF8FB4",2.4);
    bowAt(c, HCX-12, HTOP+2, 0.55, "#FF8FB4", "#FFD45E");
  },
  leafhat: function(c){
    c.save(); c.translate(HCX, HTOP+2); c.rotate(-0.25);
    c.beginPath();
    c.moveTo(-16,0); c.quadraticCurveTo(0,-14, 16,0); c.quadraticCurveTo(0,8, -16,0);
    c.closePath(); FS2(c,"#8FE07A",2.6);
    c.strokeStyle="#5E9A3E"; c.lineWidth=1.6;
    c.beginPath(); c.moveTo(-15,0); c.lineTo(15,0); c.stroke();
    for (var i=-2;i<=2;i++){ c.beginPath(); c.moveTo(i*5,0); c.lineTo(i*5+2,-4.5); c.stroke(); }
    c.restore();
  },
  chef: function(c){
    ell(c, HCX-8, HTOP-8, 7.5, 6.5); FS2(c,"#FFF8EC",2.4);
    ell(c, HCX+8, HTOP-8, 7.5, 6.5); FS2(c,"#FFF8EC",2.4);
    ell(c, HCX, HTOP-11, 8.5, 7.5); FS2(c,"#FFF8EC",2.4);
    rrc(c, HCX-12, HTOP-4, 24, 8, 3); FS2(c,"#FFF8EC",2.6);
    rrc(c, HCX-12.5, HTOP+2, 25, 4.4, 2); FS2(c,"#E6DDD2",2.2);
  },
  cowboy: function(c){
    ell(c, HCX, HTOP+6, 26, 6.6); FS2(c,"#C9A227",2.8);
    c.beginPath(); c.arc(HCX, HTOP+6, 11.5, Math.PI, 0); c.closePath(); FS2(c,"#E8C987",2.6);
    c.beginPath(); c.moveTo(HCX-4,HTOP-5); c.quadraticCurveTo(HCX,HTOP-1,HCX+4,HTOP-5); FS2(c,null,2,"#A8822C");
    rrc(c, HCX-11.8, HTOP+2, 23.6, 4, 2); FS2(c,"#6B4A2E",2.2);
  },
  antenna: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.scale(d,1);
      c.strokeStyle=OUTC; c.lineWidth=2; c.beginPath();
      c.moveTo(4, HTOP+3); c.quadraticCurveTo(9, HTOP-8, 7, HTOP-15); c.stroke();
      ell(c, 7, HTOP-17, 3.4, 3.4); FS2(c,"#FFD45E",2);
      c.restore();
    });
  },
  bucket: function(c){
    c.beginPath();
    c.moveTo(HCX-14, HTOP-10); c.lineTo(HCX+14, HTOP-10);
    c.lineTo(HCX+11, HTOP+6); c.lineTo(HCX-11, HTOP+6); c.closePath();
    FS2(c,"#A8B2C4",2.8);
    c.fillStyle="rgba(255,255,255,.35)"; c.fillRect(HCX-10, HTOP-8, 4.5, 13);
    ell(c, HCX, HTOP-10, 14, 4.2); FS2(c,"#C9D4F0",2.4);
    c.strokeStyle="#6B7686"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(HCX-12.6, HTOP-2); c.lineTo(HCX+12.6, HTOP-2); c.stroke();
  },
  sprout: function(c){
    c.strokeStyle="#5E9A3E"; c.lineWidth=2.6;
    c.beginPath(); c.moveTo(HCX, HTOP+3); c.lineTo(HCX, HTOP-9); c.stroke();
    ell(c, HCX-5.5, HTOP-8, 6, 3.6, -0.5); FS2(c,"#8FE07A",2);
    ell(c, HCX+5.5, HTOP-11, 6, 3.6, 0.5); FS2(c,"#8FE07A",2);
  },
  phones: function(c){
    c.beginPath(); c.arc(HCX, HTOP+4, 15.5, Math.PI*1.08, Math.PI*1.92); FS2(c,null,4.4,"#3A4150");
    c.beginPath(); c.arc(HCX, HTOP+4, 15.5, Math.PI*1.08, Math.PI*1.92); FS2(c,null,2,"#8A94A6");
    [-1,1].forEach(function(d){
      rrc(c, HCX+d*15-4, HTOP+1, 8, 13, 3.6); FS2(c,"#3A4150",2.4);
      rrc(c, HCX+d*15-2.4, HTOP+3, 4.8, 9, 2.2); FS2(c,"#FF8FB4",1.6);
    });
  },
  crownice: function(c){
    c.beginPath();
    c.moveTo(HCX-13, HTOP+5); c.lineTo(HCX-11, HTOP-8); c.lineTo(HCX-5, HTOP+0.5);
    c.lineTo(HCX, HTOP-12); c.lineTo(HCX+5, HTOP+0.5); c.lineTo(HCX+11, HTOP-8);
    c.lineTo(HCX+13, HTOP+5); c.closePath(); FS2(c,"#9FE3F5",2.6);
    c.fillStyle="rgba(255,255,255,.55)";
    c.beginPath(); c.moveTo(HCX-9,HTOP+3); c.lineTo(HCX-7.5,HTOP-5); c.lineTo(HCX-5,HTOP+3); c.closePath(); c.fill();
    rrc(c, HCX-13.5, HTOP+3.4, 27, 4.2, 2); FS2(c,"#49B9A6",2.2);
  },
  pirate: function(c){
    c.beginPath();
    c.moveTo(HCX-16, HTOP+5); c.quadraticCurveTo(HCX, HTOP-7, HCX+16, HTOP+5);
    c.quadraticCurveTo(HCX, HTOP+9, HCX-16, HTOP+5); c.closePath();
    FS2(c,"#3C3A52",2.6);
    ell(c, HCX, HTOP+1.5, 4.2, 4.6); FS2(c,"#FFF8EC",1.8);
    c.fillStyle=OUTC;
    ell(c, HCX-1.6, HTOP+0.6, 1.1, 1.3); c.fill();
    ell(c, HCX+1.6, HTOP+0.6, 1.1, 1.3); c.fill();
    c.fillRect(HCX-2.4, HTOP+3.6, 4.8, 1.3);
    c.beginPath();
    c.moveTo(HCX+15, HTOP+5); c.quadraticCurveTo(HCX+23, HTOP+8, HCX+20, HTOP+14);
    FS2(c,null,2.4,"#3C3A52");
  },
  flowerc: function(c){
    rrc(c, HCX-16, HTOP+2.5, 32, 4.4, 2.2); FS2(c,"#5E9A3E",2.2);
    [[-11,"#FF8FB4"],[0,"#FFD45E"],[11,"#B9A7FF"]].forEach(function(p){
      for (var i=0;i<5;i++){
        var a = i*1.2566;
        ell(c, HCX+p[0]+Math.cos(a)*3.6, HTOP+1+Math.sin(a)*3.6, 2.8, 2.2, a); FS2(c,p[1],1.5);
      }
      ell(c, HCX+p[0], HTOP+1, 2, 2); FS2(c,"#FFF8EC",1.4);
    });
  },
  tophat: function(c){
    ell(c, HCX, HTOP+5, 21, 5.2); FS2(c,"#3C3A52",2.6);
    rrc(c, HCX-11, HTOP-18, 22, 24, 3); FS2(c,"#3C3A52",2.6);
    c.fillStyle="rgba(255,255,255,.16)"; c.fillRect(HCX-9, HTOP-16, 4, 20);
    rrc(c, HCX-11.4, HTOP-1, 22.8, 5.4, 1.6); FS2(c,"#FF5B5B",2);
  },
  bandage: function(c){
    rrc(c, HCX-16, HTOP+1, 32, 7.4, 3.2); FS2(c,"#FFF8EC",2.4);
    c.save(); rrc(c, HCX-16, HTOP+1, 32, 7.4, 3.2); c.clip();
    c.strokeStyle="rgba(58,46,40,.35)"; c.lineWidth=1.6;
    for (var i=-3;i<=3;i++){ c.beginPath(); c.moveTo(HCX+i*6-3, HTOP); c.lineTo(HCX+i*6+3, HTOP+10); c.stroke(); }
    c.restore();
    c.save(); c.translate(HCX+11, HTOP-3); c.rotate(0.5);
    rrc(c,-7,-2.4,14,4.8,2); FS2(c,"#FFF8EC",2);
    c.restore();
  },
  /* ── v13 신규 5종 ── */
  pilot: function(c){
    c.beginPath(); c.arc(HCX, HTOP+6, 15, Math.PI, 0); c.closePath(); FS2(c,"#8A5E3C",2.8);
    [-1,1].forEach(function(d){ ell(c, HCX+d*14, HTOP+4, 5, 6.5); FS2(c,"#6B4A2E",2.4); });
    rrc(c, HCX-15, HTOP-8, 30, 7.4, 3.4); FS2(c,"#C9A227",2.4);
    [-1,1].forEach(function(d){ ell(c, HCX+d*7.5, HTOP-4.4, 5.6, 4.6); FS2(c,"#9FE3F5",2.2); });
  },
  sunflower: function(c){
    var x = gx(4.5), y = HTOP+1;
    for (var i=0;i<10;i++){
      var a = i*0.6283;
      ell(c, x+Math.cos(a)*6.2, y+Math.sin(a)*6.2, 4.4, 2.4, a); FS2(c,"#FFD45E",1.6);
    }
    ell(c,x,y,4,4); FS2(c,"#8A5E3C",1.8);
    c.fillStyle="rgba(255,255,255,.25)"; ell(c,x-1.2,y-1.2,1.4,1.4); c.fill();
  },
  starclip: function(c){
    var x = gx(5), y = HTOP+2;
    c.beginPath();
    for (var k=0;k<10;k++){
      var a2 = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? 6.4 : 2.8;
      c.lineTo(x+Math.cos(a2)*q, y+Math.sin(a2)*q);
    }
    c.closePath(); FS2(c,"#FFD45E",2);
    rrc(c, x+3, y+2, 9, 3.2, 1.5); FS2(c,"#D9A316",1.6);
  },
  mushroom: function(c){
    c.beginPath();
    c.moveTo(HCX-17, HTOP+5); c.quadraticCurveTo(HCX, HTOP-16, HCX+17, HTOP+5);
    c.closePath(); FS2(c,"#FF5B5B",2.8);
    c.save(); c.beginPath();
    c.moveTo(HCX-17, HTOP+5); c.quadraticCurveTo(HCX, HTOP-16, HCX+17, HTOP+5); c.closePath(); c.clip();
    c.fillStyle="#FFF8EC";
    [[-9,0,3.4],[2,-4,3],[9,1,2.6],[-3,-8,2.2]].forEach(function(p){
      ell(c, HCX+p[0], HTOP+p[1], p[2], p[2]*0.8); c.fill();
    });
    c.restore();
    c.beginPath();
    c.moveTo(HCX-17, HTOP+5); c.quadraticCurveTo(HCX, HTOP-16, HCX+17, HTOP+5); c.closePath(); FS2(c,null,2.8);
    rrc(c, HCX-16.5, HTOP+4, 33, 4, 2); FS2(c,"#E6DDD2",2.2);
  },
  antlers: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.scale(d,1);
      c.strokeStyle="#8A5E3C"; c.lineWidth=3; c.lineCap="round";
      c.beginPath(); c.moveTo(7, HTOP+3); c.quadraticCurveTo(12, HTOP-6, 11, HTOP-15); c.stroke();
      c.lineWidth=2.4;
      c.beginPath(); c.moveTo(10, HTOP-6); c.lineTo(17, HTOP-11); c.stroke();
      c.beginPath(); c.moveTo(11, HTOP-12); c.lineTo(17, HTOP-18); c.stroke();
      c.restore();
    });
  },

  /* ── v17 신규 10종 ── 머리에 '걸쳐야' 한다. 행 0~2에만 그리면 떠 있는 판자가 된다. */
  helmet: function(c){
    rrc(c, HCX-18, HTOP-9, 36, 19, 9); FS2(c,"#FFD45E",2.8);
    rrc(c, HCX-22, HTOP+7, 44, 6, 3);  FS2(c,"#F09A1E",2.6);
    rrc(c, HCX-2.4, HTOP-13, 5, 20, 2.4); FS2(c,"#F09A1E",2.2);
    ell(c, HCX+11, HTOP-1, 3.6, 3.2); FS2(c,"#FFF8EC",2);
  },
  cone: function(c){
    tri(c, HCX-9, HTOP-3, HCX+9, HTOP-3, HCX, HTOP+16); FS2(c,"#E8C987",2.6);
    c.strokeStyle="rgba(74,58,46,.4)"; c.lineWidth=1.6;
    c.beginPath(); c.moveTo(HCX-6,HTOP+1); c.lineTo(HCX+4,HTOP+9);
    c.moveTo(HCX+6,HTOP+1); c.lineTo(HCX-4,HTOP+9); c.stroke();
    ell(c, HCX-5, HTOP-7, 7.4, 6.6); FS2(c,"#FF9FC4",2.4);
    ell(c, HCX+5, HTOP-8, 7.0, 6.4); FS2(c,"#CFEFFA",2.4);
    ell(c, HCX, HTOP-14, 6.6, 6.2);  FS2(c,"#FFF6CF",2.4);
    ell(c, HCX+2, HTOP-20, 2.2, 2.2); FS2(c,"#FF5B5B",1.8);
  },
  cloud: function(c){
    [[-10,-2,7.4],[0,-7,8.6],[10,-2,7.0],[0,1,8.0]].forEach(function(p){
      ell(c, HCX+p[0], HTOP+p[1], p[2], p[2]*0.82); FS2(c,"#FFFFFF",2.4);
    });
    c.fillStyle="rgba(168,196,220,.4)";
    ell(c, HCX+5, HTOP+2, 7, 4); c.fill();
  },
  cactus: function(c){
    rrc(c, HCX-5, HTOP-16, 10, 26, 5); FS2(c,"#6CB048",2.6);
    rrc(c, HCX-15, HTOP-8, 9, 6, 3);   FS2(c,"#6CB048",2.4);
    rrc(c, HCX-15, HTOP-13, 6, 10, 3); FS2(c,"#6CB048",2.4);
    rrc(c, HCX+6, HTOP-12, 9, 6, 3);   FS2(c,"#6CB048",2.4);
    rrc(c, HCX+9, HTOP-18, 6, 11, 3);  FS2(c,"#6CB048",2.4);
    ell(c, HCX+1, HTOP-19, 3.2, 3.0);  FS2(c,"#FF5B5B",2);
    c.strokeStyle="rgba(255,255,255,.45)"; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(HCX-1,HTOP-12); c.lineTo(HCX-1,HTOP+4); c.stroke();
  },
  laurel: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.scale(d,1);
      c.beginPath();
      c.moveTo(2, HTOP+9);
      c.quadraticCurveTo(-16, HTOP+5, -15, HTOP-9);
      FS2(c,null,2.8,"#6CB048");
      for (var i=0;i<4;i++){
        c.save();
        c.translate(-5-i*2.6, HTOP+6-i*4.4);
        c.rotate(-0.5-i*0.22);
        ell(c, 0, 0, 5.2, 2.8); FS2(c,"#8ACB5E",1.8);
        c.restore();
      }
      c.restore();
    });
    ell(c, HCX, HTOP-10, 3, 3); FS2(c,"#FFD45E",2);
  },
  bone: function(c){
    c.save(); c.translate(HCX+8, HTOP+2); c.rotate(-0.42);
    rrc(c,-11,-2.6,22,5.4,2.6); FS2(c,"#FFF8EC",2.4);
    [[-11,-3],[-11,3],[11,-3],[11,3]].forEach(function(p){
      ell(c,p[0],p[1],3.4,3.2); FS2(c,"#FFF8EC",2.2);
    });
    c.restore();
  },
  propeller: function(c, t){
    rrc(c, HCX-13, HTOP-3, 26, 13, 7); FS2(c,"#5FA8F5",2.6);
    rrc(c, HCX-16, HTOP+8, 32, 5, 2.4); FS2(c,"#2F77C4",2.4);
    rrc(c, HCX-2, HTOP-10, 4, 9, 2); FS2(c,"#5E5672",2);
    c.save();
    c.translate(HCX, HTOP-11);
    c.rotate((t||0)*7);
    [0,1].forEach(function(i){
      c.save(); c.rotate(i*Math.PI);
      ell(c, 8, 0, 8.4, 2.8); FS2(c,"#FF8FB4",2);
      c.restore();
    });
    ell(c,0,0,2.4,2.4); FS2(c,"#FFD45E",1.8);
    c.restore();
  },
  candle: function(c, t){
    rrc(c, HCX-16, HTOP+1, 32, 8, 4); FS2(c,"#E8C987",2.6);
    rrc(c, HCX-4, HTOP-13, 8, 15, 3); FS2(c,"#FFF8EC",2.4);
    c.fillStyle="rgba(74,58,46,.3)"; rrc(c, HCX-4, HTOP-3, 8, 4, 2); c.fill();
    var fl = 1 + Math.sin((t||0)*9)*0.14;
    c.save(); c.translate(HCX, HTOP-15); c.scale(fl, fl);
    c.beginPath();
    c.moveTo(0,-11); c.quadraticCurveTo(5,-4,3.6,1); c.quadraticCurveTo(0,4,-3.6,1);
    c.quadraticCurveTo(-5,-4,0,-11); c.closePath(); FS2(c,"#FF9F3C",2.2);
    c.beginPath();
    c.moveTo(0,-6); c.quadraticCurveTo(2.4,-2,1.6,1); c.quadraticCurveTo(0,2.4,-1.6,1);
    c.quadraticCurveTo(-2.4,-2,0,-6); c.closePath(); FS2(c,"#FFF6CF",0);
    c.restore();
  },
  pumpkin: function(c){
    ell(c, HCX, HTOP-1, 15, 12); FS2(c,"#FF9F3C",2.8);
    c.strokeStyle="rgba(160,86,20,.55)"; c.lineWidth=2;
    [-7,0,7].forEach(function(dx){
      c.beginPath();
      c.moveTo(HCX+dx, HTOP-12); c.quadraticCurveTo(HCX+dx*1.25, HTOP-1, HCX+dx, HTOP+10);
      c.stroke();
    });
    rrc(c, HCX-2.4, HTOP-17, 5, 7, 2.4); FS2(c,"#6CB048",2.2);
    c.beginPath(); c.moveTo(HCX+2, HTOP-15);
    c.quadraticCurveTo(HCX+10, HTOP-19, HCX+7, HTOP-12); FS2(c,null,2,"#6CB048");
  },
  bubblehat: function(c){
    ell(c, HCX, HTOP-1, 17.5, 15.5); FS2(c,"rgba(206,240,255,.52)",2.8,"#8FD8F0");
    c.fillStyle="rgba(255,255,255,.7)";
    c.beginPath(); c.arc(HCX-6, HTOP-6, 5.4, Math.PI*0.9, Math.PI*1.75); c.lineTo(HCX-6,HTOP-6);
    c.closePath(); c.fill();
    rrc(c, HCX-13, HTOP+11, 26, 6, 3); FS2(c,"#A8B2C4",2.4);
    ell(c, HCX+9, HTOP-11, 2.6, 2.6); FS2(c,"rgba(255,255,255,.85)",0);
  }
},

eye:{
  glasses: function(c){
    var y = gy(8.8);
    [-1,1].forEach(function(d){
      ell(c, HCX+d*8.2, y, 6.4, 5.6); FS2(c,"rgba(255,255,255,.80)",2.4);
    });
    c.strokeStyle=OUTC; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX-1.8,y); c.lineTo(HCX+1.8,y); c.stroke();
    c.beginPath(); c.moveTo(HCX-14.4,y-1); c.lineTo(HCX-18,y-2.5); c.stroke();
    c.beginPath(); c.moveTo(HCX+14.4,y-1); c.lineTo(HCX+18,y-2.5); c.stroke();
    c.fillStyle="rgba(255,255,255,.65)";
    ell(c,HCX-10,y-2,2,1.4,-0.5); c.fill(); ell(c,HCX+6.4,y-2,2,1.4,-0.5); c.fill();
  },
  patch: function(c){
    var y = gy(8.6);
    c.strokeStyle=OUTC; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(HCX-17,y-5); c.quadraticCurveTo(HCX,y-9,HCX+17,y-4); c.stroke();
    rrc(c, HCX-14, y-5, 11.5, 10.5, 3); FS2(c,"#3C3A52",2.4);
    c.fillStyle="rgba(255,255,255,.18)"; c.fillRect(HCX-12.5, y-3.5, 3.4, 7);
  },
  heart: function(c){
    var y = gy(8.8);
    [-1,1].forEach(function(d){
      var x = HCX + d*8.2;
      c.beginPath();
      c.moveTo(x, y+5);
      c.bezierCurveTo(x-9, y-2, x-3.4, y-7.6, x, y-2.4);
      c.bezierCurveTo(x+3.4, y-7.6, x+9, y-2, x, y+5);
      FS2(c,"#FF8FB4",2);
      c.fillStyle="rgba(255,255,255,.6)";
      ell(c,x-2.2,y-2.4,1.6,1.2,-0.4); c.fill();
    });
  },
  shades: function(c){
    var y = gy(8.8);
    rrc(c, HCX-15, y-5.4, 30, 9.6, 3.4); FS2(c,"#3C3A52",2.4);
    c.fillStyle="rgba(255,255,255,.30)";
    c.beginPath(); c.moveTo(HCX-13,y+3.4); c.lineTo(HCX-6,y-4.6); c.lineTo(HCX-2.6,y-4.6);
    c.lineTo(HCX-9.6,y+3.4); c.closePath(); c.fill();
    c.strokeStyle=OUTC; c.lineWidth=2;
    c.beginPath(); c.moveTo(HCX-15,y-3); c.lineTo(HCX-18.5,y-4.4); c.stroke();
    c.beginPath(); c.moveTo(HCX+15,y-3); c.lineTo(HCX+18.5,y-4.4); c.stroke();
  },
  mask: function(c){
    var y = gy(8.4);
    c.beginPath();
    c.moveTo(HCX-17, y-5); c.quadraticCurveTo(HCX, y-8, HCX+17, y-5);
    c.lineTo(HCX+17, y+4); c.quadraticCurveTo(HCX, y+7, HCX-17, y+4);
    c.closePath(); FS2(c,"#2B231E",2.4);
    [-1,1].forEach(function(d){ ell(c, HCX+d*7.6, y, 4.6, 3.4); FS2(c,"#FFF8EC",1.8); });
  },
  monocle: function(c){
    var y = gy(8.8), x = HCX+8.6;
    ell(c,x,y,7,6.2); FS2(c,"rgba(255,255,255,.80)",2.6);
    c.fillStyle="rgba(255,255,255,.6)"; ell(c,x-2.4,y-2.4,2,1.4,-0.5); c.fill();
    c.strokeStyle=OUTC; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(x-2, y+6.4); c.quadraticCurveTo(x-6, y+13, x-13, y+13); c.stroke();
  },
  visor: function(c){
    var y = gy(8.4);
    rrc(c, HCX-18, y-5.6, 36, 10, 5); FS2(c,"#7FE0D0",2.6);
    c.save(); rrc(c, HCX-18, y-5.6, 36, 10, 5); c.clip();
    c.fillStyle="rgba(255,255,255,.45)";
    c.beginPath(); c.moveTo(HCX-16,y+4); c.lineTo(HCX-6,y-6); c.lineTo(HCX-1,y-6);
    c.lineTo(HCX-11,y+4); c.closePath(); c.fill();
    c.fillStyle="rgba(0,0,0,.14)"; c.fillRect(HCX-18, y+1.4, 36, 3.2);
    c.restore();
    rrc(c, HCX-18, y-5.6, 36, 10, 5); FS2(c,null,2.6);
  },
  cyber: function(c){
    var y = gy(8.4), x = HCX+8.4;
    rrc(c, x-8.6, y-6, 17.2, 12, 3.4); FS2(c,"#3C3A52",2.4);
    rrc(c, x-6, y-2.6, 12.4, 5.2, 2.2); FS2(c,"#FF5B5B",1.8);
    c.fillStyle="rgba(255,255,255,.55)"; c.fillRect(x-5, y-1.8, 4, 1.6);
    c.strokeStyle="#8A94A6"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(x-8.6, y+2); c.lineTo(x-13, y+5); c.stroke();
  },
  red3d: function(c){
    var y = gy(8.8);
    rrc(c, HCX-15.4, y-5.4, 15, 10.4, 2.6); FS2(c,"rgba(255,91,91,.72)",2.4);
    rrc(c, HCX+0.4, y-5.4, 15, 10.4, 2.6); FS2(c,"rgba(47,119,196,.72)",2.4);
    c.strokeStyle=OUTC; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX-0.4,y-4); c.lineTo(HCX+0.4,y-4); c.stroke();
  },
  nerd: function(c){
    var y = gy(8.6);
    [-1,1].forEach(function(d){
      ell(c, HCX+d*8.6, y, 7.4, 6.6); FS2(c,"rgba(255,255,255,.84)",3);
    });
    c.strokeStyle=OUTC; c.lineWidth=2.6;
    c.beginPath(); c.moveTo(HCX-1.4,y); c.lineTo(HCX+1.4,y); c.stroke();
    c.lineWidth=2.4;
    c.beginPath(); c.moveTo(HCX-16,y-1); c.lineTo(HCX-19,y-3); c.stroke();
    c.beginPath(); c.moveTo(HCX+16,y-1); c.lineTo(HCX+19,y-3); c.stroke();
    c.fillStyle="rgba(255,255,255,.7)";
    ell(c,HCX-10.6,y-2.4,2.4,1.6,-0.5); c.fill(); ell(c,HCX+6.6,y-2.4,2.4,1.6,-0.5); c.fill();
    c.strokeStyle="#FFF8EC"; c.lineWidth=1.6;
    c.beginPath(); c.moveTo(HCX-0.4,y-1); c.lineTo(HCX+0.4,y-1); c.stroke();
  },
  goggles: function(c){
    var y = gy(8.2);
    rrc(c, HCX-18, y-7, 36, 13, 5.6); FS2(c,"#C9A227",2.8);
    [-1,1].forEach(function(d){
      ell(c, HCX+d*8, y, 6.4, 5); FS2(c,"#7FE0D0",2.2);
      c.fillStyle="rgba(255,255,255,.5)"; ell(c,HCX+d*8-2,y-1.6,2,1.4,-0.5); c.fill();
    });
    c.strokeStyle="#8A5E3C"; c.lineWidth=2;
    c.beginPath(); c.moveTo(HCX-18,y-1); c.lineTo(HCX-21,y-2); c.stroke();
    c.beginPath(); c.moveTo(HCX+18,y-1); c.lineTo(HCX+21,y-2); c.stroke();
  },
  oneeye: function(c){
    var y = gy(8.6);
    ell(c, HCX, y, 9, 8); FS2(c,"#FFF8EC",2.8);
    c.fillStyle="#7FE0D0"; ell(c, HCX, y, 5.4, 5); c.fill();
    c.fillStyle=OUTC; ell(c, HCX, y, 2.4, 3.6); c.fill();
    c.fillStyle="#FFF"; ell(c, HCX-2, y-2.4, 1.6, 1.6); c.fill();
  },
  /* ── v13 신규 5종 ── */
  gold: function(c){
    var y = gy(8.8);
    [-1,1].forEach(function(d){
      ell(c, HCX+d*8.2, y, 6.6, 5.8); FS2(c,"rgba(255,248,236,.55)",2.6,"#D9A316");
    });
    c.strokeStyle="#D9A316"; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(HCX-1.6,y); c.lineTo(HCX+1.6,y); c.stroke();
    c.beginPath(); c.moveTo(HCX-14.8,y-1); c.lineTo(HCX-18.4,y-2.6); c.stroke();
    c.beginPath(); c.moveTo(HCX+14.8,y-1); c.lineTo(HCX+18.4,y-2.6); c.stroke();
  },
  starpatch: function(c){
    var y = gy(8.6);
    c.strokeStyle=OUTC; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(HCX-17,y-5); c.quadraticCurveTo(HCX,y-9,HCX+17,y-4); c.stroke();
    rrc(c, HCX-14, y-5, 11.5, 10.5, 3); FS2(c,"#6E5BD8",2.4);
    c.beginPath();
    for (var k=0;k<10;k++){
      var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? 4 : 1.7;
      c.lineTo(HCX-8.2+Math.cos(a)*q, y+0.2+Math.sin(a)*q);
    }
    c.closePath(); FS2(c,"#FFD45E",0);
  },
  sleepmask: function(c){
    var y = gy(8.4);
    c.strokeStyle=OUTC; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX-17,y-4); c.quadraticCurveTo(HCX,y-8,HCX+17,y-4); c.stroke();
    rrc(c, HCX-16, y-5.6, 32, 11, 5.4); FS2(c,"#B9A7FF",2.6);
    c.strokeStyle="#FFF8EC"; c.lineWidth=2; c.lineCap="round";
    [-1,1].forEach(function(d){
      c.beginPath(); c.arc(HCX+d*7.4, y-0.6, 4.2, 0.3, Math.PI-0.3); c.stroke();
    });
  },

  /* ── v17 신규 10종 ── 눈은 행 8~10, 중심 ±8.2. 그 위를 덮거나 옆에 붙인다. */
  snorkel: function(c){
    var y = gy(8.8);
    rrc(c, HCX-17, y-7, 34, 14, 6.4); FS2(c,"rgba(206,240,255,.66)",2.8,"#5FA8F5");
    c.strokeStyle="#2F77C4"; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX, y-7); c.lineTo(HCX, y+7); c.stroke();
    rrc(c, HCX-20, y-3, 5, 6, 2); FS2(c,"#2F77C4",2);
    rrc(c, HCX+16, y-20, 5, 22, 2.4); FS2(c,"#FF9F3C",2.4);
    c.fillStyle="rgba(255,255,255,.6)";
    ell(c, HCX-9, y-3, 3.4, 2.4); c.fill();
  },
  bandaid: function(c){
    var y = gy(11.6);
    c.save(); c.translate(HCX, y); c.rotate(-0.34);
    rrc(c,-11,-4,22,8,3.4); FS2(c,"#FFD9A0",2.2);
    rrc(c,-4,-4,8,8,2.4); FS2(c,"#FFE9CE",1.8);
    c.fillStyle="rgba(160,120,70,.5)";
    [-2,0,2].forEach(function(a){ [-2,2].forEach(function(b){
      ell(c,b,a,0.8,0.8); c.fill();
    }); });
    c.restore();
  },
  moustache: function(c){
    var y = gy(12.6);
    c.beginPath();
    c.moveTo(HCX, y);
    c.quadraticCurveTo(HCX-7, y-5, HCX-14, y-2);
    c.quadraticCurveTo(HCX-17, y+4, HCX-9, y+4);
    c.quadraticCurveTo(HCX-4, y+4, HCX, y+1.4);
    c.quadraticCurveTo(HCX+4, y+4, HCX+9, y+4);
    c.quadraticCurveTo(HCX+17, y+4, HCX+14, y-2);
    c.quadraticCurveTo(HCX+7, y-5, HCX, y);
    c.closePath(); FS2(c,"#6E4A2C",2.4);
  },
  clownnose: function(c){
    var y = gy(11.8);
    ell(c, HCX, y, 6.4, 6.0); FS2(c,"#FF5B5B",2.6);
    c.fillStyle="rgba(255,255,255,.55)";
    ell(c, HCX-2, y-2, 2.2, 1.8); c.fill();
  },
  rainbowg: function(c){
    var y = gy(8.8), cols = ["#FF5B5B","#FF9F3C","#FFD45E","#8FE07A","#5FA8F5","#B9A7FF"];
    [-1,1].forEach(function(d){
      c.save();
      rrc(c, HCX+d*8.2-7.4, y-6, 14.8, 12, 5); c.clip();
      for (var i=0;i<6;i++){
        c.fillStyle = cols[i];
        c.fillRect(HCX+d*8.2-7.4, y-6+i*2, 14.8, 2.2);
      }
      c.restore();
      rrc(c, HCX+d*8.2-7.4, y-6, 14.8, 12, 5); FS2(c,null,2.4);
    });
    c.strokeStyle=OUTC; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX-0.8,y); c.lineTo(HCX+0.8,y); c.stroke();
  },
  pixelshade: function(c){
    var y = gy(8.6);
    rrc(c, HCX-18, y-6, 36, 12, 1.5); FS2(c,"#3B3B46",2.4);
    c.fillStyle="#5AA3EE";
    [0,1,2,3].forEach(function(i){
      c.fillRect(HCX-15+i*3.6, y-3.6, 2.6, 2.6);
      c.fillRect(HCX+4+i*3.2, y+0.6, 2.6, 2.6);
    });
    c.fillStyle="#FFD45E";
    c.fillRect(HCX-15, y+0.6, 2.6, 2.6);
    c.fillRect(HCX+14.4, y-3.6, 2.6, 2.6);
  }
}
};

/* 표정 꾸미기 — 눈 사이 가운데가 (0,0), 두 눈은 x=±10인 자리에 그린다.
   EVEYE에 있는 표정은 원래 눈을 지운 그림(noEye) 위에 그려서 눈이 겹쳐 보이지 않는다. */
var EINK = "#4A2A1E";
var EVEYE = { sleepy:1, wink:1, angry:1, swirl:1, dewy:1, fire:1, star:1, smileeyes:1, sleepbubble:1 };
function eln(c, w, col){ c.strokeStyle = col || EINK; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
function eball(c, x, y, rx, ry){
  c.fillStyle = EINK; ell(c, x, y, rx, ry); c.fill();
  c.fillStyle = "#FFF"; ell(c, x-rx*0.3, y-ry*0.42, rx*0.34, ry*0.28); c.fill();
  c.fillStyle = "rgba(255,255,255,.7)"; ell(c, x+rx*0.34, y+ry*0.42, rx*0.18, ry*0.14); c.fill();
}
function echeek(c, a, side){
  (side ? [-1] : [-1,1]).forEach(function(d){ c.fillStyle = "rgba(255,128,150," + a + ")"; ell(c, d*15, 9, 4.6, 2.8); c.fill(); });
}
function eboth(f, side){ f(-1); if (!side) f(1); }       /* 옆모습(side)의 볼은 보이는 쪽만 */
var EV = {
  sleepy: function(c){
    eboth(function(d){
      c.save(); c.beginPath(); c.rect(d*10-8, 0, 16, 12); c.clip(); eball(c, d*10, 0.6, 3.9, 5); c.restore();
      c.beginPath(); c.moveTo(d*4.8, -0.6); c.quadraticCurveTo(d*10, -1.4, d*15.4, 1.4); eln(c, 1.9);
    });
  },
  wink: function(c){
    c.beginPath(); c.moveTo(-15, 1.8); c.quadraticCurveTo(-10, -5.4, -5, 1.8); eln(c, 2.2);
    eball(c, 10, 0, 4.1, 5.4);
    c.beginPath(); c.moveTo(13.4, -3.4); c.lineTo(16, -5); c.moveTo(14, -0.8); c.lineTo(16.8, -1.4); eln(c, 1.3);
  },
  angry: function(c){
    eboth(function(d){
      c.save(); c.beginPath(); c.moveTo(d*3, 0.6); c.lineTo(d*17, -5.4); c.lineTo(d*17, 9); c.lineTo(d*3, 9); c.closePath(); c.clip();
      eball(c, d*10, 0.8, 4.1, 5.2); c.restore();
      c.beginPath(); c.moveTo(d*4, 0); c.lineTo(d*16, -5.4); eln(c, 2.4);
    });
  },
  swirl: function(c){
    eboth(function(d){
      c.beginPath();
      for (var k=0;k<=44;k++){ var a = k*0.33, r = 0.4 + k*0.135; c.lineTo(d*10 + d*Math.cos(a)*r, Math.sin(a)*r); }
      eln(c, 1.5);
    });
  },
  tears: function(c){
    eboth(function(d){
      var x = d*11.5, g = c.createLinearGradient(0, 4, 0, 14);
      g.addColorStop(0, "#CDEFFF"); g.addColorStop(1, "#5DB8F2");
      c.beginPath(); c.moveTo(x, 4.2); c.bezierCurveTo(x+1.2, 7.4, x+3.6, 8.6, x+3.4, 11);
      c.bezierCurveTo(x+3.2, 14.6, x-3.2, 14.6, x-3.4, 11); c.bezierCurveTo(x-3.6, 8.6, x-1.2, 7.4, x, 4.2);
      c.closePath(); c.fillStyle = g; c.fill(); eln(c, 0.9, "#3E8FC8");
      c.fillStyle = "rgba(255,255,255,.9)"; ell(c, x-1.3, 10.4, 0.8, 1.4, 0.3); c.fill();
    });
  },
  blush: function(c, t, side){
    eboth(function(d){
      var g = c.createRadialGradient(d*15, 9, 0.5, d*15, 9, 6);
      g.addColorStop(0, "rgba(255,104,134,.85)"); g.addColorStop(.55, "rgba(255,120,146,.6)"); g.addColorStop(1, "rgba(255,120,146,0)");
      c.save(); c.translate(0, 9); c.scale(1, 0.68); c.translate(0, -9); c.fillStyle = g; c.beginPath(); c.arc(d*15, 9, 6, 0, 6.2832); c.fill(); c.restore();
      c.beginPath(); c.moveTo(d*15-1.4, 10.2); c.lineTo(d*15-0.4, 7.8); c.moveTo(d*15+1.2, 10.2); c.lineTo(d*15+2.2, 7.8); eln(c, 0.9, "rgba(214,62,98,.75)");
    }, side);
  },
  scar: function(c){                           /* 눈 위아래로만 그어서 눈을 가리지 않는다 */
    c.beginPath(); c.moveTo(-12.6, -12); c.lineTo(-11, -6.6); c.moveTo(-9.4, 6.4); c.lineTo(-7.6, 12); eln(c, 1.9, "#A8483F");
    c.beginPath(); c.moveTo(-14, -9); c.lineTo(-9.8, -10); c.moveTo(-10.8, 9.6); c.lineTo(-6.6, 8.6); eln(c, 1.2, "#A8483F");
  },
  dewy: function(c){
    eboth(function(d){
      var x = d*10, g = c.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, "#3A2018"); g.addColorStop(.5, "#5A3A6E"); g.addColorStop(1, "#A58BE8");
      ell(c, x, 0, 5.7, 6.8); c.fillStyle = g; c.fill(); eln(c, 1.3);
      c.fillStyle = "#FFF"; ell(c, x-1.9, -2.7, 2, 2.3); c.fill(); ell(c, x+2.1, 2.4, 1.1, 1.2); c.fill();
      c.fillStyle = "rgba(255,255,255,.55)"; ell(c, x-0.8, 4.2, 2.2, 1); c.fill();
    });
  },
  fire: function(c){
    eboth(function(d){
      function fl(k, col, ln){
        c.save(); c.translate(d*10, 5.4); c.scale(d*k, k);
        c.beginPath(); c.moveTo(0.6, -14);
        c.bezierCurveTo(1.4, -10.4, 5.6, -8.4, 5.4, -3.4); c.bezierCurveTo(5.2, 1.2, -5.2, 1.2, -5.4, -3.4);
        c.bezierCurveTo(-5.5, -5.8, -4.2, -7.2, -3.8, -9.4); c.bezierCurveTo(-2.4, -8.6, -1.9, -7.8, -1.7, -6.8);
        c.bezierCurveTo(-0.4, -8.8, 0.2, -11, 0.6, -14); c.closePath();
        c.restore(); c.fillStyle = col; c.fill(); if (ln) eln(c, 1.2, "#8A2E16");
      }
      fl(1, "#FF6B35", 1); fl(0.66, "#FFB03A"); fl(0.36, "#FFF0A8");
    });
  },
  star: function(c){
    eboth(function(d){
      var x = d*10;
      c.beginPath();
      for (var k=0;k<10;k++){ var a = -Math.PI/2 + k*Math.PI/5, q = k%2 ? 3.7 : 7; c.lineTo(x+Math.cos(a)*q, 0.3+Math.sin(a)*q); }
      c.closePath(); eln(c, 3.4, "#8A5212"); var g = c.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, "#FFE98A"); g.addColorStop(1, "#FFB92E"); c.fillStyle = g; c.fill(); eln(c, 1, g);
      c.fillStyle = "rgba(255,255,255,.85)"; ell(c, x-1.6, -1.8, 1.5, 1, -0.6); c.fill();
    });
  },
  freckle: function(c, t, side){
    echeek(c, .34, side); c.fillStyle = "rgba(122,66,36,.8)";
    eboth(function(d){ [[12.4,7.6],[15.2,9.6],[17.8,7.4]].forEach(function(p){ ell(c, d*p[0], p[1], 0.95, 0.9); c.fill(); }); }, side);
  },
  catwhisker: function(c){
    eboth(function(d){
      [[6.4,4.6],[9.4,9.6],[12.4,14.4]].forEach(function(p){
        c.beginPath(); c.moveTo(d*12, p[0]); c.quadraticCurveTo(d*17, (p[0]+p[1])/2 - 0.8, d*22, p[1]); eln(c, 1.3);
      });
    });
  },
  smileeyes: function(c, t, side){
    echeek(c, .5, side);
    eboth(function(d){ c.beginPath(); c.moveTo(d*10-5, 2.4); c.quadraticCurveTo(d*10, -6.4, d*10+5, 2.4); eln(c, 2.3); });
  },
  sleepbubble: function(c, t){
    eboth(function(d){ c.beginPath(); c.moveTo(d*10-4.8, -0.6); c.quadraticCurveTo(d*10, 5, d*10+4.8, -0.6); eln(c, 2.1); });
    var r = 4.2 + Math.sin((t||0)*1.4)*1.3, x = 3 + r, y = 8 + r*0.3;
    ell(c, x, y, r, r*0.95); c.fillStyle = "rgba(196,232,255,.72)"; c.fill(); eln(c, 1, "#5FA9D8");
    c.fillStyle = "#FFF"; ell(c, x-r*0.36, y-r*0.38, r*0.26, r*0.18, -0.6); c.fill();
  }
};
/* 원래 눈을 지운 그림 — 눈 자리의 어두운 덩어리를 찾아 둘레 털색으로 메운다. 한 번만 만들어 두고 쓴다 */
var NOEYE = {};
function noEye(k, im, a){
  if (NOEYE[k]) return NOEYE[k];
  var W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement("canvas"), x = cv.getContext("2d");
  cv.width = W; cv.height = H; x.drawImage(im, 0, 0);
  try {
    var I = x.getImageData(0,0,W,H), D = I.data, rt = a[8]*Math.PI/180;
    [-.5,.5].forEach(function(q){
      var ex = W/2 + a[3] + Math.cos(rt)*q*a[5], ey = H - a[4] + Math.sin(rt)*q*a[5], rx = a[5]*.31, ry = a[5]*.38;
      var X0 = Math.max(2, Math.floor(ex-rx-4)), X1 = Math.min(W-3, Math.ceil(ex+rx+4)), Y0 = Math.max(2, Math.floor(ey-ry-4)), Y1 = Math.min(H-3, Math.ceil(ey+ry+4));
      var w = X1-X0+1, h = Y1-Y0+1, M = new Uint8Array(w*h), N, st = [], i, j, p, n, c;
      function lum(i,j){ var o = ((j+Y0)*W+i+X0)*4; return D[o+3] < 200 ? 999 : D[o]*.3 + D[o+1]*.59 + D[o+2]*.11; }
      function rim(i,j){ return lum(i,j) > 900 || lum(i+3,j) > 900 || lum(i-3,j) > 900 || lum(i,j-3) > 900 || !D[((j+Y0)*W+i+X0)*4+3]; }   /* 머리 테두리는 건드리지 않는다 */
      function into(i,j,k){ var dx = (i+X0-ex)/(rx*k), dy = (j+Y0-ey)/(ry*k); return dx*dx+dy*dy < 1; }
      for (j=0;j<h;j++) for (i=0;i<w;i++) if (into(i,j,.62) && lum(i,j) < 95 && !rim(i,j)){ M[j*w+i] = 1; st.push(j*w+i); }
      while (st.length){                        /* 눈과 이어진 어두운 곳까지 */
        p = st.pop(); i = p%w; j = (p-i)/w;
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var u = i+d[0], v = j+d[1];
          if (u>=0&&v>=0&&u<w&&v<h && !M[v*w+u] && into(u,v,1) && lum(u,v) < 110 && !rim(u,v)){ M[v*w+u] = 1; st.push(v*w+u); } });
      }
      for (j=0;j<h;j++){                        /* 반짝이·흰자까지 줄마다 채우고 */
        var l = -1, r = -1; for (i=0;i<w;i++) if (M[j*w+i]){ if (l<0) l = i; r = i; }
        for (i=l; l>=0 && i<=r; i++) M[j*w+i] = 1;
      }
      for (n=0;n<3;n++){ N = M.slice(); for (j=1;j<h-1;j++) for (i=1;i<w-1;i++) if (M[j*w+i]) N[j*w+i-1] = N[j*w+i+1] = N[(j-1)*w+i] = N[(j+1)*w+i] = 1; M = N; }
      for (j=0;j<h;j++) for (i=0;i<w;i++) if (M[j*w+i] && rim(i,j)) M[j*w+i] = 0;
      for (n=0;n<80;n++){                       /* 바깥에서 안쪽으로 털색을 번지게 */
        var todo = [];
        for (j=1;j<h-1;j++) for (i=1;i<w-1;i++) if (M[j*w+i]){
          var s0 = 0, s1 = 0, s2 = 0, m = 0;
          for (var v=-1;v<2;v++) for (var u=-1;u<2;u++) if (!M[(j+v)*w+i+u] && (n || lum(i+u,j+v) > 75 && lum(i+u,j+v) < 999)){ c = ((j+v+Y0)*W+i+u+X0)*4; s0 += D[c]; s1 += D[c+1]; s2 += D[c+2]; m++; }
          if (m > 1) todo.push([j*w+i, s0/m, s1/m, s2/m]);
        }
        if (!todo.length) break;
        todo.forEach(function(t){ var i = t[0]%w, j = (t[0]-i)/w, o = ((j+Y0)*W+i+X0)*4; D[o] = t[1]; D[o+1] = t[2]; D[o+2] = t[3]; D[o+3] = 255; M[t[0]] = 0; });
      }
    });
    x.putImageData(I,0,0);
  } catch(e){ cv = im; }
  return (NOEYE[k] = cv);
}

CV.neck = {
  ribbon: function(c){
    var y = gy(16.4);
    rrc(c, HCX-13, y-2, 26, 4.4, 2); FS2(c,"#E05C87",2);
    bowAt(c, HCX, y, 0.82, "#FF8FB4", "#FFD45E");
  },
  bowtie: function(c){
    var y = gy(17);
    c.beginPath();
    c.moveTo(HCX-1.6,y); c.lineTo(HCX-12,y-6); c.lineTo(HCX-12,y+6); c.closePath();
    FS2(c,"#FF8FB4",2.2);
    c.beginPath();
    c.moveTo(HCX+1.6,y); c.lineTo(HCX+12,y-6); c.lineTo(HCX+12,y+6); c.closePath();
    FS2(c,"#FF8FB4",2.2);
    rrc(c, HCX-2.6, y-3.4, 5.2, 6.8, 2); FS2(c,"#E05C87",2);
  },
  scarf: function(c){
    var y = gy(16.6);
    c.beginPath();
    c.moveTo(HCX-13, y-3); c.quadraticCurveTo(HCX, y+4, HCX+13, y-3);
    c.lineTo(HCX+13, y+3); c.quadraticCurveTo(HCX, y+10, HCX-13, y+3);
    c.closePath(); FS2(c,"#7FE0D0",2.4);
    c.save(); c.translate(HCX+10, y+3); c.rotate(0.22);
    rrc(c,-3.4,0,6.8,15,2.6); FS2(c,"#49B9A6",2.2);
    c.fillStyle="rgba(255,255,255,.3)"; c.fillRect(-2.4, 2, 1.8, 11);
    c.restore();
  },
  bell: function(c){
    var y = gy(16.4);
    rrc(c, HCX-13, y-2.2, 26, 4.6, 2.2); FS2(c,"#FF5B5B",2.2);
    ell(c, HCX, y+6, 5.2, 5); FS2(c,"#FFD45E",2.2);
    c.fillStyle="#D9A316"; c.fillRect(HCX-5, y+5.6, 10, 1.6);
    c.fillStyle=OUTC; ell(c, HCX, y+9.4, 1.4, 1.4); c.fill();
    c.fillStyle="rgba(255,255,255,.55)"; ell(c, HCX-1.8, y+4.2, 1.5, 1.2); c.fill();
  },
  pearl: function(c){
    var y = gy(16.8);
    for (var i=-4;i<=4;i++){
      var x = HCX + i*4.4, yy = y + Math.abs(i)*0.55;
      ell(c, x, yy, 2.5, 2.5); FS2(c,"#FFF8EC",1.5);
      c.fillStyle="rgba(255,255,255,.75)"; ell(c, x-0.7, yy-0.7, 0.9, 0.9); c.fill();
    }
  },
  tie: function(c){
    var y = gy(16);
    rrc(c, HCX-11, y-2, 22, 4, 1.8); FS2(c,"#FFF8EC",2);
    c.beginPath();
    c.moveTo(HCX-3.6, y+1); c.lineTo(HCX+3.6, y+1); c.lineTo(HCX+2.4, y+5); c.lineTo(HCX-2.4, y+5);
    c.closePath(); FS2(c,"#FF5B5B",2);
    c.beginPath();
    c.moveTo(HCX-3.2, y+5); c.lineTo(HCX+3.2, y+5); c.lineTo(HCX+4.4, y+16);
    c.lineTo(HCX, y+20); c.lineTo(HCX-4.4, y+16); c.closePath(); FS2(c,"#FF5B5B",2.2);
    c.fillStyle="rgba(255,255,255,.22)"; c.fillRect(HCX-2.6, y+6, 2, 11);
  },
  frill: function(c){
    var y = gy(15.8);
    c.beginPath();
    c.moveTo(HCX-15, y);
    for (var i=0;i<6;i++) c.arc(HCX-12.5+i*5, y, 2.6, Math.PI, 0, true);
    c.lineTo(HCX+15, y-4); c.lineTo(HCX-15, y-4); c.closePath();
    FS2(c,"#FFF8EC",2.2);
    c.strokeStyle="rgba(58,46,40,.3)"; c.lineWidth=1.3;
    for (var j=-2;j<=2;j++){ c.beginPath(); c.moveTo(HCX+j*5.6, y-4); c.lineTo(HCX+j*5.6, y+1.4); c.stroke(); }
  },
  medal: function(c){
    var y = gy(15.6);
    c.beginPath();
    c.moveTo(HCX-7, y-2); c.lineTo(HCX-2, y+8); c.lineTo(HCX+2, y+8); c.lineTo(HCX+7, y-2);
    c.closePath(); FS2(c,"#FF5B5B",2);
    ell(c, HCX, y+13, 6.4, 6.4); FS2(c,"#FFD45E",2.4);
    ell(c, HCX, y+13, 3.8, 3.8); FS2(c,"#D9A316",1.6);
    c.fillStyle="#FFF3B0";
    c.beginPath();
    for (var k=0;k<10;k++){
      var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? 3 : 1.3;
      c.lineTo(HCX+Math.cos(a)*q, y+13+Math.sin(a)*q);
    }
    c.closePath(); c.fill();
  },
  chain: function(c){
    var y = gy(16.6);
    for (var i=-5;i<=5;i++){
      ell(c, HCX+i*3.8, y+Math.abs(i)*0.5, 2.3, 2.9); FS2(c,"#FFD45E",1.5);
    }
    ell(c, HCX, y+9, 4.4, 4.4); FS2(c,"#D9A316",2);
    c.fillStyle="#FFF3B0"; ell(c, HCX-1, y+8, 1.4, 1.4); c.fill();
  },
  bandana: function(c){
    var y = gy(16);
    c.beginPath();
    c.moveTo(HCX-13, y-2); c.lineTo(HCX+13, y-2); c.lineTo(HCX, y+15);
    c.closePath(); FS2(c,"#FF5B5B",2.4);
    c.save(); c.beginPath();
    c.moveTo(HCX-13, y-2); c.lineTo(HCX+13, y-2); c.lineTo(HCX, y+15); c.closePath(); c.clip();
    c.fillStyle="rgba(255,255,255,.5)";
    [[-6,2],[4,1],[-1,7]].forEach(function(p){ ell(c, HCX+p[0], y+p[1], 1.9, 1.9); c.fill(); });
    c.restore();
    c.beginPath();
    c.moveTo(HCX-13, y-2); c.lineTo(HCX+13, y-2); c.lineTo(HCX, y+15); c.closePath(); FS2(c,null,2.4);
  },
  lei: function(c){
    var y = gy(16.2);
    for (var i=-4;i<=4;i++){
      var x = HCX + i*4.6, yy = y + Math.abs(i)*0.7;
      var col = ["#FF8FB4","#FFD45E","#8FE07A"][(i+5)%3];
      for (var p=0;p<5;p++){
        var a = p*1.2566;
        ell(c, x+Math.cos(a)*2.2, yy+Math.sin(a)*2.2, 1.7, 1.3, a); FS2(c,col,1.1);
      }
    }
  },
  camera: function(c){
    var y = gy(15.8);
    c.strokeStyle="#6B5848"; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(HCX-12, y-3); c.quadraticCurveTo(HCX, y+5, HCX+12, y-3); c.stroke();
    rrc(c, HCX-8.5, y+6, 17, 11, 2.6); FS2(c,"#3C3A52",2.4);
    rrc(c, HCX-4, y+4.4, 8, 2.6, 1); FS2(c,"#2B231E",1.6);
    ell(c, HCX, y+11.6, 4, 4); FS2(c,"#8A94A6",1.8);
    ell(c, HCX, y+11.6, 2, 2); FS2(c,"#9FE3F5",1.2);
    c.fillStyle="#FFD45E"; c.fillRect(HCX+4.6, y+7.4, 2.4, 2);
  },
  shawl: function(c){
    var y = gy(15.6);
    c.beginPath();
    c.moveTo(HCX-17, y); c.quadraticCurveTo(HCX, y-5, HCX+17, y);
    c.quadraticCurveTo(HCX+11, y+13, HCX, y+15);
    c.quadraticCurveTo(HCX-11, y+13, HCX-17, y);
    c.closePath(); FS2(c,"#B9A7FF",2.6);
    c.strokeStyle="rgba(110,91,216,.55)"; c.lineWidth=1.6;
    for (var i=-2;i<=2;i++){
      c.beginPath(); c.moveTo(HCX+i*6, y-2); c.quadraticCurveTo(HCX+i*5, y+7, HCX+i*3.4, y+13); c.stroke();
    }
  },
  starn: function(c){
    var y = gy(16.6);
    for (var i=-5;i<=5;i++){ ell(c, HCX+i*3.6, y+Math.abs(i)*0.5, 1.7, 1.7); FS2(c,"#FFF8EC",1.2); }
    c.beginPath();
    for (var k=0;k<10;k++){
      var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? 5.4 : 2.3;
      c.lineTo(HCX+Math.cos(a)*q, y+9+Math.sin(a)*q);
    }
    c.closePath(); FS2(c,"#FFD45E",2);
  },
  neckband: function(c){
    var y = gy(16.4);
    rrc(c, HCX-13, y-3, 26, 6.4, 3); FS2(c,"#3C3A52",2.4);
    rrc(c, HCX-10, y-1.2, 20, 2.8, 1.4); FS2(c,"#7FE0D0",1.4);
  },
  tielong: function(c){
    var y = gy(15.6);
    rrc(c, HCX-10, y-2, 20, 3.6, 1.6); FS2(c,"#FFF8EC",2);
    c.beginPath();
    c.moveTo(HCX-3.4, y+1); c.lineTo(HCX+3.4, y+1); c.lineTo(HCX+2.2, y+5); c.lineTo(HCX-2.2, y+5);
    c.closePath(); FS2(c,"#6E5BD8",2);
    c.beginPath();
    c.moveTo(HCX-3, y+5); c.lineTo(HCX+3, y+5); c.lineTo(HCX+4.6, y+22);
    c.lineTo(HCX, y+27); c.lineTo(HCX-4.6, y+22); c.closePath(); FS2(c,"#6E5BD8",2.2);
    c.strokeStyle="rgba(255,255,255,.35)"; c.lineWidth=1.6;
    for (var i=0;i<3;i++){ c.beginPath(); c.moveTo(HCX-3.4, y+8+i*5); c.lineTo(HCX+3.4, y+6+i*5); c.stroke(); }
  },
  ruff: function(c){
    var y = gy(15.6);
    for (var i=-4;i<=4;i++){
      ell(c, HCX+i*4.2, y + Math.abs(i)*0.8, 3.6, 4.6); FS2(c,"#B9A7FF",1.8);
    }
    ell(c, HCX, y-1, 7, 3); FS2(c,"#8871E0",1.8);
  },
  whistle: function(c){
    var y = gy(16.2);
    for (var i=-5;i<=5;i++){ ell(c, HCX+i*3.6, y+Math.abs(i)*0.5, 1.6, 1.6); FS2(c,"#FFD45E",1.1); }
    c.save(); c.translate(HCX, y+10); c.rotate(0.25);
    rrc(c,-6,-3.4,12,6.8,3); FS2(c,"#D9A316",2);
    ell(c, 3.4, 0, 1.6, 1.6); FS2(c,"#FFF8EC",1.2);
    c.restore();
  },
  bowbig: function(c){
    var y = gy(15.8);
    bowAt(c, HCX, y, 1.25, "#FF8FB4", "#FFD45E");
    c.save(); c.translate(HCX, y+4);
    c.beginPath();
    c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(5, 13); c.lineTo(0, 11); c.lineTo(-5, 13);
    c.closePath(); FS2(c,"#E05C87",2);
    c.restore();
  },
  scarf2: function(c){
    var y = gy(15.8);
    c.beginPath();
    c.moveTo(HCX-14, y-3); c.quadraticCurveTo(HCX, y+4, HCX+14, y-3);
    c.lineTo(HCX+14, y+3.4); c.quadraticCurveTo(HCX, y+11, HCX-14, y+3.4);
    c.closePath(); FS2(c,"#FF8D5C",2.4);
    c.save(); c.translate(HCX-11, y+4); c.rotate(-0.18);
    rrc(c,-3.6,0,7.2,22,2.8); FS2(c,"#E8732E",2.2);
    c.strokeStyle="rgba(255,255,255,.3)"; c.lineWidth=1.4;
    for (var i=0;i<4;i++){ c.beginPath(); c.moveTo(-3, 3+i*5); c.lineTo(3, 3+i*5); c.stroke(); }
    c.restore();
  },
  /* ── v13 신규 5종 ── */
  choker: function(c){
    var y = gy(16.2);
    rrc(c, HCX-13, y-2.6, 26, 5.2, 2.6); FS2(c,"#3C3A52",2.4);
    ell(c, HCX, y+4.4, 3.4, 3.4); FS2(c,"#FF8FB4",1.8);
    c.fillStyle="rgba(255,255,255,.5)"; ell(c, HCX-1, y+3.4, 1.1, 1); c.fill();
  },
  beads: function(c){
    var y = gy(16.4), cols = ["#FF8FB4","#7FE0D0","#FFD45E","#B9A7FF"];
    for (var i=-5;i<=5;i++){
      var x = HCX + i*3.9, yy = y + Math.abs(i)*0.6;
      ell(c, x, yy, 2.6, 2.6); FS2(c, cols[(i+6)%4], 1.4);
      c.fillStyle="rgba(255,255,255,.55)"; ell(c, x-0.8, yy-0.8, 0.8, 0.8); c.fill();
    }
  },
  fur: function(c){
    var y = gy(15.8);
    for (var i=-5;i<=5;i++){
      ell(c, HCX+i*3.6, y + Math.sin(i*0.9)*1.6, 4.4, 5.2); FS2(c,"#FFF8EC",1.6);
    }
    c.fillStyle="rgba(201,212,240,.55)";
    for (var j=-4;j<=4;j+=2){ ell(c, HCX+j*3.8, y+1.4, 2.4, 2.8); c.fill(); }
  },
  lanyard: function(c){
    var y = gy(15.4);
    c.strokeStyle="#5FA8F5"; c.lineWidth=2.6;
    c.beginPath(); c.moveTo(HCX-11, y-3); c.quadraticCurveTo(HCX, y+6, HCX+11, y-3); c.stroke();
    rrc(c, HCX-6.5, y+6, 13, 16, 2.4); FS2(c,"#FFF8EC",2.2);
    c.fillStyle="#5FA8F5"; c.fillRect(HCX-6.5, y+6, 13, 4.4);
    c.fillStyle="#C9D4F0"; ell(c, HCX, y+14, 3, 3.4); c.fill();
    c.strokeStyle="rgba(58,46,40,.35)"; c.lineWidth=1.2;
    c.beginPath(); c.moveTo(HCX-4, y+19); c.lineTo(HCX+4, y+19); c.stroke();
  },
  crystal: function(c){
    var y = gy(16.2);
    c.strokeStyle="#8A94A6"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(HCX-11, y-2); c.quadraticCurveTo(HCX, y+5, HCX+11, y-2); c.stroke();
    c.save(); c.translate(HCX, y+10);
    c.beginPath();
    c.moveTo(0,-7); c.lineTo(4.6,-1.6); c.lineTo(2.6,8); c.lineTo(-2.6,8); c.lineTo(-4.6,-1.6);
    c.closePath(); FS2(c,"#B9A7FF",2);
    c.fillStyle="rgba(255,255,255,.5)";
    c.beginPath(); c.moveTo(0,-7); c.lineTo(4.6,-1.6); c.lineTo(0,-1.6); c.closePath(); c.fill();
    c.restore();
  },

  /* ── v17 신규 10종 ── 목은 행 15~18. 턱 아래, 몸통 위에 걸친다. */
  neckphones: function(c){
    var y = gy(16.2);
    c.strokeStyle="#3B3B46"; c.lineWidth=3.4; c.lineCap="round";
    c.beginPath(); c.arc(HCX, y+1, 13, Math.PI*1.08, Math.PI*1.92, true); c.stroke();
    [-1,1].forEach(function(d){
      rrc(c, HCX+d*13-4.4, y-4, 8.8, 11, 4); FS2(c,"#5AA3EE",2.4);
      c.fillStyle="rgba(255,255,255,.4)";
      ell(c, HCX+d*13, y+1, 2.4, 3.2); c.fill();
    });
  },
  towel: function(c){
    var y = gy(15.8);
    [-1,1].forEach(function(d){
      c.beginPath();
      c.moveTo(HCX+d*4, y-2);
      c.quadraticCurveTo(HCX+d*13, y+2, HCX+d*11, y+15);
      c.lineTo(HCX+d*4, y+14);
      c.quadraticCurveTo(HCX+d*5, y+5, HCX+d*2, y);
      c.closePath(); FS2(c,"#FFF8EC",2.6);
      c.strokeStyle="#5FA8F5"; c.lineWidth=2;
      c.beginPath(); c.moveTo(HCX+d*4, y+8); c.lineTo(HCX+d*12, y+9); c.stroke();
    });
    rrc(c, HCX-6, y-4, 12, 5, 2.4); FS2(c,"#E8F2FA",2.2);
  },
  garland: function(c, t){
    var y = gy(16.6), cols = ["#FF5B5B","#FFD45E","#8FE07A","#5FA8F5","#B9A7FF"];
    c.strokeStyle="#4F6B52"; c.lineWidth=2.2;
    c.beginPath();
    c.moveTo(HCX-14, y-3); c.quadraticCurveTo(HCX, y+7, HCX+14, y-3); c.stroke();
    for (var i=0;i<5;i++){
      var px = HCX-12 + i*6, py = y + 1.6 + Math.sin(i/4*Math.PI)*4.4;
      var on = (Math.sin((t||0)*3 + i*1.2) > -0.2);
      ell(c, px, py, 3.2, 3.8); FS2(c, on ? cols[i] : "rgba(120,112,100,.55)", 1.8);
      if (on){ c.fillStyle="rgba(255,255,255,.6)"; ell(c,px-1,py-1,1,1); c.fill(); }
    }
  },
  keyring: function(c){
    var y = gy(16);
    c.strokeStyle="#A8B2C4"; c.lineWidth=2;
    c.beginPath(); c.moveTo(HCX-11,y-3); c.quadraticCurveTo(HCX,y+8,HCX+11,y-3); c.stroke();
    c.save(); c.translate(HCX+1, y+9); c.rotate(0.3);
    rrc(c,-2,-1,4,11,1.8); FS2(c,"#FFD45E",2);
    ell(c,0,-4,4,4); FS2(c,"#FFD45E",2);
    ell(c,0,-4,1.6,1.6); FS2(c,"#E8C987",0);
    c.fillStyle="#FFD45E"; c.fillRect(1,5,3,2); c.fillRect(1,8,3,2);
    c.restore();
  },
  binocular: function(c){
    var y = gy(16.4);
    c.strokeStyle="#5E5672"; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(HCX-10,y-5); c.quadraticCurveTo(HCX,y+4,HCX+10,y-5); c.stroke();
    c.save(); c.translate(HCX, y+8);
    [-1,1].forEach(function(d){
      rrc(c, d*5-4.6, -6, 9.2, 13, 3.4); FS2(c,"#3B3B46",2.4);
      ell(c, d*5, -6.4, 4.2, 2.2); FS2(c,"#A6DCFF",1.8);
    });
    rrc(c,-2,-3,4,4,1.4); FS2(c,"#5E5672",1.6);
    c.restore();
  },
  harmonica: function(c){
    var y = gy(16.6);
    c.strokeStyle="#A8822C"; c.lineWidth=2;
    c.beginPath(); c.moveTo(HCX-10,y-4); c.quadraticCurveTo(HCX,y+4,HCX+10,y-4); c.stroke();
    c.save(); c.translate(HCX, y+8);
    rrc(c,-11,-4,22,8,2.4); FS2(c,"#C9D4F0",2.4);
    rrc(c,-11,-1.4,22,3,1.2); FS2(c,"#8A8070",0);
    c.fillStyle="rgba(74,58,46,.4)";
    for (var i=0;i<6;i++) c.fillRect(-9+i*3.2, -3, 1.4, 2);
    c.restore();
  },
  candyneck: function(c){
    var y = gy(16.4), cols = ["#FF8FB4","#FFD45E","#8FE07A","#A6DCFF","#B9A7FF"];
    for (var i=0;i<7;i++){
      var a = -0.95 + i*0.317;
      var px = HCX + Math.sin(a)*14, py = y + Math.cos(a)*6 + 1;
      ell(c, px, py, 3.4, 3.2); FS2(c, cols[i%5], 1.8);
      c.fillStyle="rgba(255,255,255,.5)"; ell(c,px-1,py-1,1.1,1); c.fill();
    }
  },
  feathercollar: function(c){
    var y = gy(16);
    for (var i=0;i<9;i++){
      var a = -1.25 + i*0.3125;
      c.save();
      c.translate(HCX + Math.sin(a)*13, y + Math.cos(a)*5 + 2);
      c.rotate(a*0.8);
      ell(c, 0, 4, 3.6, 7.4); FS2(c,"#FFF8EC",1.8);
      c.restore();
    }
    rrc(c, HCX-9, y-2, 18, 5, 2.4); FS2(c,"#E8C987",2.2);
  },
  ropeknot: function(c){
    var y = gy(16.4);
    c.strokeStyle="#C9A06B"; c.lineWidth=4; c.lineCap="round";
    c.beginPath(); c.moveTo(HCX-13,y-3); c.quadraticCurveTo(HCX,y+6,HCX+13,y-3); c.stroke();
    c.strokeStyle="rgba(138,94,60,.55)"; c.lineWidth=1.4;
    for (var i=0;i<5;i++){
      c.beginPath();
      c.moveTo(HCX-10+i*5, y+1); c.lineTo(HCX-8+i*5, y+4); c.stroke();
    }
    ell(c, HCX, y+6, 5.2, 4.4); FS2(c,"#B08A5E",2.2);
  },
  starbadge: function(c){
    var y = gy(16.2);
    rrc(c, HCX-14, y-3, 28, 5.4, 2.6); FS2(c,"#5E5672",2.2);
    c.save(); c.translate(HCX+9, y+6);
    c.beginPath();
    for (var k=0;k<10;k++){
      var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0) ? 7.4 : 3.4;
      c.lineTo(Math.cos(a)*q, Math.sin(a)*q);
    }
    c.closePath(); FS2(c,"#FFD45E",2.2);
    c.restore();
  }
};

CV.back = {
  pack: function(c){
    rrc(c, HCX-16, BCY-9, 32, 22, 6); FS2(c,"#C9A227",2.8);
    rrc(c, HCX-11, BCY-4, 22, 9, 3); FS2(c,"#A8822C",2.2);
    c.strokeStyle="#8A5E3C"; c.lineWidth=2.4;
    [-1,1].forEach(function(d){
      c.beginPath(); c.moveTo(HCX+d*9, BCY-9); c.quadraticCurveTo(HCX+d*15, BCY-16, HCX+d*8, BCY-20); c.stroke();
    });
  },
  cape: function(c){
    c.beginPath();
    c.moveTo(HCX-13, BCY-11); c.quadraticCurveTo(HCX-24, BCY+6, HCX-18, BCY+20);
    c.lineTo(HCX+18, BCY+20); c.quadraticCurveTo(HCX+24, BCY+6, HCX+13, BCY-11);
    c.closePath(); FS2(c,"#8871E0",2.8);
    c.strokeStyle="rgba(58,46,40,.28)"; c.lineWidth=1.8;
    for (var i=-2;i<=2;i++){
      c.beginPath(); c.moveTo(HCX+i*7, BCY-9); c.quadraticCurveTo(HCX+i*8.4, BCY+6, HCX+i*8.8, BCY+19); c.stroke();
    }
    rrc(c, HCX-13, BCY-13, 26, 5, 2.4); FS2(c,"#6E5BD8",2.2);
  },
  fairy: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-6); c.scale(d,1);
      ell(c, 17, -5, 13, 9, -0.35); FS2(c,"rgba(185,167,255,.85)",2.2);
      ell(c, 15,  7, 10, 7,  0.35); FS2(c,"rgba(255,143,180,.85)",2.2);
      c.fillStyle="rgba(255,255,255,.45)"; ell(c, 14, -6, 4, 2.6, -0.35); c.fill();
      c.restore();
    });
  },
  wings: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-7);
      wingAt(c, d, "#FFF8EC", "#C9D4F0", 3);
      c.restore();
    });
  },
  bat: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-7); c.scale(d,1);
      c.beginPath();
      c.moveTo(7,-4);
      c.quadraticCurveTo(20,-13, 27,-7);
      c.lineTo(23,-1); c.lineTo(27,3); c.lineTo(21,6); c.lineTo(24,11);
      c.quadraticCurveTo(14,10, 7,5);
      c.closePath(); FS2(c,"#6E5BD8",2.4);
      c.strokeStyle="#4A3A96"; c.lineWidth=1.6;
      c.beginPath(); c.moveTo(9,-2); c.lineTo(22,0); c.moveTo(9,2); c.lineTo(20,6); c.stroke();
      c.restore();
    });
  },
  jet: function(c){
    [-1,1].forEach(function(d){
      rrc(c, HCX+d*13-5, BCY-10, 10, 20, 4); FS2(c,"#A8B2C4",2.4);
      c.fillStyle="rgba(255,255,255,.4)"; c.fillRect(HCX+d*13-3, BCY-8, 2.6, 12);
      c.beginPath();
      c.moveTo(HCX+d*13-4, BCY+10); c.quadraticCurveTo(HCX+d*13, BCY+21, HCX+d*13+4, BCY+10);
      c.closePath(); FS2(c,"#FF8D5C",1.8);
      c.beginPath();
      c.moveTo(HCX+d*13-2, BCY+11); c.quadraticCurveTo(HCX+d*13, BCY+17, HCX+d*13+2, BCY+11);
      c.closePath(); FS2(c,"#FFD45E",0);
    });
  },
  shell: function(c){
    ell(c, HCX, BCY-1, 25, 18); FS2(c,"#8FE07A",3);
    c.save(); ell(c, HCX, BCY-1, 25, 18); c.clip();
    c.strokeStyle="#4E8E3E"; c.lineWidth=2;
    [0,1,2].forEach(function(i){ ell(c, HCX, BCY-1, 8+i*7, 5.5+i*5); c.stroke(); });
    c.beginPath(); c.moveTo(HCX-25,BCY-1); c.lineTo(HCX+25,BCY-1);
    c.moveTo(HCX,BCY-19); c.lineTo(HCX,BCY+17); c.stroke();
    c.restore();
    ell(c, HCX, BCY-1, 25, 18); FS2(c,null,3);
  },
  bigsword: function(c){
    c.save(); c.translate(HCX+16, BCY-4); c.rotate(0.24);
    c.beginPath();
    c.moveTo(0,-30); c.lineTo(4,-24); c.lineTo(4,8); c.lineTo(-4,8); c.lineTo(-4,-24);
    c.closePath(); FS2(c,"#DDE3EC",2.4);
    c.fillStyle="#9AA3B4"; c.fillRect(0,-24,3.2,32);
    rrc(c,-9,8,18,4.4,2); FS2(c,"#C97C33",2.2);
    rrc(c,-3,12,6,12,2.4); FS2(c,"#6B5848",2);
    ell(c,0,25,3,3); FS2(c,"#FFD45E",1.8);
    c.restore();
  },
  balloons: function(c){
    [[-17,-26,"#FF8FB4"],[17,-28,"#B9A7FF"],[0,-34,"#7FE0D0"]].forEach(function(p){
      c.strokeStyle=OUTC; c.lineWidth=1.4;
      c.beginPath(); c.moveTo(HCX+p[0], BCY+p[1]+9); c.quadraticCurveTo(HCX+p[0]*0.4, BCY-4, HCX, BCY+2); c.stroke();
      ell(c, HCX+p[0], BCY+p[1], 9, 10.5); FS2(c,p[2],2.2);
      c.fillStyle="rgba(255,255,255,.45)"; ell(c, HCX+p[0]-3, BCY+p[1]-4, 2.4, 3.2, -0.3); c.fill();
    });
  },
  shield: function(c){
    c.save(); c.translate(HCX-17, BCY-2);
    c.beginPath();
    c.moveTo(0,-15); c.lineTo(12,-10); c.quadraticCurveTo(12,10, 0,17);
    c.quadraticCurveTo(-12,10, -12,-10); c.closePath();
    FS2(c,"#A8B2C4",2.8);
    c.beginPath();
    c.moveTo(0,-11); c.lineTo(8,-7.4); c.quadraticCurveTo(8,7, 0,12.6);
    c.quadraticCurveTo(-8,7, -8,-7.4); c.closePath();
    FS2(c,"#C9D4F0",1.8);
    ell(c,0,0,3.4,3.4); FS2(c,"#FFD45E",1.6);
    c.restore();
  },
  feather: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-7);
      wingAt(c, d, "#FFF0F6", "#FFC2DC", 4);
      c.restore();
    });
  },
  tail: function(c){
    c.save(); c.translate(HCX-15, BCY+4);
    c.beginPath();
    c.moveTo(0,0); c.quadraticCurveTo(-18,2, -20,-14);
    c.quadraticCurveTo(-10,-2, 0,-8); c.closePath();
    FS2(c,"#E8C987",2.6);
    c.fillStyle="#FFF8EC";
    c.beginPath(); c.moveTo(-15,-9); c.quadraticCurveTo(-21,-11, -20,-14);
    c.quadraticCurveTo(-16,-6, -15,-9); c.fill();
    c.restore();
  },
  starcape: function(c){
    c.beginPath();
    c.moveTo(HCX-13, BCY-11); c.quadraticCurveTo(HCX-24, BCY+6, HCX-18, BCY+20);
    c.lineTo(HCX+18, BCY+20); c.quadraticCurveTo(HCX+24, BCY+6, HCX+13, BCY-11);
    c.closePath(); FS2(c,"#3C3A52",2.8);
    c.save();
    c.beginPath();
    c.moveTo(HCX-13, BCY-11); c.quadraticCurveTo(HCX-24, BCY+6, HCX-18, BCY+20);
    c.lineTo(HCX+18, BCY+20); c.quadraticCurveTo(HCX+24, BCY+6, HCX+13, BCY-11);
    c.closePath(); c.clip();
    c.fillStyle="#FFD45E";
    [[-12,2,2.4],[6,-4,2],[13,9,2.2],[-5,12,1.8],[0,4,1.4]].forEach(function(p){
      c.beginPath();
      for (var k=0;k<10;k++){
        var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? p[2] : p[2]*0.42;
        c.lineTo(HCX+p[0]+Math.cos(a)*q, BCY+p[1]+Math.sin(a)*q);
      }
      c.closePath(); c.fill();
    });
    c.restore();
  },
  leafwing: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-6); c.scale(d,1);
      c.beginPath();
      c.moveTo(7,2); c.quadraticCurveTo(22,-14, 28,-2);
      c.quadraticCurveTo(24,12, 7,8); c.closePath();
      FS2(c,"#8FE07A",2.4);
      c.strokeStyle="#4E8E3E"; c.lineWidth=1.6;
      c.beginPath(); c.moveTo(8,5); c.quadraticCurveTo(19,0, 27,-2); c.stroke();
      for (var i=0;i<3;i++){
        c.beginPath(); c.moveTo(12+i*5, 3.4-i*0.8); c.lineTo(15+i*5, -4-i*1.4); c.stroke();
      }
      c.restore();
    });
  },
  icewing: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-7); c.scale(d,1);
      c.beginPath();
      c.moveTo(7,2); c.lineTo(19,-11); c.lineTo(20,-3); c.lineTo(29,-6);
      c.lineTo(24,3); c.lineTo(30,8); c.lineTo(18,9); c.lineTo(7,7);
      c.closePath(); FS2(c,"rgba(159,227,245,.9)",2.4);
      c.strokeStyle="rgba(255,255,255,.8)"; c.lineWidth=1.6;
      c.beginPath(); c.moveTo(9,4); c.lineTo(26,0); c.moveTo(12,1); c.lineTo(19,-8); c.stroke();
      c.restore();
    });
  },
  drumpack: function(c){
    rrc(c, HCX-17, BCY-10, 34, 22, 4); FS2(c,"#C9545E",2.8);
    [-1,1].forEach(function(d){
      ell(c, HCX+d*17, BCY+1, 4.4, 11); FS2(c,"#FFF8EC",2.2);
    });
    c.strokeStyle="rgba(255,255,255,.4)"; c.lineWidth=2;
    c.beginPath(); c.moveTo(HCX-14, BCY-5); c.lineTo(HCX+14, BCY-5); c.stroke();
    c.beginPath(); c.moveTo(HCX-14, BCY+7); c.lineTo(HCX+14, BCY+7); c.stroke();
  },
  umbrella: function(c){
    c.save(); c.translate(HCX, BCY-16);
    c.beginPath(); c.arc(0, 0, 25, Math.PI, 0); c.closePath(); FS2(c,"#FF5B5B",2.8);
    c.save(); c.beginPath(); c.arc(0,0,25,Math.PI,0); c.closePath(); c.clip();
    c.fillStyle="#FFF8EC";
    c.beginPath(); c.moveTo(-25,0); c.lineTo(-12,-26); c.lineTo(0,0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(12,-26); c.lineTo(25,0); c.lineTo(13,0); c.closePath(); c.fill();
    c.restore();
    c.beginPath(); c.arc(0,0,25,Math.PI,0); c.closePath(); FS2(c,null,2.8);
    c.strokeStyle="#8A5E3C"; c.lineWidth=2.6;
    c.beginPath(); c.moveTo(0,0); c.lineTo(0,26); c.stroke();
    c.beginPath(); c.arc(-3,26,3,0,Math.PI); c.stroke();
    c.restore();
  },
  rocket: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX+d*14, BCY-4);
      c.beginPath();
      c.moveTo(0,-16); c.quadraticCurveTo(6,-8, 6,4); c.lineTo(-6,4);
      c.quadraticCurveTo(-6,-8, 0,-16); c.closePath(); FS2(c,"#FFF8EC",2.4);
      c.fillStyle="#FF5B5B";
      c.beginPath(); c.moveTo(0,-16); c.quadraticCurveTo(4,-11, 4.4,-7);
      c.lineTo(-4.4,-7); c.quadraticCurveTo(-4,-11, 0,-16); c.closePath(); c.fill();
      ell(c, 0, -2, 2.6, 2.6); FS2(c,"#9FE3F5",1.4);
      c.beginPath();
      c.moveTo(-5,4); c.quadraticCurveTo(0,17, 5,4); c.closePath(); FS2(c,"#FF8D5C",1.6);
      c.beginPath();
      c.moveTo(-2.4,5); c.quadraticCurveTo(0,13, 2.4,5); c.closePath(); FS2(c,"#FFD45E",0);
      c.restore();
    });
  },
  scarfcape: function(c){
    c.beginPath();
    c.moveTo(HCX-13, BCY-11); c.quadraticCurveTo(HCX-23, BCY+5, HCX-17, BCY+19);
    c.lineTo(HCX+17, BCY+19); c.quadraticCurveTo(HCX+23, BCY+5, HCX+13, BCY-11);
    c.closePath(); FS2(c,"#FF8D5C",2.8);
    c.save();
    c.beginPath();
    c.moveTo(HCX-13, BCY-11); c.quadraticCurveTo(HCX-23, BCY+5, HCX-17, BCY+19);
    c.lineTo(HCX+17, BCY+19); c.quadraticCurveTo(HCX+23, BCY+5, HCX+13, BCY-11);
    c.closePath(); c.clip();
    c.fillStyle="rgba(255,212,94,.55)";
    for (var i=0;i<3;i++) c.fillRect(HCX-24, BCY-6+i*9, 48, 4.4);
    c.restore();
  },
  /* ── v13 신규 5종 ── */
  guitar: function(c){
    c.save(); c.translate(HCX+13, BCY-2); c.rotate(0.35);
    ell(c, 0, 8, 10, 11); FS2(c,"#C9834A",2.4);
    ell(c, 0, -3, 7.6, 8); FS2(c,"#C9834A",2.4);
    ell(c, 0, 6, 3.4, 3.4); FS2(c,"#3A2E28",1.6);
    rrc(c, -2.6, -27, 5.2, 18, 1.6); FS2(c,"#8A5E3C",2);
    rrc(c, -4, -31, 8, 5, 1.6); FS2(c,"#6B4A2E",1.8);
    c.strokeStyle="rgba(255,255,255,.45)"; c.lineWidth=1;
    for (var i=-1;i<=1;i++){ c.beginPath(); c.moveTo(i*1.6,-26); c.lineTo(i*1.6,14); c.stroke(); }
    c.restore();
  },
  crystalwing: function(c){
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-8); c.scale(d,1);
      [[8,0,20,-12,26,-1],[9,4,22,2,28,9]].forEach(function(p,i){
        c.beginPath();
        c.moveTo(p[0],p[1]); c.lineTo(p[2],p[3]); c.lineTo(p[4],p[5]); c.closePath();
        FS2(c, i ? "rgba(185,167,255,.85)" : "rgba(159,227,245,.88)", 2.2);
      });
      c.restore();
    });
  },
  flag: function(c){
    c.save(); c.translate(HCX+15, BCY-4);
    c.strokeStyle="#8A5E3C"; c.lineWidth=2.8;
    c.beginPath(); c.moveTo(0,14); c.lineTo(0,-28); c.stroke();
    c.beginPath();
    c.moveTo(1,-27); c.lineTo(20,-22); c.quadraticCurveTo(13,-17, 20,-12); c.lineTo(1,-14);
    c.closePath(); FS2(c,"#FF5B5B",2.2);
    c.fillStyle="#FFD45E";
    c.beginPath();
    for (var k=0;k<10;k++){
      var a = -Math.PI/2 + k*Math.PI/5, q = (k%2===0)? 3.4 : 1.5;
      c.lineTo(9+Math.cos(a)*q, -20+Math.sin(a)*q);
    }
    c.closePath(); c.fill();
    ell(c, 0, -29, 2.2, 2.2); FS2(c,"#FFD45E",1.4);
    c.restore();
  },
  lantern: function(c){
    c.save(); c.translate(HCX+16, BCY-6);
    c.strokeStyle="#6B5848"; c.lineWidth=2;
    c.beginPath(); c.moveTo(0,-16); c.quadraticCurveTo(-7,-22, -12,-16); c.stroke();
    rrc(c, -7, -16, 14, 4, 1.6); FS2(c,"#6B5848",1.8);
    c.beginPath();
    c.moveTo(-7,-12); c.quadraticCurveTo(-10,0, -6,10); c.lineTo(6,10);
    c.quadraticCurveTo(10,0, 7,-12); c.closePath();
    FS2(c,"rgba(255,212,94,.9)",2.4);
    c.fillStyle="rgba(255,255,255,.45)";
    ell(c, -1.5, -2, 2.6, 5); c.fill();
    rrc(c, -7, 10, 14, 4, 1.6); FS2(c,"#6B5848",1.8);
    c.restore();
  },
  bubblepack: function(c){
    [[-15,-4,10],[14,-6,9],[0,-12,8],[-8,6,7],[9,7,6.4]].forEach(function(p){
      ell(c, HCX+p[0], BCY+p[1], p[2], p[2]);
      FS2(c,"rgba(159,227,245,.55)",2,"rgba(255,255,255,.85)");
      c.fillStyle="rgba(255,255,255,.6)";
      ell(c, HCX+p[0]-p[2]*0.35, BCY+p[1]-p[2]*0.35, p[2]*0.22, p[2]*0.18, -0.4); c.fill();
    });
  },

  /* ── v17 신규 10종 ──
     등 슬롯은 몸통보다 **먼저** 찍힌다. 몸통 폭(-11~+11) 안에만 그리면 통째로 가려진다.
     그래서 전부 x ±13 바깥으로 삐져나오게 그린다. */
  beetlewing: function(c, t){
    var f = Math.sin((t||0)*3)*0.1;
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-6); c.rotate(d*(0.42+f));
      c.beginPath();
      c.moveTo(0,0);
      c.quadraticCurveTo(d*26,-8, d*29, 6);
      c.quadraticCurveTo(d*26, 18, 0, 11);
      c.closePath(); FS2(c,"#6CB048",2.6);
      c.fillStyle="rgba(255,255,255,.3)";
      ell(c, d*14, 2, 8, 4, d*0.3); c.fill();
      c.fillStyle="rgba(74,58,46,.4)";
      ell(c, d*20, 8, 3, 2.4); c.fill();
      ell(c, d*11, 8, 2.4, 2); c.fill();
      c.restore();
    });
  },
  fishtail: function(c, t){
    var sw = Math.sin((t||0)*4)*0.22;
    c.save(); c.translate(HCX-11, BCY+6); c.rotate(sw);
    c.beginPath();
    c.moveTo(4,0);
    c.quadraticCurveTo(-14,-6,-22,-14);
    c.quadraticCurveTo(-16, 0,-22, 14);
    c.quadraticCurveTo(-14, 6, 4, 0);
    c.closePath(); FS2(c,"#5FA8F5",2.6);
    c.fillStyle="rgba(255,255,255,.35)";
    c.beginPath(); c.moveTo(0,0); c.lineTo(-17,-10); c.lineTo(-14,0); c.closePath(); c.fill();
    c.restore();
  },
  basket: function(c){
    rrc(c, HCX-17, BCY-6, 34, 21, 5); FS2(c,"#D6A05C",2.8);
    c.strokeStyle="rgba(110,74,44,.55)"; c.lineWidth=1.8;
    for (var i=0;i<4;i++){
      c.beginPath(); c.moveTo(HCX-15, BCY-2+i*5); c.lineTo(HCX+15, BCY-2+i*5); c.stroke();
    }
    for (i=0;i<5;i++){
      c.beginPath(); c.moveTo(HCX-13+i*6.5, BCY-6); c.lineTo(HCX-13+i*6.5, BCY+15); c.stroke();
    }
    c.strokeStyle="#8A5E3C"; c.lineWidth=3;
    c.beginPath(); c.arc(HCX, BCY-6, 12, Math.PI, 0); c.stroke();
    ell(c, HCX-6, BCY-10, 4.4, 4); FS2(c,"#FF5B5B",2);
    ell(c, HCX+5, BCY-9, 4, 3.6); FS2(c,"#FF9F3C",2);
  },
  kite: function(c, t){
    /* 몸통 한가운데에 두었더니 머리와 몸에 가려 꼬리만 삐져나왔다.
       머리(±17, y -20~6)와 몸통(±11.6) **둘 다** 피해서 왼쪽 위로 띄운다. */
    var sw = Math.sin((t||0)*2.2)*0.14;
    c.save(); c.translate(HCX-25, BCY-32); c.rotate(sw - 0.22);
    c.beginPath();
    c.moveTo(0,-20); c.lineTo(17,0); c.lineTo(0,22); c.lineTo(-17,0);
    c.closePath(); FS2(c,"#FF8FB4",2.6);
    c.beginPath(); c.moveTo(0,-20); c.lineTo(0,22); c.moveTo(-17,0); c.lineTo(17,0);
    FS2(c,null,1.8,"rgba(74,58,46,.45)");
    c.beginPath(); c.moveTo(0,-20); c.lineTo(17,0); c.lineTo(0,0);
    c.closePath(); FS2(c,"#FFD45E",0);
    c.strokeStyle="#8A5E3C"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(0,22);
    c.quadraticCurveTo(-6,32,-1,42); c.stroke();
    [26,33,40].forEach(function(yy,i){
      rrc(c, -7+i*2.4, yy, 7.4, 3.6, 1.8); FS2(c,"#B9A7FF",1.4);
    });
    /* 손까지 이어지는 줄 */
    c.strokeStyle="rgba(74,58,46,.55)"; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(14,6); c.quadraticCurveTo(24,22,28,40); c.stroke();
    c.restore();
  },
  scroll: function(c){
    c.save(); c.translate(HCX, BCY-3); c.rotate(-0.42);
    rrc(c, -26, -6, 52, 13, 3.4); FS2(c,"#FFF6DD",2.8);
    [-27, 19].forEach(function(x){
      rrc(c, x, -10, 7, 21, 3.4); FS2(c,"#C9533F",2.6);
    });
    c.strokeStyle="rgba(74,58,46,.4)"; c.lineWidth=1.5;
    c.beginPath(); c.moveTo(-17,-1.4); c.lineTo(15,-1.4);
    c.moveTo(-17,3); c.lineTo(9,3); c.stroke();
    c.restore();
  },
  broom: function(c){
    c.save(); c.translate(HCX+2, BCY); c.rotate(-0.5);
    rrc(c, -2.4, -24, 5, 34, 2.4); FS2(c,"#A8822C",2.4);
    c.beginPath();
    c.moveTo(-9, 9); c.lineTo(9, 9); c.lineTo(13, 27); c.lineTo(-13, 27);
    c.closePath(); FS2(c,"#E8C987",2.6);
    c.strokeStyle="rgba(138,94,60,.55)"; c.lineWidth=1.6;
    for (var i=0;i<5;i++){
      c.beginPath(); c.moveTo(-7+i*3.5, 10); c.lineTo(-10+i*5, 26); c.stroke();
    }
    rrc(c, -10, 6, 20, 5, 2.4); FS2(c,"#C9533F",2.2);
    c.restore();
  },
  ladder: function(c){
    /* 처음엔 x -9~+9 로 그렸다가 몸통(-11~+11) 안에 완전히 묻혀 아무것도 안 보였다.
       등 슬롯은 몸통보다 먼저 찍히니, 반드시 ±13 바깥까지 나가야 한다. */
    c.save(); c.translate(HCX+1, BCY-4); c.rotate(0.34);
    [-19, 9].forEach(function(x){ rrc(c, x, -26, 5, 52, 2.4); FS2(c,"#C9A06B",2.6); });
    for (var i=0;i<5;i++){
      rrc(c, -18, -20+i*11, 31, 4, 1.8); FS2(c,"#B08A5E",2.2);
    }
    c.restore();
  },
  board: function(c){
    c.save(); c.translate(HCX, BCY-2); c.rotate(-0.36);
    c.beginPath();
    c.moveTo(0,-26);
    c.quadraticCurveTo(10,-18, 10, 4);
    c.quadraticCurveTo(10, 22, 0, 28);
    c.quadraticCurveTo(-10, 22, -10, 4);
    c.quadraticCurveTo(-10,-18, 0,-26);
    c.closePath(); FS2(c,"#5AA3EE",2.8);
    c.fillStyle="#FFD45E";
    c.beginPath(); c.moveTo(-7,-6); c.lineTo(7,-10); c.lineTo(7,-3); c.lineTo(-7,1); c.closePath(); c.fill();
    c.fillStyle="#FF8FB4";
    c.beginPath(); c.moveTo(-7,6); c.lineTo(7,2); c.lineTo(7,9); c.lineTo(-7,13); c.closePath(); c.fill();
    c.restore();
  },
  windmill: function(c, t){
    /* 날개가 ±19 라 몸통 밖으로 8밖에 안 나와 거의 안 보였다. ±27 로 키운다. */
    rrc(c, HCX-2.2, BCY-10, 5, 28, 2.4); FS2(c,"#A8822C",2.4);
    c.save(); c.translate(HCX, BCY-13); c.rotate((t||0)*2.4);
    ["#FF5B5B","#FFD45E","#8FE07A","#5FA8F5"].forEach(function(col, i){
      c.save(); c.rotate(i*Math.PI/2);
      c.beginPath();
      c.moveTo(0,0); c.lineTo(22,-7); c.quadraticCurveTo(27,3,18,10);
      c.closePath(); FS2(c,col,2.2);
      c.restore();
    });
    ell(c,0,0,4,4); FS2(c,"#FFF8EC",2.2);
    c.restore();
  },
  sunwing: function(c, t){
    var f = Math.sin((t||0)*2.6)*0.12;
    [-1,1].forEach(function(d){
      c.save(); c.translate(HCX, BCY-7); c.rotate(d*(0.36+f)); c.scale(d,1);
      for (var i=0;i<4;i++){
        c.save(); c.rotate(-0.34 + i*0.26);
        c.beginPath();
        c.moveTo(7, 0);
        c.quadraticCurveTo(22,-5, 30, 1);
        c.quadraticCurveTo(22, 6, 7, 4);
        c.closePath();
        FS2(c, i%2 ? "#FFD45E" : "#FF9F3C", 2);
        c.restore();
      }
      ell(c, 7, 2, 6, 6); FS2(c,"#FFF6CF",2.2);
      c.restore();
    });
  }
};

var SLOTS = [
  { key:"hat",  name:"모자" }, { key:"eye",  name:"얼굴" }, { key:"neck", name:"목" },
  { key:"back", name:"등" },   { key:"fx",   name:"효과" }, { key:"bg",   name:"배경" }
];

/* 효과는 스프라이트를 버리고 전부 움직이는 입자로 바꿨다.
   24×24 안에 점 몇 개 찍어 놓으니 "잘 안 보인다"는 말이 나올 수밖에 없었다 —
   같은 크기라도 움직이면 눈에 띈다. */
var FX = {
  sparkle: { img:"spark", n:5, col:"#FFD45E", shape:"star",  mode:"orbit", r:27, sp:0.55, size:4.4 },
  heart:   { img:"heart", n:4, col:"#FF8FB4", shape:"heart", mode:"rise",  sp:0.70, size:5.0 },
  note:    { img:"note", n:4, col:"#B9A7FF", shape:"note",  mode:"rise",  sp:0.60, size:5.2 },
  petal:   { img:"petal", n:6, col:"#FFB3D0", shape:"petal", mode:"fall",  sp:0.42, size:4.2 },
  bubble:  { img:"bubble", n:6, col:"#7FE0D0", shape:"ring",  mode:"rise",  sp:0.50, size:5.0 },
  /* 순백으로 두면 밝은 배경에서 그냥 사라진다 — 살짝 푸른 기를 넣는다 */
  snow:    { img:"snow", n:8, col:"#B9DCFF", shape:"dot",   mode:"fall",  sp:0.38, size:3.2 },
  flame:   { img:"flame", n:5, col:"#FF8D5C", shape:"flame", mode:"foot",  sp:1.15, size:6.0 },
  leaf:    { img:"leaf", n:5, col:"#8FE07A", shape:"petal", mode:"fall",  sp:0.46, size:4.6 },
  stardust:{ img:"spark", tint:1, n:7, col:"#C4D4FF", shape:"star",  mode:"orbit", r:31, sp:0.34, size:3.2 },
  bolt:    { img:"bolt", n:3, col:"#FFE45E", shape:"bolt",  mode:"orbit", r:25, sp:0.90, size:6.2 },
  circle: { img:"circle", n:1, col:"#B9A7FF", shape:"ring", mode:"ground", sp:0.80, size:23 },
  drop:    { img:"drop", n:5, col:"#5FA8F5", shape:"drop",  mode:"fall",  sp:0.62, size:4.0 },
  bfly:    { img:"bfly", n:3, col:"#FF9FC4", shape:"bfly",  mode:"orbit", r:29, sp:0.40, size:5.4 },
  aura:    { n:3, col:"#FFD45E", shape:"ring",  mode:"halo",  sp:0.55, size:16  },
  /* ── v12 신규 5종 ── */
  coin:    { img:"coin", n:5, col:"#FFD45E", shape:"ring",  mode:"orbit", r:28, sp:0.62, size:4.6 },
  ice:     { img:"ice", n:6, col:"#9FE3F5", shape:"star",  mode:"fall",  sp:0.44, size:4.0 },
  ember:   { img:"ember", n:7, col:"#FF8D5C", shape:"drop",  mode:"rise",  sp:0.95, size:4.2 },
  music2:  { img:"note", tint:1, n:5, col:"#7FE0D0", shape:"note",  mode:"orbit", r:30, sp:0.46, size:5.0 },
  shadow: { img:"puff", tint:1, n:6, col:"#6E5BD8", shape:"bfly", mode:"foot", sp:0.55, size:6 },
  /* ── v17 신규 10종 ── 색은 한 가지뿐이니 **모양 × 궤적**으로 구분한다 */
  blossom: { img:"blossom", n:6, col:"#FF8FB4", shape:"petal", mode:"orbit", r:30, sp:0.38, size:4.8 },
  pollen: { img:"blossom", tint:1, n:7, col:"#FFD02E", shape:"dot", mode:"rise", sp:0.40, size:3.4 },
  wave:    { img:"wave", n:5, col:"#5FA8F5", shape:"ring",  mode:"fall",  sp:0.48, size:5.4 },
  plume:   { img:"plume", n:5, col:"#FFF8EC", shape:"petal", mode:"rise",  sp:0.40, size:5.0 },
  spark2: { img:"spark", tint:1, n:8, cols:["#FF6A1E","#FFB21E"], shape:"star", mode:"burst", sp:0.55, size:4.4 },
  puff:    { img:"puff", n:5, col:"#E8E2F5", shape:"ring",  mode:"foot",  sp:0.95, size:6.4 },
  candyfx: { img:"candy", n:6, col:"#FF9FC4", shape:"dot",   mode:"orbit", r:26, sp:0.66, size:4.4 },
  moonfx:  { n:1, col:"#FFF3B8", shape:"moon",  mode:"halo",  sp:0.46, size:37  },
  comet: { img:"spark", tint:1, tail:1, n:4, col:"#7FCBFF", shape:"drop", mode:"orbit", r:33, sp:0.50, size:5 },
  glow: { img:"circle", tint:1, n:1, col:"#6FD86A", shape:"ring", mode:"ground", sp:0.62, size:23 },
  /* ── 보석 전용 ── 여러 색을 섞는다 */
  firefly: { img:"firefly", n:8, cols:["#C8F06A","#FFE45E"], shape:"dot", mode:"rise", sp:0.30, size:4.6 },
  confetti:{ img:"confetti", tint:1, n:9, cols:["#FF8FB4","#FFD45E","#7FE0D0","#B9A7FF"], shape:"petal", mode:"fall", sp:0.44, size:4.4 },
  lovely:  { img:"heart", tint:1, n:7, cols:["#FF8FB4","#FFB3D0","#FF6B8A"], shape:"heart", mode:"orbit", r:30, sp:0.42, size:5.0 },
  melody:  { img:"note", tint:1, n:6, cols:["#7FE0D0","#B9A7FF","#FF9FC4"], shape:"note", mode:"rise", sp:0.50, size:5.6 },
  rainstar:{ img:"spark", tint:1, n:7, cols:["#FF8D7A","#FFB45E","#FFE45E","#8FE07A","#7FC8FF","#8F9BFF","#C79BFF"], shape:"star", mode:"orbit", r:32, sp:0.36, size:5.2 },
  milky:   { img:"spark", tint:1, n:12, cols:["#8F9BFF","#C79BFF","#9FE3F5","#FFB3D0"], shape:"dot", mode:"orbit", r:34, sp:0.24, size:4.2 },
  fairies: { img:"bfly", tint:1, n:5, cols:["#FF9FC4","#7FC8FF","#FFD45E","#8FE07A","#C79BFF"], shape:"bfly", mode:"orbit", r:33, sp:0.32, size:5.8 },
  sunset:  { n:4, cols:["#FFD45E","#FFB45E","#FF8FB4","#C79BFF"], shape:"ring", mode:"halo", sp:0.40, size:15 }
};

var COSTUMES = {
  hat:  [ {id:"none",n:"없음",p:0}, {id:"bow",n:"머리 리본",p:180}, {id:"party",n:"고깔",p:200},
          {id:"cap",n:"야구모자",p:250}, {id:"flower",n:"꽃",p:300}, {id:"band",n:"머리띠",p:300},
          {id:"sprout",n:"새싹",p:340}, {id:"leafhat",n:"나뭇잎",p:360},
          {id:"beanie",n:"비니",p:380}, {id:"straw",n:"밀짚모자",p:420},
          {id:"horn",n:"악마 뿔",p:460}, {id:"antenna",n:"더듬이",p:480},
          {id:"chef",n:"요리사 모자",p:520}, {id:"bucket",n:"양동이",p:560},
          {id:"cowboy",n:"카우보이 모자",p:600}, {id:"witch",n:"마녀 모자",p:650},
          {id:"bandage",n:"붕대",p:400}, {id:"flowerc",n:"꽃관",p:540},
          {id:"pirate",n:"해적 두건",p:620}, {id:"tophat",n:"실크 모자",p:680},
          {id:"phones",n:"헤드폰",p:720},
          {id:"starclip",n:"별 핀",p:430}, {id:"sunflower",n:"해바라기",p:500},
          {id:"mushroom",n:"버섯 모자",p:580}, {id:"antlers",n:"사슴 뿔",p:640},
          {id:"pilot",n:"조종사 모자",p:760}, {id:"crownice",n:"얼음 왕관",p:860},
          {id:"crown",n:"보석 왕관",p:900}, {id:"halo",n:"천사 고리",p:1200},
          /* v17 신규 10 */
          {id:"bone",n:"뼈다귀 핀",p:360}, {id:"cloud",n:"구름",p:420},
          {id:"cactus",n:"선인장",p:470}, {id:"cone",n:"아이스크림",p:510},
          {id:"candle",n:"촛불",p:560}, {id:"helmet",n:"안전모",p:600},
          {id:"propeller",n:"프로펠러 모자",p:680}, {id:"pumpkin",n:"호박",p:720},
          {id:"laurel",n:"월계관",p:840}, {id:"bubblehat",n:"어항 헬멧",p:1000} ],
  eye:  [ {id:"none",n:"없음",p:0}, {id:"glasses",n:"동그란 안경",p:220},
          {id:"sleepy",n:"졸린 눈",p:240}, {id:"patch",n:"해적 안대",p:280},
          {id:"wink",n:"윙크",p:300}, {id:"angry",n:"화난 눈",p:320},
          {id:"swirl",n:"뱅글뱅글 눈",p:360}, {id:"tears",n:"글썽글썽",p:380},
          {id:"mask",n:"복면",p:420}, {id:"heart",n:"하트 안경",p:460},
          {id:"monocle",n:"외알 안경",p:480}, {id:"red3d",n:"3D 안경",p:500},
          {id:"blush",n:"발그레",p:260}, {id:"nerd",n:"공부벌레 안경",p:380},
          {id:"scar",n:"흉터",p:440}, {id:"shades",n:"선글라스",p:520},
          {id:"oneeye",n:"외눈 안대",p:560}, {id:"visor",n:"바이저",p:620},
          {id:"goggles",n:"고글",p:660},
          {id:"dewy",n:"글썽 큰눈",p:400}, {id:"gold",n:"금테 안경",p:540},
          {id:"sleepmask",n:"수면 안대",p:470}, {id:"starpatch",n:"별 안대",p:600},
          {id:"fire",n:"불타는 눈",p:760},
          {id:"cyber",n:"사이버 아이",p:700}, {id:"star",n:"반짝 눈",p:820},
          /* v17 신규 10 */
          {id:"freckle",n:"주근깨",p:230}, {id:"bandaid",n:"코 반창고",p:270},
          {id:"clownnose",n:"광대 코",p:310}, {id:"smileeyes",n:"웃는 눈",p:350},
          {id:"catwhisker",n:"고양이 분장",p:410}, {id:"moustache",n:"콧수염",p:450},
          {id:"sleepbubble",n:"쿨쿨 방울",p:520}, {id:"pixelshade",n:"픽셀 선글라스",p:580},
          {id:"snorkel",n:"물안경",p:640}, {id:"rainbowg",n:"무지개 안경",p:720} ],
  neck: [ {id:"none",n:"없음",p:0}, {id:"ribbon",n:"리본",p:240},
          {id:"bandana",n:"반다나",p:260}, {id:"bowtie",n:"나비넥타이",p:300},
          {id:"tie",n:"넥타이",p:320}, {id:"scarf",n:"목도리",p:340},
          {id:"frill",n:"프릴 깃",p:360}, {id:"bell",n:"방울",p:420},
          {id:"lei",n:"꽃목걸이",p:440}, {id:"neckband",n:"넥밴드",p:480},
          {id:"tielong",n:"긴 넥타이",p:360}, {id:"scarf2",n:"긴 목도리",p:420},
          {id:"whistle",n:"호루라기",p:460}, {id:"ruff",n:"러프 칼라",p:500},
          {id:"camera",n:"카메라",p:520}, {id:"medal",n:"메달",p:560},
          {id:"bowbig",n:"큰 리본",p:600},
          {id:"shawl",n:"숄",p:620}, {id:"chain",n:"금목걸이",p:700},
          {id:"choker",n:"초커",p:380}, {id:"beads",n:"구슬 목걸이",p:450},
          {id:"fur",n:"퍼 머플러",p:580}, {id:"lanyard",n:"사원증",p:490},
          {id:"crystal",n:"크리스탈 펜던트",p:800},
          {id:"starn",n:"별 목걸이",p:740}, {id:"pearl",n:"진주 목걸이",p:760},
          /* v17 신규 10 */
          {id:"towel",n:"수건",p:280}, {id:"ropeknot",n:"매듭 밧줄",p:330},
          {id:"candyneck",n:"사탕 목걸이",p:390}, {id:"starbadge",n:"별 배지",p:440},
          {id:"keyring",n:"열쇠 목걸이",p:490}, {id:"harmonica",n:"하모니카",p:550},
          {id:"binocular",n:"쌍안경",p:620}, {id:"feathercollar",n:"깃털 칼라",p:690},
          {id:"neckphones",n:"목에 건 헤드폰",p:780}, {id:"garland",n:"전구 목걸이",p:880} ],
  back: [ {id:"none",n:"없음",p:0}, {id:"pack",n:"가방",p:400},
          {id:"tail",n:"복슬 꼬리",p:440}, {id:"shell",n:"등껍질",p:480},
          {id:"cape",n:"망토",p:620}, {id:"balloons",n:"풍선 다발",p:660},
          {id:"shield",n:"방패",p:700}, {id:"bigsword",n:"등에 멘 검",p:760},
          {id:"drumpack",n:"북 가방",p:520}, {id:"umbrella",n:"우산",p:580},
          {id:"scarfcape",n:"노을 망토",p:720},
          {id:"leafwing",n:"잎 날개",p:820}, {id:"bat",n:"박쥐 날개",p:880},
          {id:"icewing",n:"얼음 날개",p:940},
          {id:"fairy",n:"나비 날개",p:980}, {id:"feather",n:"깃털 날개",p:1050},
          {id:"rocket",n:"로켓 부스터",p:1120},
          {id:"bubblepack",n:"비눗방울",p:560}, {id:"flag",n:"깃발",p:620},
          {id:"lantern",n:"등불",p:680}, {id:"guitar",n:"기타",p:860},
          {id:"crystalwing",n:"수정 날개",p:1080},
          {id:"jet",n:"제트팩",p:1150}, {id:"starcape",n:"별 망토",p:1250},
          {id:"wings",n:"천사 날개",p:1300},
          /* v17 신규 10 */
          {id:"scroll",n:"두루마리",p:430}, {id:"basket",n:"등바구니",p:490},
          {id:"ladder",n:"사다리",p:540}, {id:"broom",n:"빗자루",p:600},
          {id:"kite",n:"연",p:670}, {id:"board",n:"보드",p:740},
          {id:"windmill",n:"바람개비",p:810}, {id:"fishtail",n:"물고기 꼬리",p:890},
          {id:"beetlewing",n:"풍뎅이 날개",p:1010}, {id:"sunwing",n:"태양 날개",p:1340} ],
  fx:   [ {id:"none",n:"없음",p:0}, {id:"sparkle",n:"반짝임",p:420},
          {id:"petal",n:"꽃잎",p:440}, {id:"snow",n:"눈송이",p:460},
          {id:"heart",n:"하트",p:480}, {id:"leaf",n:"나뭇잎",p:500},
          {id:"bubble",n:"비눗방울",p:540}, {id:"note",n:"음표",p:560},
          {id:"drop",n:"물방울",p:580}, {id:"stardust",n:"별가루",p:640},
          {id:"ice",n:"서리",p:600}, {id:"coin",n:"동전",p:660},
          {id:"flame",n:"불꽃",p:700}, {id:"music2",n:"선율",p:720},
          {id:"bfly",n:"나비",p:760}, {id:"ember",n:"불티",p:820},
          {id:"circle",n:"마법진",p:860}, {id:"bolt",n:"번개",p:980},
          {id:"shadow",n:"그림자",p:1050}, {id:"aura",n:"오라",p:1200},
          /* v17 신규 10 */
          {id:"pollen",n:"꽃가루",p:430}, {id:"puff",n:"먼지 구름",p:470},
          {id:"blossom",n:"꽃송이",p:520}, {id:"wave",n:"물결",p:570},
          {id:"plume",n:"깃털",p:620}, {id:"candyfx",n:"사탕비",p:680},
          {id:"spark2",n:"불똥",p:750}, {id:"glow",n:"초록 파동",p:830},
          {id:"comet",n:"혜성",p:940}, {id:"moonfx",n:"달무리",p:1120},
          /* gem:true — 코인이 아니라 보석으로만 산다 */
          {id:"firefly",n:"반딧불",p:30,gem:true}, {id:"confetti",n:"색종이",p:30,gem:true},
          {id:"lovely",n:"하트 고리",p:40,gem:true}, {id:"melody",n:"무지개 음표",p:40,gem:true},
          {id:"rainstar",n:"무지개 별",p:50,gem:true}, {id:"milky",n:"은하수",p:60,gem:true},
          {id:"fairies",n:"요정 나비",p:70,gem:true}, {id:"sunset",n:"노을 오라",p:80,gem:true} ],
  /* 배경 — 캐릭터 뒤에 깔리는 한 장. 로비·도감·치장 화면에서만 보인다. */
  bg:   [ {id:"none",n:"기본",p:0}, {id:"sky",n:"맑은 하늘",p:380},
          {id:"meadow",n:"초원",p:420}, {id:"check",n:"체크무늬",p:460},
          {id:"sakura",n:"벚꽃",p:520}, {id:"sea",n:"바다",p:560},
          {id:"dusk",n:"노을",p:600}, {id:"snow",n:"설원",p:660},
          {id:"rainbow",n:"무지개",p:740}, {id:"night",n:"별밤",p:860},
          {id:"stage",n:"무대",p:980}, {id:"space",n:"우주",p:1200},
          /* v17 신규 10 */
          {id:"cloudcity",n:"구름 위",p:400}, {id:"garden",n:"꽃밭",p:450},
          {id:"forest",n:"숲",p:500}, {id:"bamboo",n:"대나무 숲",p:560},
          {id:"beach",n:"해변",p:620}, {id:"candyland",n:"사탕 나라",p:690},
          {id:"library",n:"책장",p:760}, {id:"carnival",n:"서커스 천막",p:840},
          {id:"lantern",n:"등불 축제",p:1000}, {id:"aurora",n:"오로라",p:1300} ]
};

/* ══ 렌더 ══ */
var U = 1.95;

/* ══ 효과(fx) — 움직이는 입자 ══
   예전엔 24×24 스프라이트에 점을 찍어 알파만 깜빡였다. 그래서 "효과는 잘 안 보여"가 나왔다.
   같은 크기라도 궤적이 있으면 눈이 먼저 잡아낸다. 전부 시간 함수로만 그린다. */
function fxShape(ctx, kind, x, y, s, col){
  ctx.fillStyle = col; ctx.strokeStyle = col;
  if (kind === "dot"){
    ctx.beginPath(); ctx.arc(x,y,s*0.5,0,6.2832); ctx.fill();
  } else if (kind === "star"){
    ctx.beginPath();
    for (var k=0;k<8;k++){
      var a = -Math.PI/2 + k*Math.PI/4, q = (k%2===0)? s : s*0.34;
      ctx.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q);
    }
    ctx.closePath(); ctx.fill();
  } else if (kind === "heart"){
    ctx.beginPath();
    ctx.moveTo(x, y+s*0.75);
    ctx.bezierCurveTo(x-s*1.35, y-s*0.2, x-s*0.5, y-s*1.1, x, y-s*0.3);
    ctx.bezierCurveTo(x+s*0.5, y-s*1.1, x+s*1.35, y-s*0.2, x, y+s*0.75);
    ctx.fill();
  } else if (kind === "note"){
    ctx.beginPath(); ctx.ellipse(x-s*0.3, y+s*0.5, s*0.52, s*0.4, -0.4, 0, 6.2832); ctx.fill();
    ctx.fillRect(x+s*0.1, y-s*1.0, s*0.26, s*1.6);
    ctx.fillRect(x+s*0.1, y-s*1.0, s*0.8, s*0.26);
  } else if (kind === "petal"){
    ctx.beginPath(); ctx.ellipse(x, y, s*0.95, s*0.5, (x+y)*0.1, 0, 6.2832); ctx.fill();
  } else if (kind === "ring"){
    ctx.lineWidth = Math.max(1.2, s*0.22);
    ctx.beginPath(); ctx.arc(x,y,s,0,6.2832); ctx.stroke();
  } else if (kind === "flame"){
    ctx.beginPath();
    ctx.moveTo(x, y-s);
    ctx.quadraticCurveTo(x+s*0.62, y-s*0.2, x, y+s*0.5);
    ctx.quadraticCurveTo(x-s*0.62, y-s*0.2, x, y-s);
    ctx.fill();
  } else if (kind === "bolt"){
    ctx.beginPath();
    ctx.moveTo(x, y-s); ctx.lineTo(x-s*0.34, y); ctx.lineTo(x+s*0.1, y);
    ctx.lineTo(x-s*0.1, y+s); ctx.lineTo(x+s*0.42, y-s*0.15); ctx.lineTo(x, y-s*0.15);
    ctx.closePath(); ctx.fill();
  } else if (kind === "drop"){
    ctx.beginPath();
    ctx.moveTo(x, y-s);
    ctx.quadraticCurveTo(x+s*0.7, y+s*0.3, x, y+s*0.7);
    ctx.quadraticCurveTo(x-s*0.7, y+s*0.3, x, y-s);
    ctx.fill();
  } else if (kind === "moon"){                /* 등 뒤로 은은한 달빛 고리와 초승달 */
    var mg = ctx.createRadialGradient(x, y, s*0.5, x, y, s);
    mg.addColorStop(0, "rgba(214,238,255,.75)"); mg.addColorStop(.78, "rgba(190,222,255,.5)"); mg.addColorStop(1, "rgba(190,222,255,0)");
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, s*0.8, 0, 6.2832); ctx.stroke();
    var mi = csImg("fx_moon"); if (mi) ctx.drawImage(mi, x + s*0.46, y - s*0.84, s*0.4, s*0.4*mi.naturalHeight/mi.naturalWidth);
  } else if (kind === "bfly"){
    ctx.beginPath(); ctx.ellipse(x-s*0.45, y, s*0.5, s*0.72, -0.4, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x+s*0.45, y, s*0.5, s*0.72,  0.4, 0, 6.2832); ctx.fill();
  }
}
/* 효과 조각 그림. 색이 다른 효과는 같은 그림에 색만 입혀 한 번 만들어 두고 쓴다 */
var FXI = {};
function fxImg(f, i){
  var im = csImg("fx_"+f.img); if (!im || !f.tint) return im;
  var col = f.cols ? f.cols[i % f.cols.length] : f.col, k = f.img + col;
  if (FXI[k]) return FXI[k];
  var cv = document.createElement("canvas"), x = cv.getContext("2d");
  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  x.drawImage(im, 0, 0); x.globalCompositeOperation = "color"; x.fillStyle = col; x.fillRect(0, 0, cv.width, cv.height);
  x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0);
  return (FXI[k] = cv);
}
function fxBack(f){ return f.mode === "halo" || f.mode === "ground"; }   /* 캐릭터 뒤에 그리는 효과 */
function paintFx(ctx, id, t){
  var f = FX[id]; if (!f) return;
  var i, x, y, a, ph, ang;
  ctx.save();
  for (i=0;i<f.n;i++){
    ph = ((t*f.sp + (f.mode === "foot" ? i*0.618 : i/f.n)) % 1 + 1) % 1;
    a = 1;
    if (f.mode === "orbit"){
      ang = ph*6.2832;
      x = Math.cos(ang)*f.r; y = -12 + Math.sin(ang)*f.r*0.5;
      a = 0.45 + 0.55*Math.max(0, Math.sin(ang));
    } else if (f.mode === "rise"){
      x = (i%2 ? 1 : -1) * (13 + (i*9)%14) + Math.sin(t*2.2 + i)*4;
      y = 14 - ph*46; a = Math.min(1, (1-ph)*2.0);
    } else if (f.mode === "fall"){
      x = -26 + (i*41)%54 + Math.sin(t*1.5 + i)*7;
      y = -38 + ph*62; a = Math.min(1, (1-ph)*2.4);
    } else if (f.mode === "foot"){
      x = -21 + i*42/(f.n-1) + Math.sin(t*2 + i)*2;
      y = 17 - ph*19; a = 1-ph;
    } else if (f.mode === "burst"){            /* 발밑에서 양옆으로 튀어 오르는 불똥 */
      x = (i%2 ? 1 : -1) * (12 + ph*(18 + (i*7)%9)); y = 15 - Math.sin(ph*2.6)*(16 + (i*5)%12);
      a = Math.min(1, (1-ph)*2.2);
    } else if (f.mode === "ground"){ x = 0; y = 17; a = 0.95;     /* 발밑 마법진 */
    } else if (f.mode === "halo"){
      x = 0; y = -8;
      a = f.shape === "moon" ? 1 : 0.38 + 0.14*Math.sin(t*2 + i*1.3);
    } else {                                  /* pulse — 발밑 마법진 */
      x = 0; y = 17;
      a = 0.45;
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    var sz = f.size;
    if (f.mode === "pulse") sz = f.size * (0.6 + i*0.3);   /* 고정된 고리 (퍼지는 움직임 없음) */
    if (f.mode === "halo")  sz = f.size * (1 + i*0.34);
    var fi = f.img && fxImg(f, i);
    if (fi){
      var fk = sz*2.6 / Math.max(fi.width, fi.height);
      if (f.tail){                                       /* 혜성 꼬리 — 지나온 길을 따라 */
        for (var q=7;q>0;q--){ var ta = ang - q*0.07; ctx.globalAlpha = a*0.07*(8-q);
          ctx.fillStyle = "#BFE6FF"; ctx.beginPath(); ctx.arc(Math.cos(ta)*f.r, -12 + Math.sin(ta)*f.r*0.5, sz*(0.62 - q*0.06), 0, 6.2832); ctx.fill(); }
        ctx.globalAlpha = a;
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(fk, fk);
      if (f.mode === "fall" || f.mode === "rise") ctx.rotate(Math.sin(t*1.3 + i*1.7)*0.4);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(fi, -fi.width/2, -fi.height/2); ctx.restore();
      continue;
    }
    fxShape(ctx, f.shape, x, y, sz, f.cols ? f.cols[i % f.cols.length] : f.col);
  }
  ctx.restore();
}

/* ══════════ 본체 — 벡터 v5 (DS-01) ══════════
   24×24 도트로는 곡선도 음영도 담기지 않았다. 치장 132종을 벡터로 바꾼 뒤로는
   본체만 각져 보여 결이 어긋났다. 그래서 본체도 **같은 자리에** 벡터로 다시 그린다.
   "같은 자리"가 핵심이다 — 치장은 전부 옛 도트 격자(gx/gy)에 맞춰 만들어져 있어서
   본체 좌표가 한 칸만 틀어져도 모자가 뜨고 목도리가 목을 비껴간다.
   옛 BASE 스프라이트에서 뽑은 자리:
     머리 x3~20 / 행3~15  →  중심(0,-7.4) 반지름 17.2 × 12.9
     눈  행8~10 / x6~8·15~17 → 중심 ±8.6, y -7.4
     몸통 x6~17 / 행16~23 →  중심(0,11.3) 반지름 11.6 × 8.0
   옛 도트(c.spr·COS_RAW)는 v17.1에서 지웠다 — 쓰는 곳이 없었다(git 기록에 남아 있다). */
var OUTK = SH.K;
var HX = 0, HY = -7.4, HRX = 17.2, HRY = 12.9;
var BDY = 11.3, BDRX = 11.6, BDRY = 8.0;
var EYEDX = 8.6, EYEY = -7.4;

function pell(ctx,x,y,rx,ry,rot){
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1,rx), Math.max(0.1,ry), rot||0, 0, 6.2832);
}
/* MONO: 도감의 잠긴 칸. 한 번에 한 색으로만 칠한다 —
   여기서 눈·볼·코 색이 살아 있으면 "아직 못 만난 친구"가 아니라 그냥 회색 친구가 된다. */
var MONO = null;
function fsk(ctx, fill, lw, stroke){
  if (MONO){ if (fill) fill = MONO.f; stroke = MONO.s; }
  if (fill){ ctx.fillStyle = fill; ctx.fill(); }
  if (lw){ ctx.strokeStyle = stroke || OUTK; ctx.lineWidth = lw;
           ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}
function ptri(ctx,ax,ay,bx,by,cx,cy){
  ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.lineTo(cx,cy); ctx.closePath();
}
function clipHead(ctx){ pell(ctx,HX,HY,HRX,HRY); ctx.clip(); }

/* ── 귀 (머리보다 먼저 — 아래쪽은 머리에 가려져 자연스럽게 붙는다) ── */
function earPair(ctx,c,dx,dy,rx,ry){
  var i,s;
  for (i=0;i<2;i++){ s = i?1:-1;
    pell(ctx, s*dx, dy, rx, ry); fsk(ctx, c.B, 1.7);
    pell(ctx, s*dx, dy+0.7, rx*0.52, ry*0.52); fsk(ctx, SH.P, 0);
  }
}
var EARV = {
  round:    function(ctx,c){ earPair(ctx,c,11.8,-17.2,6.4,6.2); },
  bigRound: function(ctx,c){ earPair(ctx,c,14.4,-13.6,7.8,7.5); },
  long:     function(ctx,c){
    var i,s;
    for (i=0;i<2;i++){ s = i?1:-1;
      ctx.save(); ctx.translate(s*7.6,-24.0); ctx.rotate(s*0.15);
      pell(ctx,0,0,4.4,11.4); fsk(ctx,c.B,1.7);
      pell(ctx,0,1.4,2.2,8.2); fsk(ctx,SH.P,0);
      ctx.restore();
    }
  },
  pointy:   function(ctx,c){
    var i,s;
    for (i=0;i<2;i++){ s = i?1:-1;
      ptri(ctx, s*6.8,-15.6, s*15.6,-14.4, s*12.4,-26.2); fsk(ctx,c.B,1.7);
      ptri(ctx, s*9.4,-16.2, s*13.6,-15.6, s*12.0,-22.2); fsk(ctx,SH.P,0);
    }
  },
  horn:     function(ctx,c){
    var i,s;
    for (i=0;i<2;i++){ s = i?1:-1;
      ctx.beginPath();
      ctx.moveTo(s*9.6,-15.4);
      ctx.quadraticCurveTo(s*18.6,-22.4, s*13.8,-27.8);
      ctx.quadraticCurveTo(s*16.0,-20.0, s*4.4,-13.4);
      ctx.closePath(); fsk(ctx,c.A,1.7);
    }
  },
  fluff:    function(ctx,c){
    var i,a;
    for (i=0;i<7;i++){
      a = -2.95 + i*0.44;
      pell(ctx, Math.cos(a)*15.6, HY + Math.sin(a)*12.4, 5.5, 5.3);
      fsk(ctx, c.L, 1.6);
    }
  },
  comb:     function(ctx,c){
    /* 벼슬은 머리 위로 확실히 솟아야 닭으로 읽힌다 — 처음엔 머리선에 눌려
       노란 머리 위의 주황 실금처럼 보였다. 높이를 두 배로 키웠다. */
    ctx.beginPath();
    ctx.moveTo(-7.4,-15.0);
    ctx.quadraticCurveTo(-7.6,-26.4,-2.4,-19.6);
    ctx.quadraticCurveTo(0.4,-29.6, 3.6,-19.8);
    ctx.quadraticCurveTo(8.0,-27.4, 8.2,-15.2);
    ctx.closePath(); fsk(ctx,"#FF5B5B",1.7);
  },
  hood:     function(ctx,c){
    /* 통짜 타원으로 덮었더니 얼굴까지 초록 덩어리가 됐다.
       옆으로만 삐져나오는 '펼친 목' 모양으로 줄인다. */
    ctx.beginPath();
    ctx.moveTo(-6,-14.0);
    ctx.quadraticCurveTo(-23.4,-12.0,-19.0,3.6);
    ctx.quadraticCurveTo(-11.0,-1.0,-6.0,-2.0);
    ctx.closePath(); fsk(ctx,c.D,1.7);
    ctx.beginPath();
    ctx.moveTo(6,-14.0);
    ctx.quadraticCurveTo(23.4,-12.0,19.0,3.6);
    ctx.quadraticCurveTo(11.0,-1.0,6.0,-2.0);
    ctx.closePath(); fsk(ctx,c.D,1.7);
  }
};

/* ── 입 주변 (머리 다음, 눈보다 먼저) ── */
var FACEV = {
  plain:   function(ctx,c){ pell(ctx,0,-0.4,6.9,4.9); fsk(ctx,SH.W,1.6); },
  snout:   function(ctx,c){
    pell(ctx,0,0.4,9.4,5.9); fsk(ctx,SH.W,1.7);
    pell(ctx,-3.6,-0.6,1.4,1.1); fsk(ctx,SH.N,0);
    pell(ctx, 3.6,-0.6,1.4,1.1); fsk(ctx,SH.N,0);
  },
  pignose: function(ctx,c){
    pell(ctx,0,0.6,7.4,5.6); fsk(ctx,c.A,1.7);
    pell(ctx,-2.7,0.4,1.5,2.0); fsk(ctx,SH.N,0);
    pell(ctx, 2.7,0.4,1.5,2.0); fsk(ctx,SH.N,0);
  },
  disc:    function(ctx,c){
    pell(ctx,0,-2.6,11.6,9.4); fsk(ctx,c.A,1.6);
    pell(ctx,0,1.0,6.4,4.2); fsk(ctx,SH.W,1.4);
  },
  beak:    function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-3.2,2.2);
    ctx.quadraticCurveTo(-4.2,7.0,-0.6,6.6);
    ctx.quadraticCurveTo(0.8,4.4,0.0,2.0);
    ctx.closePath(); fsk(ctx,"#FF5B5B",1.4);        /* 턱볏 */
    ptri(ctx,-6.6,-2.6, 6.6,-2.6, 0,4.6); fsk(ctx,c.A,1.7);
    ctx.beginPath(); ctx.moveTo(-4.6,0.2); ctx.lineTo(4.6,0.2); fsk(ctx,null,1.3);
  }
};

/* ── 무늬 (머리 다음) ── */
var MARKV = {
  stripes: function(ctx,c){
    var i,s,k2;
    ctx.save(); clipHead(ctx);
    ctx.strokeStyle = c.D; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    for (i=0;i<2;i++){ s = i?1:-1;
      for (k2=0;k2<3;k2++){
        ctx.beginPath();
        ctx.moveTo(s*(5.6+k2*4.6), -19.6+k2*1.0);
        ctx.quadraticCurveTo(s*(8.4+k2*5.0), -15.4+k2*1.4, s*(5.2+k2*4.4), -12.0+k2*1.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  },
  patch:   function(ctx,c){
    ctx.save(); clipHead(ctx);
    pell(ctx,-9.2,-8.4,7.8,7.2,-0.2); fsk(ctx,c.D,0);
    ctx.restore();
  },
  scale:   function(ctx,c){
    var i,j;
    ctx.save(); clipHead(ctx);
    ctx.fillStyle = hexA(c.L,.72);
    for (j=0;j<2;j++) for (i=0;i<5;i++){
      pell(ctx, -13.4 + i*6.6 + j*3.3, -17.8 + j*4.8, 2.6, 2.0); ctx.fill();
    }
    ctx.restore();
  },
  spots:   function(ctx,c){
    var i, P2 = [[-11.6,-14.6],[0,-17.6],[11.6,-14.6],[-14.4,-5.0],[14.4,-5.0],[-6,-13.2],[6,-13.2]];
    ctx.save(); clipHead(ctx); ctx.fillStyle = c.D;
    for (i=0;i<P2.length;i++){ pell(ctx,P2[i][0],P2[i][1],2.7,2.1); ctx.fill(); }
    ctx.restore();
  },
  mane:    function(ctx,c){
    ctx.beginPath();
    ctx.moveTo(-15.4,-12.6);
    ctx.quadraticCurveTo(-19.4,-20.2,-11.0,-19.6);
    ctx.quadraticCurveTo(-7.2,-23.8, -2.0,-19.6);
    ctx.quadraticCurveTo(-5.4,-15.8, -8.6,-15.2);
    ctx.quadraticCurveTo(-10.4,-11.6,-15.4,-12.6);
    ctx.closePath(); fsk(ctx,c.D,1.6);
  }
};

/* ── 꼬리 (제일 먼저, 몸통 뒤) ── */
var TAILV = {
  thin:    function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-9,13.6); ctx.quadraticCurveTo(-21.4,14.6,-20.2,4.8);
    fsk(ctx,null,2.4,c.D);
    pell(ctx,-20.2,4.0,2.0,2.0); fsk(ctx,c.D,0);
  },
  tuft:    function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-9,11.4); ctx.quadraticCurveTo(-19.4,11.8,-18.8,17.2);
    fsk(ctx,null,2.6,c.D);
    pell(ctx,-18.8,18.8,2.7,3.3); fsk(ctx,c.D,1.4);
  },
  puff:    function(ctx,c){ pell(ctx,-13.8,12.8,5.4,5.2); fsk(ctx,c.L,1.6); },
  spike:   function(ctx,c){
    /* 꼬리 끝 가시가 얼굴 높이까지 올라가 머리 옆 삼각 깃발처럼 보였다. 허리 높이로 내린다. */
    ctx.beginPath(); ctx.moveTo(-8,13.4); ctx.quadraticCurveTo(-21.0,15.4,-19.6,8.4);
    fsk(ctx,null,3.0,c.D);
    ptri(ctx,-22.8,9.2,-16.2,8.4,-19.6,3.2); fsk(ctx,c.A,1.5);
  },
  curl:    function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-9.6,12.0);
    ctx.bezierCurveTo(-16.4,11.0,-17.8,5.6,-13.6,6.2);
    ctx.bezierCurveTo(-10.4,6.8,-12.6,11.2,-16.0,9.2);
    fsk(ctx,null,2.2,c.D);
  },
  longt:   function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-9,13.2);
    ctx.bezierCurveTo(-20.6,14.2,-22.4,1.6,-15.2,0.4);
    fsk(ctx,null,2.6,c.D);
  },
  plume:   function(ctx,c){ pell(ctx,-14.8,8.4,4.1,6.6,-0.5); fsk(ctx,c.L,1.6); },
  feather: function(ctx,c){
    var i;
    for (i=0;i<3;i++){ pell(ctx,-13.6-i*1.7,11.0-i*3.3,5.3,2.4,-0.5-i*0.2); fsk(ctx,c.D,1.4); }
  },
  coil:    function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-10,14.0);
    ctx.bezierCurveTo(-20.6,16.2,-20.4,5.6,-12.2,6.8);
    fsk(ctx,null,3.2,c.D);
  }
};

/* ── 캐릭터마다 하나씩, 그 애만의 것 (제일 마지막) ── */
var VX = {
  rat: function(ctx,c){
    /* 수염을 눈높이로 그었더니 안경테가 됐다. 입 옆·아래로 내려 긋는다. */
    var i,s;
    for (i=0;i<2;i++){ s = i?1:-1;
      ctx.beginPath(); ctx.moveTo(s*7.4, 1.2); ctx.lineTo(s*16.8,-0.8);
      ctx.moveTo(s*7.4, 3.0); ctx.lineTo(s*16.4, 4.4);
      fsk(ctx,null,1.1,hexA(SH.K,.45));
    }
  },
  ox: function(ctx,c){
    /* 코뚜레는 주둥이에 걸려야 한다. 턱 아래로 내려가면 공갈젖꼭지가 된다. */
    ctx.beginPath(); ctx.arc(0,3.4,2.4,0,6.2832); fsk(ctx,null,1.6,"#D9A316");
  },
  tiger: function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-12.8,-13.0); ctx.lineTo(-5.2,-11.2);
    ctx.moveTo( 12.8,-13.0); ctx.lineTo( 5.2,-11.2);
    fsk(ctx,null,1.8,SH.K);
  },
  rabbit: function(ctx,c){
    ctx.beginPath(); ctx.rect(-2.7,3.2,2.4,3.1); fsk(ctx,SH.W,1.2);
    ctx.beginPath(); ctx.rect( 0.3,3.2,2.4,3.1); fsk(ctx,SH.W,1.2);
  },
  dragon: function(ctx,c){
    /* 수염을 얼굴 밖까지 늘어뜨렸더니 노란 콧수염 고리가 됐다.
       머리 안쪽에서 위로 말려 올라가게 — 길이는 머리 테두리 안으로 묶는다. */
    var i,s;
    for (i=0;i<2;i++){ s = i?1:-1;
      ctx.beginPath(); ctx.moveTo(s*6.2,1.2);
      ctx.quadraticCurveTo(s*11.8,1.6, s*12.6,-3.0);
      fsk(ctx,null,1.5,c.A);
    }
  },
  snake: function(ctx,c){
    ctx.beginPath(); ctx.moveTo(0,3.2); ctx.lineTo(0,7.0);
    ctx.moveTo(0,7.0); ctx.lineTo(-2.2,9.2);
    ctx.moveTo(0,7.0); ctx.lineTo( 2.2,9.2);
    fsk(ctx,null,1.5,"#E05C87");
  },
  horse: function(ctx,c){
    ctx.save(); clipHead(ctx);
    ctx.beginPath(); ctx.moveTo(-2.4,-16.0); ctx.lineTo(2.4,-16.0);
    ctx.lineTo(3.4,-3.0); ctx.lineTo(-3.4,-3.0); ctx.closePath();
    fsk(ctx, hexA(c.L,.92), 0);
    ctx.restore();
  },
  sheep: function(ctx,c){
    var i;
    for (i=0;i<4;i++){ pell(ctx,-7.4+i*5.0, 4.6, 3.6, 3.0); fsk(ctx,c.L,1.5); }
  },
  monkey: function(ctx,c){},
  chicken: function(ctx,c){},
  dog: function(ctx,c){
    ctx.beginPath(); ctx.moveTo(-2.4,3.0);
    ctx.quadraticCurveTo(0,8.6, 2.4,3.0);
    ctx.closePath(); fsk(ctx,"#FF8FB4",1.3);
  },
  pig: function(ctx,c){}
};

function greyOf(c){
  return { id:c.id, ear:c.ear, face:c.face, mark:c.mark, tail:c.tail,
           B:"#C9C2B8", D:"#B3ABA1", L:"#D8D2C9", A:"#C2BBB1" };
}

function drawBody(ctx, c, t){
  var i, s, blink;

  (TAILV[c.tail] || function(){})(ctx, c);

  /* 몸통 — 종 색 + 크림색 배 */
  pell(ctx, 0, BDY, BDRX, BDRY); fsk(ctx, c.B, 1.8);
  ctx.save(); pell(ctx,0,BDY,BDRX,BDRY); ctx.clip();
  pell(ctx, 4.6, BDY+3.0, BDRX, BDRY); ctx.fillStyle = hexA(c.D,.40); ctx.fill();
  ctx.restore();
  pell(ctx, 0, BDY+1.4, 7.4, 5.6); fsk(ctx, SH.W, 1.5);

  /* 팔 — 몸통보다 조금 바깥으로 나와야 실루엣이 산다 */
  for (i=0;i<2;i++){ s = i?1:-1;
    pell(ctx, s*11.4, 9.8, 3.3, 4.8, s*0.3); fsk(ctx, c.B, 1.6);
  }
  /* 발 */
  for (i=0;i<2;i++){ s = i?1:-1;
    pell(ctx, s*6.3, 18.6, 4.5, 2.9); fsk(ctx, SH.W, 1.6);
  }

  (EARV[c.ear] || EARV.round)(ctx, c);

  /* 머리 — 음영 두 겹을 안쪽에 깔고 테두리를 다시 긋는다 */
  pell(ctx, HX, HY, HRX, HRY); fsk(ctx, c.B, 0);
  ctx.save(); clipHead(ctx);
  ctx.globalAlpha = .42; pell(ctx, HX+6.6, HY+4.0, HRX, HRY); ctx.fillStyle = c.D; ctx.fill();
  ctx.globalAlpha = .50; pell(ctx, HX-5.6, HY-4.6, HRX*0.78, HRY*0.76); ctx.fillStyle = c.L; ctx.fill();
  ctx.restore();
  pell(ctx, HX, HY, HRX, HRY); fsk(ctx, null, 1.9);

  (MARKV[c.mark] || function(){})(ctx, c);
  (FACEV[c.face || "plain"] || FACEV.plain)(ctx, c);

  /* 코 — 부리가 있으면 코는 없다 */
  if (c.face !== "beak" && c.face !== "pignose" && c.face !== "snout"){
    ctx.beginPath();
    ctx.moveTo(-2.0,-3.4); ctx.lineTo(2.0,-3.4);
    ctx.quadraticCurveTo(1.2,-0.9, 0,-0.6);
    ctx.quadraticCurveTo(-1.2,-0.9, -2.0,-3.4);
    ctx.closePath(); fsk(ctx, SH.N, 0);
  }

  /* 볼 */
  ctx.globalAlpha = .55;
  for (i=0;i<2;i++){ s = i?1:-1; pell(ctx, s*13.0,-1.8, 3.4, 2.3); fsk(ctx, SH.P, 0); }
  ctx.globalAlpha = 1;

  /* 눈 — 5.2초마다 한 번 깜빡인다 */
  blink = ((t*1000) % 5200) < 130;
  for (i=0;i<2;i++){ s = i?1:-1;
    if (blink){
      ctx.beginPath(); ctx.moveTo(s*EYEDX-3.0, EYEY); ctx.quadraticCurveTo(s*EYEDX, EYEY+1.8, s*EYEDX+3.0, EYEY);
      fsk(ctx, null, 1.8, SH.E);
    } else {
      pell(ctx, s*EYEDX, EYEY, 3.5, 3.9); fsk(ctx, SH.E, 0);
      pell(ctx, s*EYEDX-1.1, EYEY-1.3, 1.35, 1.35); fsk(ctx, SH.H, 0);
      pell(ctx, s*EYEDX+1.2, EYEY+1.5, 0.65, 0.65); fsk(ctx, hexA(SH.H,.7), 0);
    }
  }

  (VX[c.id] || function(){})(ctx, c);
}

/* 등급 반짝임은 폐기했다 — 캐릭터 뒤에서 번쩍여 정작 캐릭터가 안 보였다.
   반짝임이 필요하면 '효과' 치장으로 직접 달면 된다. */
/* 그림 스프라이트 — 받은 도트 그림이 있으면 코드 그림 대신 쓴다. 못 불러오면 예전 코드 그림 그대로 */
/* 치장 그림 — 예전 벡터 치장이 차지하던 자리(상자: x,y,w,h)에 일러스트를 맞춰 넣는다 */
var CSB = {"hat":{"bow":[-21,-23.2,40,8],"party":[-15.1,-45.9,28.3,33.4],"cap":[-18,-32.4,43.4,24.8],"flower":[-24.9,-29.1,20.5,19.8],"band":[-20.2,-21.5,36.5,9.6],"sprout":[-13.1,-36.9,24.3,20.6],"leafhat":[-17.9,-27.2,33.8,14.9],"beanie":[-17.4,-36.7,32.8,25.9],"straw":[-27.5,-28.4,53,21.6],"horn":[-15.7,-34.9,31.5,19.5],"antenna":[-11.5,-42,23,25.5],"chef":[-17.7,-40.4,33.5,27.4],"bucket":[-16.5,-36,31,22.9],"cowboy":[-28.5,-27.5,55,21],"witch":[-24.4,-49.9,46.8,40.3],"bandage":[-18.2,-29.4,35.9,18.4],"flowerc":[-18.2,-26.6,35.4,14.1],"pirate":[-18.4,-24.6,39.4,19.3],"tophat":[-23.4,-40,44.8,31],"phones":[-21.2,-34.4,40.5,29],"starclip":[-20.7,-26,20,13.6],"sunflower":[-26.1,-30.6,23,22],"mushroom":[-19.5,-27.5,37,16],"antlers":[-18.2,-39.9,36.5,23.9],"pilot":[-21.2,-31,40.5,22.1],"crownice":[-15.6,-34,29.3,22.1],"crown":[-15.6,-31,29.3,19.4],"halo":[-15.6,-34,29.3,12.8],"bone":[-8.7,-30.2,31.5,23.3],"cloud":[-19.6,-35.9,36.9,24.1],"cactus":[-17.2,-43.6,32.5,34.4],"cone":[-14.6,-43.7,26.9,40.5],"candle":[-18.4,-47.7,34.8,37.5],"helmet":[-24.4,-34.7,46.8,28.5],"propeller":[-18.5,-35.5,34.9,29.1],"pumpkin":[-17.5,-38.7,33,30.6],"laurel":[-17,-34.6,34,24.5],"bubblehat":[-20,-38.5,38,36.1]},"eye":{"glasses":[-20.1,-15.6,38.3,13.6],"patch":[-19.2,-17.2,36.5,14.8],"mask":[-19.2,-17.4,36.5,14.5],"heart":[-15.1,-14.4,28.3,11.6],"monocle":[-6.4,-16.4,22.4,21.5],"red3d":[-17.6,-15.5,33.3,12.9],"nerd":[-21.2,-17.4,40.5,16.3],"shades":[-20.5,-15.5,39,12.1],"oneeye":[-11.5,-18.6,21,18.9],"visor":[-20.4,-16.6,38.8,12.8],"goggles":[-23,-18.5,44,15.9],"gold":[-20.6,-16,39.3,14.3],"sleepmask":[-19.1,-16.7,36.3,13.9],"starpatch":[-19.2,-17.2,36.5,14.8],"cyber":[-6.5,-16.9,23.8,14.5],"bandaid":[-12.9,-11,23.8,15.3],"clownnose":[-8.7,-10.4,15.5,14.8],"moustache":[-17.1,-5.7,32.3,9.6],"pixelshade":[-20.2,-16.5,38.5,14.5],"snorkel":[-22,-30.1,43.3,29.8],"rainbowg":[-17.9,-16.1,33.8,14.5]},"neck":{"ribbon":[-15,1.6,28,8.4],"bandana":[-15.2,2,28.5,19.5],"bowtie":[-14.1,0,26.3,14.3],"tie":[-13,2.1,24,24.3],"scarf":[-15.2,2.1,28.5,23.3],"frill":[-17.2,-0.4,32.5,8.9],"bell":[-15.1,2.6,28.3,15.5],"lei":[-23.4,1.3,45.3,11.5],"neckband":[-15.2,1.8,28.5,8.9],"tielong":[-12,1.4,22,31.3],"scarf2":[-16.2,0.5,30.5,31.3],"whistle":[-21.2,3.4,40.4,17.4],"ruff":[-22.4,-1.1,42.8,14.3],"camera":[-14.2,0.5,26.5,22.5],"medal":[-9,1.4,16,23.8],"bowbig":[-17.4,-1.9,32.8,24.8],"shawl":[-19.4,0.6,36.8,20.1],"chain":[-23.1,2.6,44.3,18.3],"choker":[-15.2,1.8,28.5,12.6],"beads":[-23.9,2.6,45.8,9.8],"fur":[-24.2,-2.7,46.5,15.1],"lanyard":[-13.4,-0.4,24.8,27.5],"crystal":[-12.9,2.6,23.8,22],"starn":[-21.4,4,40.8,16.8],"pearl":[-21.9,3.5,41.8,8.8],"towel":[-14,-0.4,26,21.5],"ropeknot":[-16,0.9,30,16.6],"candyneck":[-16.7,6.4,31.5,10.8],"starbadge":[-16.1,1.5,32.3,17.3],"keyring":[-13,1.1,24,23.9],"harmonica":[-13.2,1.4,24.5,18.3],"binocular":[-12.1,-0.1,22.3,22.4],"feathercollar":[-17.5,2,33,22.5],"neckphones":[-19.6,0.4,37.3,21],"garland":[-17.1,2.3,32.3,14.9]},"back":{"pack":[-18.5,-10.6,35,35.6],"tail":[-37.4,-0.7,22.8,16.9],"shell":[-27.5,-10,53,39.1],"cape":[-22.5,-3.5,43,35.5],"balloons":[-28.1,-35,54.3,48.4],"shield":[-31.5,-7.9,27,34.9],"bigsword":[2.6,-23.7,23.3,58.6],"drumpack":[-23.5,-0.9,45,24.9],"umbrella":[-27.5,-31.9,53,56.9],"scarfcape":[-21.7,-1.9,41.5,32.9],"leafwing":[-30.2,-3.7,58.5,18.5],"bat":[-29.2,-7,56.5,22.9],"icewing":[-32.2,-8.6,62.5,22.5],"fairy":[-31.7,-11.1,61.5,31.3],"feather":[-29.7,-3,57.5,20.5],"rocket":[-22.2,-10.6,42.5,28.6],"bubblepack":[-27,-10.5,50,35.5],"flag":[11,-25.4,24.1,47.4],"lantern":[2,-15.5,22.5,35],"guitar":[-2.1,-22.4,29,50.6],"crystalwing":[-30.1,-10.5,58.3,23.3],"jet":[-20.2,-0.6,38.5,27.6],"starcape":[-22.5,-1.9,43,33.9],"wings":[-29.7,-3,57.5,20.5],"scroll":[-30,-12.4,57.5,41.3],"basket":[-19.5,-9,37,36],"ladder":[-27.2,-25,49.8,63],"broom":[-13,-12.1,39.6,54],"kite":[-43.9,-42.2,54.6,64.3],"board":[-14.6,-17.1,28.8,53.4],"windmill":[-25.9,-27.4,49.8,57.3],"fishtail":[-35.4,1.3,28.8,30.8],"beetlewing":[-26.6,3.3,51.3,23.5],"sunwing":[-32,0.6,62,26.3]}};
var CSMH = { back:46 };
var CSPEEK = { pack:1, rocket:1, jet:1, bubblepack:1, drumpack:1, basket:1 };
function csImg(k){ var im = SPR[k]; return im && im.complete && im.naturalWidth ? im : null; }
/* 동물·자세마다 잰 자리(그림 px, x는 가운데 기준, y는 발에서 위로):
   [머리x, 정수리y, 머리너비, 눈x, 눈y, 눈간격, 목x, 목y, 기울기(도)] — 그림을 바꾸면 여기도 다시 잰다 */
var CA = {"rat":[0,165,108,-2,110,51,0,72,0],"ox":[0,178,106,0,124,55,0,76,0],"tiger":[0,184,122,0,128,53,0,82,0],"rabbit":[0,145,98,0,101,44,0,64,0],"dragon":[0,172,104,0,121,53,0,77,0],"snake":[-6,190,116,-6,140,63,-6,95,0],"horse":[0,183,98,0,121,52,0,74,0],"sheep":[0,188,104,0,115,48,0,78,0],"monkey":[0,180,112,0,118,47,0,77,0],"chicken":[-10,160,92,-10,115,49,-10,76,0],"dog":[0,188,106,0,131,53,0,80,0],"pig":[0,186,126,0,130,62,0,81,0],"rat_walk":[26,164,98,46,118,40,22,80,-2],"ox_walk":[8,177,104,11,128,50,12,82,-2],"tiger_walk":[4,184,116,9,130,48,5,87,-1],"rabbit_walk":[10,150,98,18,105,39,10,73,-1],"dragon_walk":[30,160,88,51,120,35,32,84,-3],"snake_walk":[42,160,94,55,120,43,48,84,-3],"horse_walk":[10,180,92,20,125,41,8,85,-3],"sheep_walk":[3,190,102,11,119,43,10,84,-1],"monkey_walk":[3,182,106,12,121,40,5,83,-1],"chicken_walk":[40,163,74,51,133,32,40,92,0],"dog_walk":[3,188,106,16,134,46,8,88,-1],"pig_walk":[0,186,120,10,133,53,3,84,-1],"rat_jump":[32,149,92,48,107,39,24,70,-3],"ox_jump":[8,174,100,13,131,46,12,84,-3],"tiger_jump":[5,183,114,10,132,46,8,87,-3],"rabbit_jump":[12,150,98,20,108,40,12,76,-3],"dragon_jump":[32,144,86,53,107,33,30,72,-4],"snake_jump":[40,156,94,53,115,43,44,80,-3],"horse_jump":[5,181,90,18,132,40,8,82,-3],"sheep_jump":[4,190,100,13,126,41,12,86,-2],"monkey_jump":[3,182,104,12,126,40,5,86,-3],"chicken_jump":[14,161,86,28,131,36,12,90,-1],"dog_jump":[5,185,102,13,135,41,8,86,-3],"pig_jump":[-3,184,114,8,135,50,-4,86,-4],"rat_hit":[13,167,100,27,119,43,12,79,-4],"ox_hit":[3,174,104,11,123,46,5,80,-5],"tiger_hit":[8,181,116,20,125,48,12,82,-6],"rabbit_hit":[6,150,100,17,105,41,5,72,-6],"dragon_hit":[8,158,90,20,119,40,12,80,-6],"snake_hit":[24,190,108,38,138,50,28,96,0],"horse_hit":[8,182,92,14,126,39,10,82,-6],"sheep_hit":[6,190,108,18,121,41,10,80,-6],"monkey_hit":[3,182,106,14,123,42,5,80,-5],"chicken_hit":[9,160,86,18,123,39,10,80,-3],"dog_hit":[8,185,104,18,131,45,12,85,-5],"pig_hit":[-8,184,122,4,133,54,-6,82,-5]};
/* 모자: [너비/머리너비, 정수리에서 내려오는 깊이/머리너비, 옆 치우침] */
var CHAT = {"antenna":[1,0.16],"antlers":[1.15,0.16],"band":[1.05,0.26],"bandage":[1.02,0.3],"beanie":[1.02,0.3],"bone":[0.7,0.05],"bow":[0.6,0.12],"bubblehat":[0.8,0.06],"bucket":[1.12,0.28],"cactus":[0.55,0.1],"candle":[0.5,0.1],"cap":[1.08,0.28],"chef":[0.85,0.18],"cloud":[0.9,0.02],"cone":[0.6,0.12],"cowboy":[1.3,0.2],"crown":[0.74,0.16],"crownice":[0.74,0.16],"flower":[0.46,0.22,0.3],"flowerc":[1,0.2],"halo":[0.8,0.14],"helmet":[1.12,0.28],"horn":[0.95,0.16],"laurel":[1.1,0.34],"leafhat":[1.12,0.2],"mushroom":[1.05,0.14],"party":[0.55,0.08],"phones":[1.36,1.0],"pilot":[1.18,0.72],"pirate":[1.14,0.3],"propeller":[1.05,0.28],"pumpkin":[0.8,0.08],"sprout":[0.46,0.08],"starclip":[0.42,0.22,0.3],"straw":[1.35,0.2],"sunflower":[0.42,0.2,0.3],"tophat":[0.95,0.12],"witch":[1.3,0.18]};
/* 얼굴: [너비, x, y] 모두 눈 간격 기준 */
var CEYE = {"glasses":[2.35,0,0],"gold":[2.35,0,0],"nerd":[2.3,0,-0.08],"heart":[2.3,0,0],"red3d":[2.3,0,-0.12],"shades":[2.3,0,-0.12],"pixelshade":[2.3,0,-0.12],"rainbowg":[2.3,0,-0.12],"goggles":[2.45,0,0],"snorkel":[2.4,0,-0.05],"cyber":[2.3,0,0],"mask":[2.45,0,0],"sleepmask":[2.3,0,-0.05],"patch":[2,-0.28,-0.02],"starpatch":[2,-0.32,0],"monocle":[0.95,0.57,0.08],"bandaid":[0.6,-0.55,0.5],"clownnose":[0.42,0,0.3],"moustache":[0.95,0,0.55],"oneeye":[1.45,0,0.6]};
/* 목: [너비/머리너비, 위에서 잘라낼 비율] — 목 뒤로 넘어간 고리는 그리지 않는다 */
var CNECK = {"bandana":[0.52,0],"beads":[0.62,0.42],"bell":[0.6,0.2],"binocular":[0.5,0.3],"bowbig":[0.5,0],"bowtie":[0.44,0],"camera":[0.5,0.15],"candyneck":[0.64,0.42],"chain":[0.62,0.42],"choker":[0.6,0.36],"crystal":[0.36,0.1],"feathercollar":[0.8,0],"frill":[0.68,0],"fur":[0.6,0],"garland":[0.62,0],"harmonica":[0.5,0.25],"keyring":[0.34,0.1],"lanyard":[0.4,0.1],"lei":[0.7,0.42],"medal":[0.4,0],"neckband":[0.6,0.38],"neckphones":[0.62,0],"pearl":[0.62,0.42],"ribbon":[0.46,0],"ropeknot":[0.62,0.42],"ruff":[0.78,0.1],"scarf":[0.62,0],"scarf2":[0.56,0],"shawl":[0.8,0],"starbadge":[0.3,0],"starn":[0.5,0.1],"tie":[0.34,0],"tielong":[0.34,0],"towel":[0.62,0],"whistle":[0.46,0.25]};
var CFLIP = { cap:1, propeller:1, pirate:1 };       /* 옆모습에서 챙은 앞, 매듭은 뒤로 */
function wearImg(ctx, slot, id, a, side){
  var im = csImg("cs_"+slot+"_"+id), b = CSB[slot] && CSB[slot][id];
  if (!im || !b || !a) return false;
  var P = 52/192, iw = im.naturalWidth, ih = im.naturalHeight, hw = a[2]*P, rot = a[8]*Math.PI/180, w, h, v;
  if (slot === "back"){
    var s = a[2]/118;
    ctx.translate((a[6] - (side ? a[2]*0.12 : 0))*P, 21 - a[7]*P); ctx.scale(s, s);
    var k = Math.min(b[2]/iw, Math.max(b[3], CSMH.back)/ih), cx = b[0] + b[2]/2, cy = b[1] + b[3]/2;
    w = iw*k; h = ih*k;
    cy = Math.min(cy, (1 + a[7]*P)/s - h/2);         /* 발밑으로 삐져나오지 않게 */
    if (CSPEEK[id]){ ctx.translate(cx + (side ? -13 : 13), cy); ctx.rotate(side ? -0.28 : 0.28); ctx.drawImage(im, -w/2, -h/2, w, h); }
    else ctx.drawImage(im, cx - w/2, cy - h/2, w, h);
    return true;
  }
  if (slot === "neck"){
    v = CNECK[id] || [0.6, 0];
    var ch = ih*(1 - v[1]), k2 = Math.min(v[0]*hw/iw, a[7]*P*0.8/ch);
    ctx.translate(a[6]*P, 22 - a[7]*P); ctx.rotate(rot/2);
    ctx.drawImage(im, 0, ih - ch, iw, ch, -iw*k2/2, -hw*0.03, iw*k2, ch*k2);
    return true;
  }
  if (slot === "eye" && id !== "visor"){
    v = CEYE[id] || [2.3, 0, 0]; var ed = a[5]*P;
    w = Math.min(v[0]*ed, hw*1.02); h = ih*w/iw;
    ctx.translate(a[3]*P, 22 - a[4]*P); ctx.rotate(rot);
    ctx.drawImage(im, v[1]*ed - w/2, v[2]*ed - h/2, w, h);
    return true;
  }
  v = id === "visor" ? [1.08, 0.3] : (CHAT[id] || [1, 0.2]);
  w = v[0]*hw; h = ih*w/iw;
  ctx.translate(a[0]*P, 22 - a[1]*P); ctx.rotate(rot);
  if (side && CFLIP[id]) ctx.scale(-1, 1);
  ctx.drawImage(im, (v[2]||0)*hw - w/2, v[1]*hw - h, w, h);
  return true;
}
var SPR = {}, SPR_LEFT = 0;
(function(){
  if (typeof Image === "undefined") return;
  var L = ["rat","ox","tiger","rabbit","dragon","snake","horse","sheep","monkey","chicken","dog","pig"]
    .map(function(k){ return [k, "img/c_"+k+".webp"]; })
    .concat([["dog_walk","img/d_walk.webp"],["dog_jump","img/d_jump.webp"],["dog_hit","img/d_hit.webp"]])
    .concat(["rat","ox","tiger","rabbit","dragon","snake","horse","sheep","monkey","chicken","pig"].reduce(function(a,k){
      ["walk","jump","hit"].forEach(function(p){ a.push([k+"_"+p, "img/a_"+k+"_"+p+".webp"]); }); return a; }, []));
  Object.keys(CSB).forEach(function(s){ Object.keys(CSB[s]).forEach(function(id){ L.push(["cs_"+s+"_"+id, "img/cs_"+s+"_"+id+".webp"]); }); });
  COSTUMES.bg.forEach(function(b){ if (b.id !== "none") L.push(["cs_bg_"+b.id, "img/cs_bg_"+b.id+".webp"]); });
  "spark petal snow heart leaf bubble note drop ice coin flame bfly ember bolt blossom puff wave plume candy moon circle firefly confetti".split(" ").forEach(function(k){ L.push(["fx_"+k, "img/fx_"+k+".webp"]); });
  SPR_LEFT = L.length;
  L.forEach(function(p){
    var im = new Image();
    im.onload = im.onerror = function(){ if (--SPR_LEFT === 0) try{ window.dispatchEvent(new Event("charsready")); }catch(e){} };
    im.src = p[1]; SPR[p[0]] = im;
  });
})();
function sprOf(c, pose){
  var im = (pose && SPR[c.id+"_"+pose]) || SPR[c.id];
  if (im && im.complete && im.naturalWidth) return im;
  im = SPR[c.id];
  return (im && im.complete && im.naturalWidth) ? im : null;
}
function drawSpr(ctx, im, face){
  var k = 52/192, W = (im.naturalWidth || im.width)*k, H = (im.naturalHeight || im.height)*k;
  ctx.save();
  if (face < 0) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, -W/2, 22-H, W, H);
  ctx.restore();
}

function drawChar(ctx, c, cos, o){
  o = o || {}; cos = cos || {};
  var t = (o.time != null) ? o.time : (typeof performance !== "undefined" ? performance.now() : 0);
  ctx.save();
  if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
  ctx.imageSmoothingEnabled = true;

  if (o.shadow !== false){
    ctx.fillStyle = "rgba(58,46,40,.18)";
    ctx.beginPath(); ctx.ellipse(0, 20.5 + U*0.9, 9*U, U*1.2, 0, 0, 6.2832); ctx.fill();
  }
  ctx.translate(Math.round((o.tilt||0)*2.2), -Math.round((o.bob||0)*3));

  if (o.silhouette){
    /* 도감의 '아직 못 만난 친구' 칸. 실루엣도 본체와 같은 벡터로 그려야
       자물쇠를 풀었을 때 모양이 그대로 이어진다. */
    var sim = sprOf(c);
    if (sim){ ctx.filter = "brightness(0) invert(.38)"; drawSpr(ctx, sim, 1); ctx.filter = "none"; ctx.restore(); return; }
    MONO = { f:"#C9C2B8", s:"#A79E93" };
    try { drawBody(ctx, greyOf(c), 1.0); }   /* 1.0초 = 깜빡임 주기 밖, 눈은 뜬 채 */
    finally { MONO = null; }
    ctx.restore(); return;
  }

  /* 치장은 벡터(CV)가 있으면 그걸 쓰고, 없으면 옛 픽셀 스프라이트로 떨어진다.
     본체만 픽셀이고 치장은 벡터라 결이 다르지만, 게임 안의 다른 그림(보스·바구니)이
     이미 벡터이고 그게 더 낫다는 평을 받았다. */
  var spi = sprOf(c, o.pose), side = !!(o.pose && spi && spi === SPR[c.id+"_"+o.pose]);
  var anc = spi ? CA[side ? c.id+"_"+o.pose : c.id] : null;
  if (o.face < 0) ctx.scale(-1, 1);                 /* 그림·치장을 함께 뒤집는다 */
  function wear(slot, id){
    if (!id || id === "none") return;
    ctx.save(); ctx.imageSmoothingEnabled = true; var ok = wearImg(ctx, slot, id, anc, side); ctx.restore(); if (ok) return;
    var v = CV[slot] && CV[slot][id];
    if (slot === "eye" && EV[id]){
      var ek = anc ? anc[5]*52/192/20 : EYEDX/10;
      ctx.save();
      if (anc){ ctx.translate(anc[3]*52/192, 22 - anc[4]*52/192); ctx.rotate(anc[8]*Math.PI/180); } else ctx.translate(0, EYEY);
      ctx.scale(ek, ek); EV[id](ctx, t/1000, side); ctx.restore(); return;
    }
    if (v){ ctx.save();
      if (anc && slot === "eye"){ var es = anc[5]*52/192/19; ctx.translate(anc[3]*52/192, 22 - anc[4]*52/192); ctx.rotate(anc[8]*Math.PI/180); ctx.scale(es, es); ctx.translate(0, 9); }
      v(ctx, t/1000); ctx.restore(); return; }
  }
  if (cos.fx   && FX[cos.fx] && fxBack(FX[cos.fx])) paintFx(ctx, cos.fx, t/1000);
  wear("back", cos.back);
  if (spi) drawSpr(ctx, anc && EVEYE[cos.eye] ? noEye(side ? c.id+"_"+o.pose : c.id, spi, anc) : spi, 1); else drawBody(ctx, c, t/1000);
  wear("neck", cos.neck);
  wear("eye",  cos.eye);
  wear("hat",  cos.hat);
  if (cos.fx   && FX[cos.fx] && !fxBack(FX[cos.fx])) paintFx(ctx, cos.fx, t/1000);
  ctx.restore();
}

/* 쓴 모자 꼭대기가 기준점에서 얼마나 위인지 */
function hatTop(c, cos){
  var a = CA[c.id], id = cos && cos.hat, im = id && id !== "none" && csImg("cs_hat_"+id);
  if (!a || !im) return 0;
  var v = CHAT[id] || [1, 0.2], P = 52/192;
  return a[1]*P - 22 + a[2]*P*(v[0]*im.naturalHeight/im.naturalWidth - v[1]);
}
function paint(el, c, cos, opt){
  if (!el || !c) return;
  opt = opt || {};
  if (el._lw === undefined){ el._lw = el.width; el._lh = el.height; }
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = el._lw, h = el._lh, ctx = el.getContext("2d");
  if (el._dpr !== dpr){ el._dpr = dpr; el.width = w*dpr; el.height = h*dpr; }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  /* 배경 치장 — 작은 썸네일(랭킹·도감 칸)에서는 끈다. 거기선 배경이 깔리면
     캐릭터가 묻혀서 누가 누군지 구분이 안 된다. */
  if (opt.bg !== false && cos && cos.bg && BG[cos.bg]){
    var tb = (opt.time != null) ? opt.time : (typeof performance !== "undefined" ? performance.now() : 0);
    var rb = Math.min(14, w*0.12);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rb,0);
    ctx.arcTo(w,0,w,h,rb); ctx.arcTo(w,h,0,h,rb);
    ctx.arcTo(0,h,0,0,rb); ctx.arcTo(0,0,w,0,rb);
    ctx.closePath(); ctx.clip();
    bgDraw(ctx, cos.bg, w, h, tb/1000);
    ctx.restore();
  }
  var s = (opt.scale || 1) * Math.min(w,h) / 86;
  var foot = h/2 + 29*s, ht = hatTop(c, cos);
  if (ht) s = Math.min(s, (foot - 1)/(22 + ht));     /* 높은 모자가 칸 위로 잘리지 않게 */
  ctx.translate(w/2, foot - 22*s);
  drawChar(ctx, c, cos, { scale:s, shadow:opt.shadow, bob:opt.bob||0, tilt:opt.tilt||0,
                          silhouette:opt.silhouette, sparkle:opt.sparkle });
}

function hexA(hex, a){
  var n = parseInt(hex.slice(1),16);
  return "rgba(" + ((n>>16)&255) + "," + ((n>>8)&255) + "," + (n&255) + "," + a + ")";
}
function shade(hex, amt){
  var n=parseInt(hex.slice(1),16);
  var r=Math.max(0,Math.min(255,(n>>16)+amt)), g=Math.max(0,Math.min(255,((n>>8)&255)+amt)), b=Math.max(0,Math.min(255,(n&255)+amt));
  return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
/* ══ 배경 치장 ══
   캐릭터 뒤에 깔리는 한 장. 스프라이트가 아니라 그때그때 그린다 —
   칸 크기가 로비(큰 무대)와 도감(작은 칸)에서 다르기 때문에 W·H를 받아 맞춘다.
   게임 화면에는 안 들어간다(게임마다 자기 배경이 있다). */
function bgSky(ctx,W,H,a,b){
  var g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,a); g.addColorStop(1,b);
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
}
function bgDots(ctx,W,H,t,n,col,sp,sz){
  for (var i=0;i<n;i++){
    var x = (fxr(i)*W + Math.sin(t*0.6+i)*W*0.03) % W;
    var y = (fxr(i+31)*H + t*sp) % (H+20) - 10;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x,y, sz*(0.6+fxr(i+7)*0.8), 0, 6.2832); ctx.fill();
  }
}
function bgHill(ctx,W,H,col,base,amp,per,off){
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-4,H);
  for (var x=-4;x<=W+4;x+=6) ctx.lineTo(x, base - Math.sin((x+off)/per*6.2832)*amp);
  ctx.lineTo(W+4,H); ctx.closePath(); ctx.fill();
}
function fxr(i){ var x = Math.sin(i*127.1)*43758.5453; return x - Math.floor(x); }

/* 배경 치장 — 일러스트가 있으면 비율 그대로 덮어 깔고, 없으면 예전 코드 그림 */
function bgDraw(ctx, id, w, h, tt){
  var im = csImg("cs_bg_"+id);
  if (!im){ BG[id](ctx, w, h, tt); return; }
  var k = Math.max(w/im.naturalWidth, h/im.naturalHeight), iw = im.naturalWidth*k, ih = im.naturalHeight*k;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, (w-iw)/2, h-ih, iw, ih); ctx.restore();
}
var BG = {
  sky: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#8FCBF5","#E4F4FF");
    ctx.fillStyle="rgba(255,255,255,.9)";
    for (var i=0;i<4;i++){
      var x = ((fxr(i)*W*1.4 + t*(5+i*3)) % (W+90)) - 45, y = H*(0.10+fxr(i+5)*0.34), s = W*0.055*(0.7+fxr(i+2));
      ctx.beginPath(); ctx.arc(x,y,s,0,6.2832); ctx.arc(x+s*0.9,y+s*0.3,s*0.72,0,6.2832);
      ctx.arc(x-s*0.9,y+s*0.35,s*0.62,0,6.2832); ctx.fill();
    }
  },
  meadow: function(ctx,W,H,t){
    BG.sky(ctx,W,H,t);
    bgHill(ctx,W,H,"#A8CF86",H*0.74,H*0.05,W*0.9,t*4);
    bgHill(ctx,W,H,"#88BC68",H*0.84,H*0.035,W*0.55,t*7);
  },
  dusk: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FF9E6E","#FFE2BC");
    ctx.fillStyle="rgba(255,236,160,.85)";
    ctx.beginPath(); ctx.arc(W*0.74,H*0.30,W*0.13,0,6.2832); ctx.fill();
    bgHill(ctx,W,H,"rgba(180,92,72,.75)",H*0.80,H*0.05,W*0.8,0);
  },
  night: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#15123A","#3E2F63");
    for (var i=0;i<26;i++){
      var tw = 0.35+0.65*Math.abs(Math.sin(t*1.7+i));
      ctx.fillStyle="rgba(255,255,255,"+tw.toFixed(2)+")";
      ctx.fillRect(fxr(i)*W, fxr(i+40)*H*0.72, 2, 2);
    }
    ctx.fillStyle="#FFF4D2";
    ctx.beginPath(); ctx.arc(W*0.78,H*0.20,W*0.085,0,6.2832); ctx.fill();
    ctx.fillStyle="rgba(0,0,0,.09)";
    ctx.beginPath(); ctx.arc(W*0.75,H*0.17,W*0.02,0,6.2832);
    ctx.arc(W*0.81,H*0.24,W*0.015,0,6.2832); ctx.fill();
  },
  sakura: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FFD7E6","#FFF3F7");
    ctx.save();
    for (var i=0;i<18;i++){
      var x = (fxr(i)*W + Math.sin(t*0.9+i)*W*0.07) % W;
      var y = (fxr(i+13)*H + t*(14+fxr(i)*16)) % (H+16) - 8;
      ctx.fillStyle = i%3 ? "rgba(255,160,195,.95)" : "rgba(255,205,224,.95)";
      ctx.beginPath(); ctx.ellipse(x,y,W*0.018,W*0.010,(x+y)*0.05,0,6.2832); ctx.fill();
    }
    ctx.restore();
  },
  sea: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#A5E3F5","#2E7FB8");
    ctx.strokeStyle="rgba(255,255,255,.45)"; ctx.lineWidth=Math.max(1.5,W*0.009);
    for (var i=0;i<5;i++){
      var y = H*(0.44+i*0.12) + Math.sin(t*1.1+i)*H*0.012;
      ctx.beginPath(); ctx.moveTo(-4,y);
      for (var x=-4;x<=W+4;x+=W*0.09) ctx.quadraticCurveTo(x+W*0.022, y-H*0.022, x+W*0.045, y);
      ctx.stroke();
    }
  },
  space: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#0D0A24","#2E2458");
    for (var i=0;i<34;i++){
      var tw = 0.3+0.7*Math.abs(Math.sin(t*2.1+i));
      ctx.fillStyle="rgba(255,255,255,"+tw.toFixed(2)+")";
      ctx.fillRect(fxr(i)*W, fxr(i+60)*H, fxr(i)<0.2?2.5:1.5, 1.5);
    }
    ctx.fillStyle="#C98FE8";
    ctx.beginPath(); ctx.arc(W*0.24,H*0.22,W*0.075,0,6.2832); ctx.fill();
    ctx.strokeStyle="rgba(255,220,160,.8)"; ctx.lineWidth=Math.max(1.6,W*0.011);
    ctx.save(); ctx.translate(W*0.24,H*0.22); ctx.rotate(-0.45); ctx.scale(1,0.32);
    ctx.beginPath(); ctx.arc(0,0,W*0.115,0,6.2832); ctx.stroke(); ctx.restore();
  },
  snow: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#BFD9F0","#F4FAFF");
    bgHill(ctx,W,H,"#E6F1FB",H*0.80,H*0.05,W*0.8,0);
    bgDots(ctx,W,H,t,20,"rgba(255,255,255,.95)",18,W*0.011);
  },
  stage: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#3A2448","#6B3A66");
    var g = ctx.createRadialGradient(W/2,H*0.38,W*0.05,W/2,H*0.38,W*0.62);
    g.addColorStop(0,"rgba(255,244,200,.55)"); g.addColorStop(1,"rgba(255,244,200,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#9E2F4F";
    for (var i=0;i<6;i++){
      var cw = W/6, x = i*cw;
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x+cw,0);
      ctx.quadraticCurveTo(x+cw*0.5, H*(0.12+ (i%2)*0.05), x, 0);
      ctx.closePath(); ctx.fill();
    }
  },
  check: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FFF3DC","#FFE2C4");
    var n = 8, cw = W/n, ch = H/n;
    ctx.fillStyle="rgba(255,190,140,.45)";
    for (var r=0;r<n;r++) for (var c2=0;c2<n;c2++)
      if ((r+c2)%2===0) ctx.fillRect(c2*cw, r*ch, cw+0.5, ch+0.5);
  },
  rainbow: function(ctx,W,H,t){
    var cols = ["#FF9FA8","#FFC98F","#FFF2A0","#A8E8A0","#9FD6FF","#C9A8F5"];
    for (var i=0;i<cols.length;i++){
      ctx.fillStyle = cols[i];
      ctx.fillRect(0, H*i/cols.length, W, H/cols.length + 1);
    }
    ctx.fillStyle="rgba(255,255,255,.28)"; ctx.fillRect(0,0,W,H);
    bgDots(ctx,W,H,t,10,"rgba(255,255,255,.75)",-10,W*0.012);
  },

  /* ── v17 신규 10종 ──
     칸 크기가 로비(큰 무대)와 도감(작은 칸)에서 다르니 전부 W·H 비율로만 그린다.
     캐릭터가 묻히지 않게 가운데는 항상 밝게 비워 둔다. */
  forest: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#CFEFD6","#8FD8A8");
    var i, n = 6;
    for (i=0;i<n;i++){
      var x = W*(0.08 + i*0.17), hh = H*(0.34 + (i%3)*0.09);
      ctx.fillStyle = (i%2) ? "rgba(79,122,78,.55)" : "rgba(60,100,64,.45)";
      ctx.beginPath();
      ctx.moveTo(x, H-hh); ctx.lineTo(x+W*0.09, H); ctx.lineTo(x-W*0.09, H);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.22)";
    for (i=0;i<7;i++){
      var ly = ((i*H*0.19 + t*10) % (H+30)) - 15;
      ell2(ctx, W*(0.1+((i*37)%70)/100), ly, W*0.02, W*0.012, 0.6);
    }
  },
  garden: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FFF1D2","#FFD9E4");
    var i;
    ctx.fillStyle = "rgba(143,224,122,.5)";
    ctx.fillRect(0, H*0.72, W, H*0.28);
    for (i=0;i<9;i++){
      var x = W*(0.06 + i*0.105), sway = Math.sin(t*1.3 + i)*W*0.012;
      ctx.strokeStyle = "rgba(94,154,62,.75)"; ctx.lineWidth = W*0.012;
      ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x+sway, H*0.84, x+sway, H*0.70);
      ctx.stroke();
      ctx.fillStyle = ["#FF8FB4","#FFD45E","#B9A7FF"][i%3];
      ell2(ctx, x+sway, H*0.68, W*0.032, W*0.032, 0);
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ell2(ctx, x+sway, H*0.68, W*0.012, W*0.012, 0);
    }
  },
  candyland: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FFE4F2","#FFF6CF");
    var i;
    for (i=0;i<5;i++){
      ctx.fillStyle = (i%2) ? "rgba(255,159,196,.35)" : "rgba(168,232,255,.35)";
      ctx.beginPath();
      ctx.arc(W*(0.15+i*0.18), H*(1.08), W*0.16, Math.PI, 0);
      ctx.fill();
    }
    bgDots(ctx,W,H,t,9,"rgba(255,255,255,.8)",-13,W*0.016);
  },
  beach: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#BFF3FF","#FFF1D2");
    ctx.fillStyle = "#78DCF2"; ctx.fillRect(0, H*0.56, W, H*0.22);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (var i=0;i<4;i++){
      var wy = H*0.60 + i*H*0.045 + Math.sin(t*1.6 + i)*H*0.008;
      ctx.fillRect(W*0.05 + ((i*31)%40)/100*W, wy, W*0.22, H*0.012);
    }
    ctx.fillStyle = "#F6E9C4"; ctx.fillRect(0, H*0.78, W, H*0.22);
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ell2(ctx, W*0.84, H*0.17, W*0.1, W*0.1, 0);
  },
  aurora: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#2E4E7A","#8FC4E8");
    var i;
    for (i=0;i<4;i++){
      ctx.save();
      ctx.globalAlpha = 0.26 + 0.1*Math.sin(t*1.1 + i);
      ctx.fillStyle = ["#8FE07A","#7FE0D0","#B9A7FF","#FFD45E"][i];
      ctx.beginPath();
      ctx.moveTo(0, H*(0.16+i*0.07));
      ctx.quadraticCurveTo(W*0.3, H*(0.04+i*0.07) + Math.sin(t+i)*H*0.03,
                           W*0.6, H*(0.2+i*0.07));
      ctx.quadraticCurveTo(W*0.84, H*(0.3+i*0.06), W, H*(0.14+i*0.07));
      ctx.lineTo(W, H*(0.3+i*0.07)); ctx.lineTo(0, H*(0.34+i*0.07));
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    bgDots(ctx,W,H,t,12,"rgba(255,255,255,.8)",2,W*0.008);
  },
  cloudcity: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#CFF0FF","#FFE9F2");
    var i;
    for (i=0;i<7;i++){
      var x = ((i*W*0.17 + t*7) % (W+W*0.3)) - W*0.15;
      var y = H*(0.12 + ((i*29)%60)/100*0.7);
      ctx.fillStyle = "rgba(255,255,255,.78)";
      ell2(ctx, x, y, W*0.085, W*0.045, 0);
      ell2(ctx, x+W*0.05, y-W*0.02, W*0.055, W*0.038, 0);
      ell2(ctx, x-W*0.05, y+W*0.008, W*0.05, W*0.032, 0);
    }
  },
  library: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#F6E7CF","#E3CFAE");
    var i, j;
    var cols = ["#C9533F","#5AA3EE","#8FE07A","#FFD45E","#B9A7FF","#D6A05C"];
    for (j=0;j<3;j++){
      var sy = H*(0.12 + j*0.30);
      ctx.fillStyle = "rgba(138,94,60,.8)";
      ctx.fillRect(0, sy + H*0.2, W, H*0.03);
      for (i=0;i<9;i++){
        var bw = W*(0.055 + ((i*j*17)%4)*0.012);
        ctx.fillStyle = cols[(i+j)%6];
        ctx.fillRect(W*0.03 + i*W*0.105, sy + H*0.2 - H*(0.12 + ((i*7+j)%4)*0.015),
                     bw, H*(0.12 + ((i*7+j)%4)*0.015));
      }
    }
    ctx.fillStyle = "rgba(255,248,236,.18)"; ctx.fillRect(0,0,W,H);
  },
  carnival: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#FFF6DD","#FFD9A0");
    var i, n = 8;
    for (i=0;i<n;i++){
      ctx.fillStyle = (i%2) ? "#FF5B5B" : "#FFF8EC";
      ctx.beginPath();
      ctx.moveTo(i*W/n, 0); ctx.lineTo((i+1)*W/n, 0);
      ctx.lineTo((i+0.5)*W/n, H*0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "rgba(201,83,63,.5)"; ctx.lineWidth = W*0.012;
    for (i=0;i<4;i++){
      ctx.beginPath();
      ctx.moveTo(0, H*(0.3+i*0.18));
      ctx.quadraticCurveTo(W*0.5, H*(0.36+i*0.18) + Math.sin(t+i)*H*0.01, W, H*(0.3+i*0.18));
      ctx.stroke();
    }
  },
  bamboo: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#E6F6DA","#BFE8C4");
    var i, j;
    for (i=0;i<6;i++){
      var x = W*(0.07 + i*0.18) + Math.sin(t*0.8 + i)*W*0.006;
      ctx.fillStyle = (i%2) ? "rgba(108,176,72,.7)" : "rgba(79,138,60,.6)";
      ctx.fillRect(x, 0, W*0.05, H);
      ctx.fillStyle = "rgba(255,255,255,.3)";
      for (j=0;j<5;j++) ctx.fillRect(x, H*(0.1+j*0.2), W*0.05, H*0.014);
    }
    ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.fillRect(W*0.28,0,W*0.44,H);
  },
  lantern: function(ctx,W,H,t){
    bgSky(ctx,W,H,"#3E2A52","#8A5A88");
    var i;
    for (i=0;i<7;i++){
      var x = W*(0.08 + ((i*41)%80)/100*0.9);
      var y = ((H*1.1 - (i*H*0.17 + t*14)) % (H*1.25)) ;
      var r = W*(0.028 + (i%3)*0.012);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = "rgba(255,212,94,.28)";
      ell2(ctx, x, y, r*2.6, r*2.6, 0);
      ctx.fillStyle = ["#FF9F3C","#FFD45E","#FF8FB4"][i%3];
      ell2(ctx, x, y, r, r*1.22, 0);
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ell2(ctx, x - r*0.3, y - r*0.4, r*0.26, r*0.3, 0);
      ctx.restore();
    }
  }
};
/* BG 전용 타원 헬퍼 — 배경은 캐릭터 좌표계(ell)와 달리 W·H 비율로만 그린다 */
function ell2(ctx,x,y,rx,ry,rot){
  ctx.beginPath(); ctx.ellipse(x,y,Math.max(0.1,rx),Math.max(0.1,ry),rot||0,0,6.2832); ctx.fill();
}

function paintStage(el, c, cos, opt){
  if (!el || !c) return;
  opt = opt || {};
  if (el._lw === undefined){ el._lw = el.width; el._lh = el.height; }
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = el._lw, H = el._lh, ctx = el.getContext("2d");
  if (el._dpr !== dpr){ el._dpr = dpr; el.width = W*dpr; el.height = H*dpr; }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);

  var R = c.rar, mini = !!opt.mini, scene = !!opt.scene && !(cos && cos.bg && BG[cos.bg]);
  var t = (opt.time != null) ? opt.time : (typeof performance !== "undefined" ? performance.now() : 0);
  var cx = W/2, podY = H*(mini ? 0.80 : 0.76), g, i;

  /* 배경 치장을 끼웠으면 그걸 깔고, 아니면 등급 색 띠(기본값)를 깐다.
     게임 안에서는 안 쓴다 — 게임은 자기 배경이 따로 있고, 거기까지 바뀌면 플레이가 안 보인다. */
  if (scene){ /* 로비: 뒤 장면(초원 그림)이 비치게 캔버스는 비워 둔다 */ }
  else if (cos && cos.bg && BG[cos.bg]){
    bgDraw(ctx, cos.bg, W, H, t/1000);
  } else {
    var bands = 6;
    for (i=0;i<bands;i++){
      ctx.fillStyle = shade(R.g1, Math.round(-i*(mini?5:9)));
      ctx.fillRect(0, Math.floor(H*i/bands), W, Math.ceil(H/bands)+1);
    }
  }
  /* 후광 없음. 캐릭터가 주인공이고 배경은 배경이다. */

  var s = (opt.scale || 1) * Math.min(W, H*0.8) / 92;
  var pw = Math.round(W*0.44), phh = mini ? 6 : 12;
  var px0 = Math.round(cx - pw/2), py0 = Math.round(podY);
  if (scene || opt.silhouette){   /* 잠긴 친구는 받침대 없이 그림자만 또렷하게 */
    ctx.fillStyle = "rgba(58,46,40,.22)";
    ctx.beginPath(); ctx.ellipse(cx, py0+4, pw*0.42, 9, 0, 0, Math.PI*2); ctx.fill();
  } else {
  ctx.fillStyle = "rgba(58,46,40,.18)"; ctx.fillRect(px0-6, py0+phh, pw+12, 5);
  ctx.fillStyle = shade(R.color, 34); ctx.fillRect(px0, py0, pw, 5);
  ctx.fillStyle = R.color;            ctx.fillRect(px0, py0+5, pw, phh-5);
  ctx.fillStyle = shade(R.color,-34); ctx.fillRect(px0, py0+phh-3, pw, 3);
  ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(px0+4, py0+1, Math.round(pw*0.3), 2);
  ctx.strokeStyle = "rgba(58,46,40,.55)"; ctx.lineWidth = 2;
  ctx.strokeRect(px0+1, py0+1, pw-2, phh-2);
  }

  var charY = py0 - 20*s + 2;
  if (!mini && !scene && opt.reflect !== false){
    ctx.save();
    /* 본체가 벡터가 되면서 반사가 또렷해졌다 — 받침대 아래에 얼굴이 하나 더
       떠 있는 것처럼 보였다. 더 눌러 찍고 더 흐리게. 윤곽이 아니라 기척이어야 한다. */
    ctx.beginPath(); ctx.rect(0, py0+phh, W, H-py0-phh); ctx.clip();
    ctx.globalAlpha = 0.10;
    ctx.filter = "blur(1.4px)";
    ctx.translate(cx, py0+phh); ctx.scale(1,-0.32); ctx.translate(0, charY - py0);
    drawChar(ctx, c, cos, { scale:s, shadow:false, sparkle:false, time:t });
    ctx.restore();
  }
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(charY));
  var bob = opt.float !== false ? (Math.sin(t*0.0016) > 0 ? 1 : 0) : 0;
  drawChar(ctx, c, cos, { scale:s, shadow:false, bob:bob, time:t,
                          silhouette:opt.silhouette, sparkle:opt.sparkle !== false && !mini });
  ctx.restore();

  if (scene) return;
  g = ctx.createRadialGradient(cx, H*0.5, Math.min(W,H)*0.3, cx, H*0.5, Math.max(W,H)*0.7);
  g.addColorStop(0,"rgba(40,30,25,0)"); g.addColorStop(1,"rgba(40,30,25,.24)");
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
}

function freshEye(id){ return { hat:"none", eye:id, neck:"none", back:"none", fx:"none", bg:"none" }; }
/* 코스튬 미리보기 — 해당 아이템이 있는 행만 잘라 확대 */
function paintCostume(el, slot, id){
  if (el._lw === undefined){ el._lw = el.width; el._lh = el.height; }
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = el._lw, h = el._lh, ctx = el.getContext("2d");
  if (el._dpr !== dpr){ el._dpr = dpr; el.width=w*dpr; el.height=h*dpr; }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  if (id === "none"){
    ctx.setLineDash([4,4]); ctx.strokeStyle="rgba(58,46,40,.42)"; ctx.lineWidth=2.4;
    ctx.strokeRect(w*0.24, h*0.24, w*0.52, h*0.52); ctx.setLineDash([]);
    return;
  }
  /* 배경 — 칸을 통째로 그 배경으로 채워서 보여 준다 */
  if (slot === "bg"){
    var bf = BG[id]; if (!bf) return;
    var rad = 8;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rad,0);
    ctx.arcTo(w,0,w,h,rad); ctx.arcTo(w,h,0,h,rad);
    ctx.arcTo(0,h,0,0,rad); ctx.arcTo(0,0,w,0,rad);
    ctx.closePath(); ctx.clip();
    bgDraw(ctx, id, w, h, (typeof performance !== "undefined" ? performance.now() : 0)/1000);
    ctx.restore();
    return;
  }
  /* 효과는 스프라이트가 없다 — 칸 안에서 실제로 움직이는 미리보기를 그린다.
     빈 칸에 입자만 흩어 놓으면 뭘 보는 건지 모르니 회색 실루엣을 같이 깐다. */
  if (slot === "fx"){
    var f = FX[id]; if (!f) return;
    ctx.save(); ctx.translate(w/2, h/2 + 7); ctx.scale(w/74, w/74);
    ctx.fillStyle = "rgba(90,78,70,.16)";
    ctx.beginPath(); ctx.arc(0,-13,12,0,6.2832); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9,-4); ctx.quadraticCurveTo(-11,17,0,17);
    ctx.quadraticCurveTo(11,17,9,-4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-8,-21,4.5,0,6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(8,-21,4.5,0,6.2832); ctx.fill();
    paintFx(ctx, id, (typeof performance !== "undefined" ? performance.now() : 0)/1000);
    ctx.restore();
    return;
  }
  /* 표정은 혼자 그리면 뭔지 모르니 강아지 얼굴에 씌워 보여 준다 */
  if (slot === "eye" && EV[id] && sprOf(BY_ID.dog)){
    var fc = freshEye(id), fk = w/40;
    ctx.save(); ctx.translate(w/2, h/2 + 11*fk); ctx.scale(fk, fk);
    drawChar(ctx, BY_ID.dog, fc, { shadow:false }); ctx.restore();
    return;
  }
  /* 일러스트 치장은 칸 가운데에 비율 그대로 */
  var ci = csImg("cs_"+slot+"_"+id);
  if (ci){
    var kk = Math.min(w*0.78/ci.naturalWidth, h*0.78/ci.naturalHeight), cw2 = ci.naturalWidth*kk, ch2 = ci.naturalHeight*kk;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(ci, (w-cw2)/2, (h-ch2)/2, cw2, ch2); ctx.restore();
    return;
  }
  /* 벡터 치장은 칸 가운데에 키워서 보여 준다 */
  var vf = CV[slot] && CV[slot][id];
  if (vf){
    var box = { hat:[0,-26,0.0], eye:[0,-9,0.0], neck:[0,13,0.0], back:[0,8,0.0] }[slot] || [0,0,0];
    ctx.save();
    ctx.translate(w/2, h/2);
    var sc2 = Math.min(w, h) / 62;
    ctx.scale(sc2, sc2);
    ctx.translate(-box[0], -box[1]);
    vf(ctx, (typeof performance !== "undefined" ? performance.now() : 0)/1000);
    ctx.restore();
    return;
  }
}

/* 캐릭터 능력 — 게임 4종 모두에 똑같이 적용된다. 등급이 높을수록 세다.
   coin·exp: 보상 배율 / shield: 처음 n번 부딪혀도 하트 안 줄어듦 / revive: 쓰러지면 하트 n개로 다시
   fRate: 피버 게이지 차는 속도 / fStart: 시작할 때 게이지 / fTime: 피버 시간 더하기(초) / fMul: 피버 점수 배율 / inv: 부딪힌 뒤 무적 시간 배율 */
var ABIL = {
  rat:    { t:"알뜰살뜰", d:"코인 +20%",                         fx:{ coin:1.2 } },
  ox:     { t:"든든한 뿔", d:"처음 한 번 부딪혀도 하트가 안 줄어요", fx:{ shield:1 } },
  horse:  { t:"질주 본능", d:"피버 게이지가 2배 빨리 차요",         fx:{ fRate:2 } },
  sheep:  { t:"포근한 털", d:"경험치 +30%",                       fx:{ exp:1.3 } },
  chicken:{ t:"아침 기상", d:"3단계까지 점수 +25% · 피버 게이지 40%로 시작해요", fx:{ fStart:0.4, early:1.25 } },
  pig:    { t:"느긋한 낮잠", d:"피버 시간 +2초",                   fx:{ fTime:2 } },
  tiger:  { t:"맹수의 포효", d:"피버 때 점수 ×3",                  fx:{ fMul:3 } },
  snake:  { t:"유연한 몸", d:"부딪힌 뒤 무적 시간 3배 · 3·5단계에서 하트 1개 회복", fx:{ inv:3, heal:[2,4] } },
  monkey: { t:"재주꾼", d:"코인 +40%",                            fx:{ coin:1.4 } },
  rabbit: { t:"날쌘 귀", d:"처음 두 번 부딪혀도 하트가 안 줄어요",     fx:{ shield:2 } },
  dog:    { t:"끈기", d:"쓰러지면 한 번 하트 1개로 다시 일어나요",     fx:{ revive:1 } },
  dragon: { t:"용의 기운", d:"피버 때 점수 ×3 · 게이지 30% 빨리 · 보호막 1번", fx:{ fMul:3, fRate:1.3, shield:1 } }
};
global.Chars = {
  RARITY:RARITY, CHARS:CHARS, byId:function(id){ return BY_ID[id] || CHARS[0]; },
  SLOTS:SLOTS, COSTUMES:COSTUMES, ABIL:ABIL,
  abil:function(id){ return ABIL[id] || { t:"", d:"", fx:{} }; },
  /* hand 슬롯은 v4에서 제거했다. 예전 세이브에 남아 있어도 그리는 쪽에서 무시한다. */
  freshCos:function(){ return { hat:"none", eye:"none", neck:"none", back:"none", fx:"none", bg:"none" }; },
  drawChar:drawChar, paint:paint, paintStage:paintStage, paintCostume:paintCostume,
  roll:function(){
    var r = Math.random()*100, acc = 0, want = "N", k;
    for (k in RARITY){ acc += RARITY[k].odds; if (r < acc){ want = k; break; } }
    var pool = CHARS.filter(function(c){ return c.r === want; });
    if (!pool.length) pool = CHARS;
    return pool[Math.floor(Math.random()*pool.length)];
  }
};
})(window);


