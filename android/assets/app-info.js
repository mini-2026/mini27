/* 버전 표시·정보 창 (모든 앱 공통 방식, 미니27용)
   - 왼쪽 아래 버전 글씨 → 누르면 정보 창
   - 저장소가 생기면 REPO만 채우면 새 버전 확인이 켜진다 (GitHub 공개 릴리스 정보만 읽고, 아무것도 보내지 않음) */
(function(){
  "use strict";
  var REPO = "mini-2026/mini27";
  var VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || "0.0.00";
  var INFO = window.APP_INFO || {};
  var NOTES = Array.isArray(INFO.notes) ? INFO.notes : [];
  var lastChk = 0, latest = null, checking = false, failed = false, btn = null, st = null, lay = null, gob = null, vp = null, cbb = null, urow = null, uhint = null;

  function n(v){ return String(v).replace(/^v/, "").split(".").map(function(x){ return parseInt(x, 10) || 0; }); }
  function newer(a, b){ var x = n(a), y = n(b), i; for (i = 0; i < Math.max(x.length, y.length); i++){ if ((x[i]||0) !== (y[i]||0)) return (x[i]||0) > (y[i]||0); } return false; }
  function hasNew(){ return !!latest && newer(latest, VERSION); }
  function mk(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function online(){ return !!REPO && location.protocol !== "file:" && (/\.github\.io$/.test(location.hostname) || location.hostname === "appassets.androidplatform.net"); }

  function status(){
    if (!online()) return "미리보기에서는 새 버전을 확인하지 않아요";
    if (checking) return "새 버전을 확인하는 중이에요…";
    if (hasNew()) return "새 버전(v" + latest + ")이 나왔어요";
    if (failed) return "새 버전을 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.";
    if (!latest) return "새 버전 확인을 눌러 주세요.";
    return "지금 쓰는 버전이 최신이에요.";
  }
  function paint(){
    if (btn){
      btn.textContent = "v" + VERSION.split(".").slice(0, 2).join("."); // 화면엔 앞 두 자리만, 전체 번호는 정보 창에
      btn.classList.toggle("new", hasNew());
      btn.setAttribute("aria-label", hasNew() ? "새 버전(v" + latest + ")이 나왔어요" : "버전 정보 v" + VERSION);
    }
    if (st) st.textContent = status();
    if (gob && urow){ if (hasNew()) { if (!gob.isConnected) urow.insertBefore(gob, urow.firstChild); } else gob.remove(); }
    if (uhint) uhint.hidden = !(hasNew() && inApp("updateInBrowser"));
    if (cbb){ cbb.disabled = checking; cbb.classList.toggle("spin", checking); }
    if (vp) vp.classList.toggle("up", hasNew());
  }
  function check(){
    if (!online() || checking) { paint(); return; }
    checking = true; failed = false; lastChk = Date.now(); paint();
    fetch("https://api.github.com/repos/" + REPO + "/releases/latest", { cache:"no-store", credentials:"omit", referrerPolicy:"no-referrer" })
      .then(function(r){ if (!r.ok) throw 0; return r.json(); })
      .then(function(j){ var t = j && typeof j.tag_name === "string" ? j.tag_name.replace(/^v/, "") : ""; if (/^\d+(\.\d+){0,3}$/.test(t)) latest = t; else throw 0; })
      .catch(function(){ failed = true; })
      .then(function(){ checking = false; paint(); });
  }
  /* 새 버전은 브라우저로 받는다 (앱 안에서 바로 설치하지 않음) */
  function getNew(){
    try{ if (window.Bridge && Bridge.isApp && Bridge.isApp()){ Bridge.updateInBrowser(); return; } }catch(e){}
    location.reload();
  }
  /* 백업: 앱은 휴대폰 '파일 저장' 창, 웹은 다운로드·파일 고르기 */
  function inApp(f){ try{ return !!(window.Bridge && Bridge.isApp && Bridge.isApp() && Bridge[f]); }catch(e){ return false; } }
  function saveBak(){
    var t = MiniSave.text(); close();
    if (inApp("saveBackup")){ Bridge.saveBackup(t); return; }
    var d = new Date(), p = function(x){ return (x < 10 ? "0" : "") + x; }, a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([t], { type:"application/json" }));
    a.download = "mini27-" + d.getFullYear() + p(d.getMonth()+1) + p(d.getDate()) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 10000);
  }
  function pickBak(){
    close();
    if (inApp("pickBackup")){ Bridge.pickBackup(); return; }
    var i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json";
    i.onchange = function(){
      var f = i.files && i.files[0]; if (!f) return;
      if (f.size > MiniSave.max * 3){ MiniSave.load(""); return; }
      var r = new FileReader(); r.onload = function(){ MiniSave.load(String(r.result)); }; r.onerror = function(){ MiniSave.load(""); }; r.readAsText(f);
    };
    i.click();
  }
  window.onBackupText = function(t){ MiniSave.load(t); };
  window.onBackupSaved = function(ok){ if (window.miniToast) miniToast(ok ? "백업을 저장했어요" : "백업을 저장하지 못했어요. 다시 해 주세요"); };
  function close(){ if (lay){ lay.remove(); lay = null; st = null; gob = null; vp = null; cbb = null; urow = null; uhint = null; } }
  function open(){
    close();
    if (typeof window.onInfoOpen === "function") window.onInfoOpen();
    // 정보 창 — 모든 앱 같은 카드 묶음(12/13): 상태 → 업데이트 내용 → 개인정보
    lay = mk("div", "aiLay");
    lay.addEventListener("click", function(e){ if (e.target === lay) close(); });
    var box = mk("div", "aiBox ai-sheet"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "앱 정보");
    var x = mk("button", "aiX", "✕"); x.type = "button"; x.setAttribute("aria-label", "닫기"); x.onclick = close;
    var hd = mk("h3", "ai-h"); hd.appendChild(document.createTextNode("미니27 ")); vp = mk("span", "ai-v", "v" + VERSION); hd.appendChild(vp);
    box.appendChild(mk("div", "ai-grab")); box.appendChild(x); box.appendChild(hd);
    var c1 = mk("div", "ai-card"); st = mk("p", "ai-st"); st.setAttribute("aria-live", "polite"); c1.appendChild(st);
    var row = mk("div", "ai-row ai-upd"); urow = row;
    var go = mk("button", "btn main", "업데이트"); go.type = "button"; gob = go; go.onclick = getNew;
    /* '새 버전 확인'은 동그란 아이콘 버튼(모든 앱 같게, 12/13 시안 3번) */
    var cb = mk("button", "btn ai-chk"); cb.type = "button"; cb.setAttribute("aria-label", "새 버전 확인"); cb.title = "새 버전 확인"; cb.onclick = function(){ check(); };
    var NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true");
    ["M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4", "M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"].forEach(function(d){ var pa = document.createElementNS(NS, "path"); pa.setAttribute("d", d); sv.appendChild(pa); });
    cb.appendChild(sv); cbb = cb; row.appendChild(cb); c1.appendChild(row);
    uhint = mk("p", null, "받은 파일을 열어 설치하면 돼요. 게임 기록은 그대로 남아요."); uhint.hidden = true; c1.appendChild(uhint);
    box.appendChild(c1);
    // 내 기록 백업 (모든 앱 같은 자리: 상태 아래)
    if (window.MiniSave) {
      var cb2 = mk("div", "ai-card"); cb2.appendChild(mk("p", "ai-t", "내 기록 백업"));
      cb2.appendChild(mk("p", "bakTxt", "앱을 지우거나 휴대폰을 바꾸기 전에 저장해 두세요."));
      var br = mk("div", "ai-row"), b1 = mk("button", "btn", "백업 파일로 저장"), b2 = mk("button", "btn", "백업 불러오기");
      b1.type = b2.type = "button"; b1.onclick = saveBak; b2.onclick = pickBak;
      br.appendChild(b1); br.appendChild(b2); cb2.appendChild(br); box.appendChild(cb2);
    }
    // 화면: 밝기·글자 크기 (모든 게임 같은 칸, 백업 아래, 12/21)
    var GV = window.APP_VIEW;
    if (GV) {
      var cv = mk('div', 'ai-card'); cv.id = 'vw'; box.appendChild(cv);
      var paintV = function () {
        cv.textContent = ''; cv.appendChild(mk('p', 'ai-t', '화면'));
        var cur = GV.get();
        GV.rows.forEach(function (rw) {
          var r = mk('div', 'vrow'); r.appendChild(mk('span', null, rw[1]));
          rw[2].forEach(function (o) {
            var on = String(cur[rw[0]]) === String(o[0]), b = mk('button', 'vc', o[1]); b.type = 'button';
            b.setAttribute('aria-pressed', String(on)); b.setAttribute('data-vk', rw[0]); b.setAttribute('data-vv', String(o[0]));
            b.onclick = function () { GV.set(rw[0], String(o[0])); paintV(); };
            r.appendChild(b);
          });
          cv.appendChild(r);
        });
      };
      paintV();
    }
    var c3 = mk("div", "ai-card"); c3.appendChild(mk("p", "ai-t", "업데이트 내용"));
    var olds = null;
    NOTES.forEach(function(r, i){
      var s = mk("div", "note");
      var hb = mk("b", null, "v" + r[0]); hb.appendChild(mk("span", "ai-d", r[1])); s.appendChild(hb);
      var ul = mk("ul"); r[2].forEach(function(t){ ul.appendChild(mk("li", null, t)); });
      s.appendChild(ul);
      if (i < 3) { c3.appendChild(s); return; }
      // 최근 3개만 펼치고, 나머지는 '지난 업데이트 보기'로 접어 둬요 (개인정보가 너무 멀어지지 않게)
      if (!olds) { olds = document.createElement("details"); olds.className = "olds";
        olds.appendChild(mk("summary", null, "지난 업데이트 보기 (" + (NOTES.length - 3) + "개)")); c3.appendChild(olds); }
      olds.appendChild(s);
    });
    box.appendChild(c3);
    var c4 = mk("div", "ai-card"); c4.appendChild(mk("p", "ai-t", "개인정보"));
    var pv = mk("button", "btn", "개인정보처리방침 보기"); pv.type = "button";
    pv.onclick = function(){ close(); if (typeof window.showDoc === "function") window.showDoc("privacy"); };
    var pr = mk("div", "ai-row"); pr.appendChild(pv); c4.appendChild(pr);
    var pg = mk("p", null, "다운로드 페이지: https://" + REPO.split("/")[0] + ".github.io/" + REPO.split("/")[1] + "/"); pg.style.userSelect = "text"; c4.appendChild(pg);
    box.appendChild(c4);
    lay.appendChild(box); document.body.appendChild(lay);
    paint(); x.focus();
  }

  btn = mk("button", null); btn.id = "ver"; btn.type = "button"; btn.onclick = open;
  document.body.appendChild(btn);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") close(); });
  var sv = document.getElementById("setVer"); if (sv) sv.textContent = VERSION;
  paint();
  if (online()) check();
  /* 다시 볼 때는 30분에 한 번만 확인 (GitHub 확인 횟수 제한 1시간 60번) */
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState !== "visible" || Date.now() - lastChk < 30 * 60e3) return;
    check();
  });
  window.MiniInfo = { close:close, isOpen:function(){ return !!lay; }, version:VERSION };
})();

/* ── 화면: 밝기(보통·조금 어둡게)·글자 크기 (게임 공통, 이 기기에만 저장, 12/21). 게임 그림 색은 그대로 ── */
(function () {
  var K = 'view:' + ((window.APP_INFO && window.APP_INFO.repo) || 'game');
  var v = { dim: 0, size: 1 }, orig = null;
  try { var o = JSON.parse(localStorage.getItem(K) || '{}'); if (o && o.dim === 1) v.dim = 1; if (o && [1, 1.1, 1.2].indexOf(o.size) >= 0) v.size = o.size; } catch (e) { /* 무시 */ }
  function scan() {
    orig = [];
    var walk = function (rules) { for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (r.cssRules && !r.style) walk(r.cssRules); else if (r.style && /px$/.test(r.style.fontSize || '') && (r.selectorText || '').indexOf('#ver') < 0) orig.push([r.style, parseFloat(r.style.fontSize)]); } };
    for (var i = 0; i < document.styleSheets.length; i++) { try { walk(document.styleSheets[i].cssRules || []); } catch (e) { /* 다른 출처 */ } }
  }
  function apply() {
    if (!orig) scan();
    orig.forEach(function (o) { o[0].fontSize = (Math.round(o[1] * v.size * 10) / 10) + 'px'; });
    var d = document.getElementById('view-dim');
    if (v.dim && !d && document.body) { d = document.createElement('div'); d.id = 'view-dim'; d.setAttribute('aria-hidden', 'true'); var s = d.style; s.position = 'fixed'; s.left = s.top = '0'; s.right = s.bottom = '0'; s.background = 'rgba(0,0,0,.28)'; s.pointerEvents = 'none'; s.zIndex = '2147483000'; document.body.appendChild(d); }
    if (!v.dim && d) d.parentNode.removeChild(d);
    try { window.dispatchEvent(new Event('resize')); } catch (e) { /* 무시 */ }
  }
  window.APP_VIEW = {
    rows: [['dim', '밝기', [[0, '보통'], [1, '조금 어둡게']]], ['size', '글자 크기', [[1, '보통'], [1.1, '크게'], [1.2, '아주 크게']]]],
    get: function () { return { dim: v.dim, size: v.size }; },
    set: function (k, x) {
      if (k === 'dim' && (x === '0' || x === '1')) v.dim = +x; else if (k === 'size' && [1, 1.1, 1.2].indexOf(+x) >= 0) v.size = +x; else return;
      apply(); try { localStorage.setItem(K, JSON.stringify(v)); } catch (e) { /* 무시 */ }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();
