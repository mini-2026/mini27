#!/usr/bin/env python3
"""미니27 밸런스 봇. 배포 파일은 고치지 않고, 테스트할 때만 응답에 훅을 붙인다.

  python3 test/bot.py                              게임 4종 × 실력 4단계
  python3 test/bot.py --games mujjil --n 60        무찔무찔만 (무기별 표도 나옴)
  python3 test/bot.py --chars all --skills mid     캐릭터별 비교
  python3 test/bot.py --seed 7 --out a.json        같은 운으로 고치기 전후 비교
  python3 test/bot.py --base a.json                저장해 둔 결과와 나란히 비교

실력: rand=아무렇게나 누르기, low=초보, mid=보통, high=고수, max=실수 없는 기계(깰 수 있는 판인지 확인용).
사람을 흉내 낸 값이라 점수 자체보다 '전후 차이'와 '게임끼리 차이'를 본다.
준비: pip install playwright (크로미움은 playwright가 찾는 것을 쓴다)"""
import argparse, functools, http.server, json, os, statistics as st, sys, threading, time
from collections import Counter, defaultdict
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ap = argparse.ArgumentParser()
ap.add_argument('--dir', default=os.path.join(ROOT, 'android/assets'))
ap.add_argument('--games', default='mujjil,meogeo,neomeo,dalyeo')
ap.add_argument('--skills', default='rand,low,mid,high')
ap.add_argument('--chars', default='rat', help='쉼표로 여러 개, all=12종')
ap.add_argument('--lv', type=int, default=1, help='캐릭터 레벨')
ap.add_argument('--n', type=int, default=40, help='조합마다 몇 판')
ap.add_argument('--max', type=int, default=1200, help='한 판 최대 시간(초)')
ap.add_argument('--seed', type=int, default=1, help='같은 값이면 같은 운')
ap.add_argument('--out', default='')
ap.add_argument('--base', default='')

NAME = {'mujjil': '무찔무찔', 'meogeo': '받아받아', 'neomeo': '폴짝폴짝', 'dalyeo': '달려달려'}
SKN = {'rand': '막누름', 'low': '초보', 'mid': '보통', 'high': '고수', 'max': '기계'}
CHARS = 'rat,ox,tiger,rabbit,dragon,snake,horse,sheep,monkey,chicken,dog,pig'

HOOK = r"""
window.__T=(function(){
/* jit 누르는 시각 오차(초) · think 다시 판단하는 간격 · gap 연속으로 누를 수 있는 간격
   hor 앞을 내다보는 시간 · per 위치를 잘못 보는 정도(px) · foc 한 번에 신경 쓸 수 있는 개수 · lapse 1초에 한눈팔 확률 · conf 화면이 돌 때 헷갈릴 확률 */
var SK={ low:{jit:.07,think:.28,gap:.30,hor:.8,per:12,foc:1,lapse:.08,conf:.35},
         mid:{jit:.04,think:.15,gap:.20,hor:1.1,per:6,foc:2,lapse:.03,conf:.15},
         high:{jit:.02,think:.07,gap:.12,hor:1.4,per:3,foc:4,lapse:.008,conf:.04},
         max:{jit:0,think:.03,gap:.05,hor:1.6,per:0,foc:9,lapse:0,conf:0} };
var C=window.__C, now=0, seed=1;
function rng(){ seed|=0; seed=seed+0x6D2B79F5|0; var t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
var bs=1;   /* 봇의 실수는 게임의 운과 따로 뽑는다 — 게임 값을 바꿔도 봇의 손은 그대로 */
function br(){ bs|=0; bs=bs+0x6D2B79F5|0; var t=Math.imul(bs^bs>>>15,1|bs); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
function N(){ return Math.sqrt(-2*Math.log(1-br()))*Math.cos(6.2832*br()); }
function sees(o,k){ if (o.__e==null) o.__e=N(); return o.__e*k.per; }
function stg(c){ return c.stages[Math.min(G.stageIdx,c.stages.length-1)]; }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }

/* 좌우로만 가는 게임: t1초 뒤, t2초 뒤에 방향을 바꾸면 어디에 있는지 */
function path(x,d,v,lo,hi,t1,t2,n,dt,wrap){
  var out=[], t=0, a=t1, b=t2;
  for (var i=0;i<n;i++){
    if (t>=a){ d=-d; a=1e9; } if (t>=b){ d=-d; b=1e9; }
    x+=d*v*dt; if (wrap){ if (x<-18) x=498; if (x>498) x=-18; } else { if (x<lo){x=lo;d=1;} if (x>hi){x=hi;d=-1;} }
    out.push(x); t+=dt;
  }
  return out;
}
/* 여러 '언제 누를지' 가운데 점수가 가장 좋은 것. 같으면 안 누르는 쪽, 늦게 누르는 쪽 */
function plan(cost,hor,two){
  var best=[1e9,1e9], bc=cost(1e9,1e9), t1, t2, c;
  for (t1=0;t1<hor;t1+=.07){
    c=cost(t1,1e9)+.02; if (c<=bc-1e-6 || (best[0]<1e8 && c<=bc)){ bc=c; best=[t1,1e9]; }
    if (two) for (t2=t1+.14;t2<hor;t2+=.14){ c=cost(t1,t2)+.04; if (c<bc-1e-6){ bc=c; best=[t1,t2]; } }
  }
  return best[0];
}
var P={
  dalyeo:function(g,k){
    var s=stg(C.DD), v=M.v||s.st, sp=M.sp||s.sp[0], dt=.04, n=Math.ceil((k.hor+.3)/dt);
    var see=150+(Math.abs(Math.cos(g.ang))>.7?FH/2:240);   /* 화면이 옆으로 돌면 앞이 덜 보인다 */
    var L=g.obs.filter(function(o){ return o.y<g.py+29 && g.py-o.y<see; }).sort(function(a,b){return b.y-a.y;}).slice(0,Math.min(2,k.foc));
    if (!L.length) return 1e9;
    return plan(function(a,b){
      var p=path(g.px,g.steer,v,34,326,a,b,n,dt), c=0;
      L.forEach(function(o,j){
        var e=sees(o,k), lo=o.hx-o.hw/2+17, hi=o.hx+o.hw/2-17, dy=g.py-o.y, w=j?.5:1, near=1e9;
        for (var i=0;i<n;i++){ var y=dy-sp*(i+1)*dt; if (Math.abs(y)<29){ var x=p[i]-e; if (x<lo) c+=w*(1+(lo-x)/40); else if (x>hi) c+=w*(1+(x-hi)/40); near=Math.min(near,Math.abs(x-o.hx)); } }
        if (near<1e9) c+=w*near/300;
      });
      return c;
    },k.hor,true);
  },
  meogeo:function(g,k){
    if (g.banner>.55) return 1e9;
    var s=stg(C.EA), v=M.v||s.mv, dt=.05, n=Math.ceil(k.hor/dt)+1, L=[];
    g.items.forEach(function(it){
      if (it.hit) return; var ta=(C.EA.MY-it.y)/it.v, hw=20/it.v; if (ta<-hw||ta>k.hor) return;
      var fl=g.flip>0?ta<g.flipT:(g.warnT>0&&ta>g.warnT), bad=fl?!it.bad:it.bad, val=-1;
      if (bad) val=5; else if (s.order&&g.order&&!it.bad&&it.def.k!==g.order.k) val=s.orderHurt?5:.3;
      else if (it.bad) val=-1.3; else if (s.order&&g.order) val=-1.6;
      var x=s.sway?clamp(it.x0+Math.sin((it.t+Math.max(0,ta))*2.1)*s.sway,28,452):it.x;
      L.push([x+sees(it,k),Math.max(0,ta-hw),Math.max(0,ta+hw),val,ta]);
    });
    L.sort(function(a,b){return a[4]-b[4];}); L=L.slice(0,k.foc+1);
    if (!L.length) return 1e9;
    return plan(function(a,b){
      var p=path(g.px,g.dir,v,34,446,a,b,n,dt), c=0;
      L.forEach(function(q){ var hit=false, r=q[3]>0?34:24;
        for (var i=Math.floor(q[1]/dt);i<=Math.min(n-1,Math.ceil(q[2]/dt));i++) if (Math.abs(p[i]-q[0])<r){ hit=true; break; }
        if (hit) c+=q[3]*(1-q[4]*.2); });
      return c;
    },k.hor,true);
  },
  neomeo:function(g,k){
    var sp=M.sp||258, GR=1800, dt=.02, land=0, y0=C.NN.GY-g.y;
    if (!g.onGround){ var u=-g.vy; land=(u+Math.sqrt(Math.max(0,u*u+2*GR*y0)))/GR; if (land>.13+k.think) return 1e9; }
    var F=g.foes.filter(function(f){ return !(f.dead>0) && f.x>g.x-40 && f.x<g.x+400+f.w/2; })   /* 화면에 보이는 만큼만 */
     .sort(function(a,b){return a.x-b.x;}).slice(0,k.foc+1);
    if (!F.length) return 1e9;
    var W=k===SK.low?.3:1;
    var t=plan(function(tj){
      var y=y0, vy=-g.vy, x=0, c=0, tt=0, air=!g.onGround, j=false, seen={}, landed=0;
      if (tj<land) tj=land;
      while (tt<k.hor+.75){
        if (!j&&tt>=tj&&!air){ vy=640; air=true; j=true; }
        if (air){ vy-=GR*dt; y+=vy*dt; if (y<=0){ y=0; vy=0; air=false; if (j){ landed=tt; } } }
        x+=sp*dt; tt+=dt;
        if (landed && tt>landed+.35) break;
        for (var i=0;i<F.length;i++){ var f=F[i]; if (seen[i]) continue;
          var K=C.NN.KIND[f.k], fx=f.x+f.vx*tt-g.x+sees(f,k)*.5, h=f.k==="mole"?36:f.h, fy=0;
          if (f.k==="hop") fy=Math.sin(((f.t+tt)%1.5)/1.5*Math.PI)*60;
          if (Math.abs(fx-x)>=f.w/2+15 || y>=fy+h || y+38<=fy) continue;
          if (K.stomp && vy<0 && y>fy+h*.38){ seen[i]=1; c-=(f.k==="step"?1.5:W); y=fy+h; vy=665; air=true; }
          else { seen[i]=1; c+=f.k==="step"?1:landed?3:5; }
        }
      }
      return c;
    },k.hor,false);
    if (!g.onGround){ if (t>land+.05) return 1e9; return Math.max(0,land-.07); }
    return t;
  },
  mujjil:function(g,k){
    if (g.banner>.55) return 1e9;
    var w=g.wp, R=w.type==="shot"?480:w.range+g.up.range, D=w.dmg+g.up.dmg, CD=Math.max(.1,w.cd*g.up.cdMul), v=M.v||118;
    var s=stg(C.MJ), dt=.06, n=Math.ceil(Math.max(1,k.hor)/dt), F=g.foes.filter(function(f){ return !(f.dead>0); }).sort(function(a,b){return Math.abs(a.x-g.px)-Math.abs(b.x-g.px);}).slice(0,k.foc).map(function(f){
      return {x:f.air>0?f.bx:f.x+sees(f,k)*.5, hp:f.hp, v:f.v, off:(f.ph<2?(f.ph?.1:.6):0)+(f.air>0?f.air:0)+(f.stun||0)}; });
    var B=g.boss&&!(g.boss.dead>0)?g.boss:null;
    if (!F.length&&!B) return 1e9;
    return plan(function(a,b){
      var L=F.map(function(f){return {x:f.x,hp:f.hp};}), p=path(g.px,g.face,v,46,434,a,b,n,dt,s.wrap), cd=g.cd, d=g.face, c=0, t=0, inv=g.inv;
      var bx=B?B.x:0, wd=B?B.wind:0, at=B?B.atk:0;
      for (var i=0;i<n;i++){
        var px=p[i], q=i?px-p[i-1]:0; if (i&&q) d=(Math.abs(q)>200?-q:q)>0?1:-1; else if (t>=a) d=-g.face;
        cd-=dt; inv-=dt; var hitAny=false, dis=1-t*.25;
        for (var j=0;j<L.length;j++){ var f=L[j]; if (f.hp<=0||t<F[j].off) continue;
          f.x+=(px>f.x?1:-1)*F[j].v*dt; var r=f.x-px;
          if (cd<=0&&Math.abs(r)<R&&(w.both||r*d>0||Math.abs(r)<=26&&w.type!=="shot")&&!(hitAny&&w.type==="shot"&&!w.pierce)){ f.hp-=D; hitAny=true; c-=(f.hp<=0?1:.3)*dis; if (f.hp<=0) continue; }
          if (Math.abs(r)<26&&inv<=0){ c+=5*dis; inv=1.7; }
          else if (Math.abs(r)<50) c+=.05; }
        if (B){ var rb=bx-px; if (!(wd>0)) bx+=(rb<0?1:-1)*B.v*dt;
          if (cd<=0&&Math.abs(rb)<R+20&&(w.both||rb*d>0||Math.abs(rb)<=26)){ hitAny=true; c-=.35*dis; }
          at-=dt; if (wd>0){ wd-=dt; if (wd<=0){ at=1.9; if (Math.abs(rb)<52&&inv<=0){ c+=5; inv=1.7; } } } else if (Math.abs(rb)<70&&at<=0) wd=.6; }
        if (hitAny) cd=CD; t+=dt;
      }
      return c;
    },Math.max(1,k.hor),true);
  }
};
/* 강화 카드: 초보는 아무거나, 나머지는 하트 → 공격력·속도 순 */
function card(g,sk){
  var v={dmg:g.wp.id==="dagger"?6:4,speed:4.5,range:3,walk:1,heal:g.hearts<2?9:5,shield:g.hearts<2?8:4.4,push:3.2,ice:3.8,dbl:2.5}, b=0;
  if (sk==="low"||sk==="rand") b=Math.floor(br()*g.cards.length);
  else g.cards.forEach(function(c,i){ if (v[c.id]>v[g.cards[b].id]) b=i; });
  g.cursor=b; g.tap();
}
var M={};
function play(o){
  var rp=performance.now, ra=window.requestAnimationFrame, rr=Math.random;
  now=1000; seed=o.seed*7919+13; bs=o.seed*104729+7;
  performance.now=function(){return now;}; window.requestAnimationFrame=function(){return 1;}; Math.random=rng;
  try{
    ensureMissions(); S.missions.items.forEach(function(m){ m.done=true; });
    S.active=o.ch; S.owned[o.ch]=true; S.lv[o.ch]={lv:o.lv,exp:0}; S.best={}; S.seen[o.game]=true; S.coins=0; S.stats.plays=1;
    startGame(o.game); M={};
    var g=G, k=SK[o.sk], nextThink=0, tapT=1e9, lastTap=-9, frz=0, T=0, dt=1/60, r={}, hit={}, hurt=g.hurt, bounced=false;
    if (o.game==="neomeo") g.hurt=function(){   /* 무엇에 걸렸는지: 밟고 튀어 오른 뒤 / 그냥 */
      if (g.inv<=0&&!(g.feverT>0)){ var h=bounced?"bounce":"plain"; hit[h]=(hit[h]||0)+1; } hurt.call(g); };
    while (T<o.max && G===g && !g.over){
      T+=dt; now+=1000/60;
      var ox=g.px, oy=g.py, wx=g.x, sc=g.score;
      if (g.choosing){ if (g.chooseT>.8){ var id=g.cards.length; card(g,o.sk); } }
      else if (o.sk==="rand"){ if (br()<dt/.5) g.tap(); }
      else {
        if (br()<k.lapse*dt) frz=T+.6;
        if (T>=nextThink && T>=frz){
          nextThink=T+k.think;
          var t=P[o.game](g,k);
          tapT=t<=k.think+.02 ? T+Math.max(0,t+N()*k.jit) : 1e9;
          if (o.game==="dalyeo" && Math.abs(Math.atan2(Math.sin(g.angTo-g.ang),Math.cos(g.angTo-g.ang)))>.2 && br()<k.conf) tapT=1e9;
        }
        if (T>=tapT && T-lastTap>=k.gap){ g.tap(); lastTap=T; tapT=1e9; }
      }
      var cb=g.combo; frame(now);
      if (G!==g) break;
      if (o.game==="neomeo"){ if (g.combo>cb) bounced=T; else if (bounced&&g.onGround&&T-bounced>.3){ if (!g.__l) g.__l=T; if (T-g.__l>.15){ bounced=false; g.__l=0; } } else g.__l=0; }
      if (g.px!=null&&Math.abs(g.px-ox)>.2&&Math.abs(g.px-ox)<20) M.v=Math.abs(g.px-ox)/dt;
      if (g.py!=null&&g.key==="dalyeo") M.sp=(oy-g.py)/dt;
      if (g.x!=null&&g.x>wx) M.sp=(g.x-wx)/dt;
    }
    r={game:o.game,sk:o.sk,ch:o.ch,seed:o.seed,over:g.over,score:Math.floor(g.score),stage:g.stageIdx+1,time:Math.round(T),combo:g.bestCombo,fever:g.feverN,wp:g.wp?g.wp.id:"",hit:hit};
    if (!g.over) g.over=true;
    for (var i=0;i<200&&G===g;i++){ now+=1000/60; frame(now); }   /* 진짜 결과 처리(finish)까지 돌려 코인을 받는다 */
    r.coins=S.coins; r.medal=medalOf(o.game);
    return r;
  } finally { performance.now=rp; window.requestAnimationFrame=ra; Math.random=rr; }
}
Object.keys(Snd).forEach(function(x){ if (typeof Snd[x]==="function") Snd[x]=function(){}; });
return {play:play, medal:MEDAL, state:function(){ return G?G.key+" "+(G.stageIdx+1)+"단계 하트"+G.hearts+" 점수"+Math.floor(G.score):"none"; }};
})();
"""


def patch(path, reps):
    s = open(path, encoding='utf-8-sig').read()
    for a, b in reps:
        assert s.count(a) == 1, f'{os.path.basename(path)}에서 훅 자리를 못 찾았어요: {a!r} ({s.count(a)}곳)'
        s = s.replace(a, b)
    return s


def with_hook(s):
    i = s.rstrip().rfind('})();')
    assert i > 0, 'app.js 끝의 })(); 를 못 찾았어요'
    return s[:i] + HOOK + s[i:]


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def run(A):
    app = with_hook(patch(os.path.join(A.dir, 'app.js'), [('function render(){', 'function render(){ if (window.__T) return;')]))
    games = patch(os.path.join(A.dir, 'games.js'), [('global.Games = {', 'global.__C={DD:DD,NN:NN,EA:EA,MJ:MJ};\nglobal.Games = {')])
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=A.dir))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    js = lambda body: (lambda r: r.fulfill(status=200, content_type='application/javascript; charset=utf-8', body=body))
    chars = (CHARS if A.chars == 'all' else A.chars).split(',')
    jobs = [dict(game=g, sk=s, ch=c, lv=A.lv, seed=A.seed * 1000 + i, max=A.max)
            for g in A.games.split(',') for s in A.skills.split(',') for c in chars for i in range(A.n)]
    res, errs, t0 = [], [], time.time()
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 390, 'height': 844}, bypass_csp=True, service_workers='block')
        pg.route('**/app.js*', js(app))
        pg.route('**/games.js*', js(games))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html')
        pg.wait_for_function('window.__T')
        medal = pg.evaluate('__T.medal')
        for i, o in enumerate(jobs):
            res.append(pg.evaluate('o=>__T.play(o)', o))
            if i % 100 == 0:
                print(f'{i}/{len(jobs)} {time.time() - t0:.0f}초', file=sys.stderr, flush=True)
        b.close()
    srv.shutdown()
    return dict(res=res, errs=errs, medal=medal)


pct = lambda xs: f'{100 * sum(xs) / len(xs):.0f}%'
med = lambda xs: int(st.median(xs))
cpm = lambda rs: 60 * sum(r['coins'] for r in rs) / max(1, sum(r['time'] for r in rs))


def group(res, *ks):
    g = defaultdict(list)
    for r in res: g[tuple(r[k] for k in ks)].append(r)
    return g


def report(D, base=None):
    res = D['res']; B = group(base['res'], 'game', 'sk') if base else {}
    G = group(res, 'game', 'sk')
    print('\n| 게임 | 실력 | 점수(중간)' + (' | 전' if base else '') + ' | 단계 | 시간 | 동/은/금 달성 | 코인/판 | 코인/분 |')
    print('|---|---|---' + ('|---' if base else '') + '|---|---|---|---|---|')
    for (g, s), rs in G.items():
        m = '/'.join(pct([r['medal'] >= n for r in rs]) for n in (1, 2, 3))
        old = f" | {med([r['score'] for r in B[(g, s)]]):,}" if (g, s) in B else (' | -' if base else '')
        print(f"| {NAME[g]} | {SKN[s]} | {med([r['score'] for r in rs]):,}{old} | {med([r['stage'] for r in rs])} | {med([r['time'] for r in rs])}초 | {m} | {med([r['coins'] for r in rs])} | {cpm(rs):.0f} |")
    print('\n끝난 단계 분포 (6 이상은 무한 모드)')
    for (g, s), rs in G.items():
        c = Counter(min(6, r['stage']) for r in rs)
        print(f"  {NAME[g]} {SKN[s]}: " + ' '.join(f'{k}단계 {pct([min(6, r["stage"]) == k for r in rs])}' for k in sorted(c)))
    W = group([r for r in res if r['wp'] and r['sk'] != 'rand'], 'wp')
    if W:
        print('\n| 무기 | 판 | 점수(중간) | 단계 | 4단계(보스) 통과 |\n|---|---|---|---|---|')
        for (w,), rs in sorted(W.items(), key=lambda x: -med([r['score'] for r in x[1]])):
            print(f"| {w} | {len(rs)} | {med([r['score'] for r in rs]):,} | {med([r['stage'] for r in rs])} | {pct([r['stage'] > 4 for r in rs])} |")
    H = group(res, 'ch')
    if len(H) > 1:
        print('\n| 캐릭터 | ' + ' | '.join(NAME[g] for g in dict.fromkeys(r['game'] for r in res)) + ' | 코인/분 |')
        print('|---' * (len(set(r['game'] for r in res)) + 2) + '|')
        for (c,), rs in H.items():
            print(f'| {c} | ' + ' | '.join(f"{med([r['score'] for r in q]):,}" for q in group(rs, 'game').values()) + f' | {cpm(rs):.0f} |')
    for (s,), rs in group([r for r in res if r['hit']], 'sk').items():
        b, p = (sum(r['hit'].get(k, 0) for r in rs) for k in ('bounce', 'plain'))
        print(f"폴짝폴짝 {SKN[s]}: 걸린 {b + p}번 중 {b / (b + p):.0%}가 친구를 밟고 튀어 오른 직후")
    print('\n살펴볼 곳')
    out = []
    for g in dict.fromkeys(r['game'] for r in res):
        s = {k: med([r['score'] for r in G[(g, k)]]) for k in SKN if (g, k) in G}
        for a, b in (('rand', 'low'), ('low', 'mid'), ('mid', 'high')):
            if a in s and b in s and s[b] < s[a] * 1.3: out.append(f'{NAME[g]}: {SKN[b]}({s[b]:,})와 {SKN[a]}({s[a]:,}) 차이가 작아요 — 실력보다 운')
        # 메달 기준(app.js 주석): 동=초보 중간, 은=보통 중간, 금=고수 중간쯤
        for n, k in enumerate(('low', 'mid', 'high')):
            if (g, k) in G:
                p = sum(r['medal'] > n for r in G[(g, k)]) / len(G[(g, k)])
                if not .25 <= p <= .75: out.append(f"{NAME[g]}: {'동은금'[n]}메달({D['medal'][g][n]:,}점)을 {SKN[k]} 봇의 {p:.0%}가 달성 — 목표 25~75%")
        t = sum(not r['over'] for r in res if r['game'] == g)
        if t: out.append(f'{NAME[g]}: 제한 시간까지 안 끝난 판 {t}개')
    for k in SKN:
        c = {g: cpm(G[(g, k)]) for g in NAME if (g, k) in G}
        if k != 'rand' and len(c) > 1 and max(c.values()) > 2 * max(1, min(c.values())):
            a, b = max(c, key=c.get), min(c, key=c.get)
            out.append(f'코인/분({SKN[k]}): {NAME[a]} {c[a]:.0f} ↔ {NAME[b]} {c[b]:.0f} — 2배 넘게 차이')
    print('\n'.join('  - ' + x for x in out) or '  없음')
    print(f"\n페이지 오류 {len(D['errs'])}개", *D['errs'][:3])


if __name__ == '__main__':
    A = ap.parse_args()
    D = run(A)
    if A.out: json.dump(D, open(A.out, 'w'), ensure_ascii=False)
    report(D, json.load(open(A.base)) if A.base else None)
    sys.exit(1 if D['errs'] else 0)
