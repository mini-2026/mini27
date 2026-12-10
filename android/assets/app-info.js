/* 버전 표시·정보 창 (모든 앱 공통 방식, 미니27용)
   - 왼쪽 아래 버전 글씨 → 누르면 정보 창
   - 저장소가 생기면 REPO만 채우면 새 버전 확인이 켜진다 (GitHub 공개 릴리스 정보만 읽고, 아무것도 보내지 않음) */
(function(){
  "use strict";
  var REPO = "mini-2026/mini27";
  var VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || "0.0.00";
  var INFO = window.APP_INFO || {};
  var NOTES = Array.isArray(INFO.notes) ? INFO.notes : [];
  var latest = null, checking = false, failed = false, btn = null, st = null, lay = null, gob = null;

  function n(v){ return String(v).replace(/^v/, "").split(".").map(function(x){ return parseInt(x, 10) || 0; }); }
  function newer(a, b){ var x = n(a), y = n(b), i; for (i = 0; i < Math.max(x.length, y.length); i++){ if ((x[i]||0) !== (y[i]||0)) return (x[i]||0) > (y[i]||0); } return false; }
  function hasNew(){ return !!latest && newer(latest, VERSION); }
  function mk(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function online(){ return !!REPO && location.protocol !== "file:" && (/\.github\.io$/.test(location.hostname) || location.hostname === "appassets.androidplatform.net"); }

  function status(){
    if (!online()) return "미리보기에서는 새 버전을 확인하지 않아요";
    if (checking) return "새 버전을 확인하는 중이에요…";
    if (hasNew()) return "새 버전(v" + latest + ")이 나왔어요";
    if (failed) return "새 버전을 확인하지 못했어요. 인터넷 연결을 확인해 주세요.";
    if (!latest) return "새 버전 확인을 눌러 주세요.";
    return "지금 쓰는 버전이 최신이에요";
  }
  function paint(){
    if (btn){
      btn.textContent = "v" + VERSION;
      btn.classList.toggle("new", hasNew());
      btn.setAttribute("aria-label", hasNew() ? "새 버전(v" + latest + ")이 나왔어요" : "버전 정보 v" + VERSION);
    }
    if (st) st.textContent = status();
    if (gob) gob.textContent = hasNew() ? "새 버전 받기" : "새 버전 확인";
  }
  function check(){
    if (!online() || checking) { paint(); return; }
    checking = true; failed = false; paint();
    fetch("https://api.github.com/repos/" + REPO + "/releases/latest", { cache:"no-store" })
      .then(function(r){ if (!r.ok) throw 0; return r.json(); })
      .then(function(j){ var t = j && typeof j.tag_name === "string" ? j.tag_name.replace(/^v/, "") : ""; if (/^\d+(\.\d+){0,3}$/.test(t)) latest = t; })
      .catch(function(){ failed = true; })
      .then(function(){ checking = false; paint(); });
  }
  /* 새 버전은 브라우저로 받는다 (앱 안에서 바로 설치하지 않음) */
  function getNew(){
    try{ if (window.Bridge && Bridge.isApp && Bridge.isApp()){ Bridge.updateInBrowser(); return; } }catch(e){}
    location.reload();
  }
  function close(){ if (lay){ lay.remove(); lay = null; st = null; gob = null; } }
  function open(){
    close();
    lay = mk("div", "aiLay");
    lay.addEventListener("click", function(e){ if (e.target === lay) close(); });
    var box = mk("div", "aiBox"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "앱 정보");
    var x = mk("button", "aiX", "✕"); x.type = "button"; x.setAttribute("aria-label", "닫기"); x.onclick = close;
    box.appendChild(x);
    box.appendChild(mk("p", "aiName", "미니27"));
    box.appendChild(mk("p", "aiVer", "버전 " + VERSION));
    st = mk("p", "aiSt"); box.appendChild(st);
    var go = mk("button", "aiBtn", "새 버전 확인"); go.type = "button"; box.appendChild(go); gob = go;
    go.onclick = function(){ if (hasNew()) getNew(); else check(); };
    box.appendChild(mk("p", "aiH", "업데이트 내용"));
    NOTES.forEach(function(r){
      var s = mk("div", "aiNote");
      s.appendChild(mk("b", null, "v" + r[0] + " · " + r[1]));
      var ul = mk("ul"); r[2].forEach(function(t){ ul.appendChild(mk("li", null, t)); });
      s.appendChild(ul); box.appendChild(s);
    });
    var pv = mk("button", "aiLink", "개인정보처리방침"); pv.type = "button";
    pv.onclick = function(){ close(); if (typeof window.showDoc === "function") window.showDoc("privacy"); };
    box.appendChild(pv);
    lay.appendChild(box); document.body.appendChild(lay);
    paint(); x.focus();
  }

  btn = mk("button", null); btn.id = "ver"; btn.type = "button"; btn.onclick = open;
  document.body.appendChild(btn);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") close(); });
  var sv = document.getElementById("setVer"); if (sv) sv.textContent = VERSION;
  paint();
  if (online()) check();
  window.MiniInfo = { close:close, isOpen:function(){ return !!lay; }, version:VERSION };
})();
