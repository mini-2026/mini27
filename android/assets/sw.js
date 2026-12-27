/* 미니27 서비스 워커 — 오프라인 플레이용 (DEV-B)
   웹페이지 / APK 경로 전용. */
/* 버전을 올리면 옛 캐시가 지워진다. 배포할 때마다 반드시 올릴 것. */
var CACHE = "mgh-1.0.15";   /* 화면 버전(설정 > 버전)과 같게 */
var FILES = [
  "./index.html",
  "./app.css",
  "./chars.js",
  "./games.js",
  "./app.js",
  "./app-info.js",
  "./config.js",
  "./icon-192.png", "./icon-512.png",
  "./manifest.webmanifest",
  "./img/ui_coin.png", "./img/ui_gem.png", "./img/ui_gear.png", "./img/ui_home.png", "./img/ui_paw.png", "./img/ui_play.png", "./img/ui_book.png", "./img/ui_pause.png",
  "./img/ui_shop.png", "./img/ui_rank.png", "./img/ui_mission.png",
  "./img/ui_heart.png", "./img/ui_heart0.png", "./img/ui_star.png", "./img/ui_star0.png", "./img/ui_snd.png", "./img/ui_mute.png", "./img/ui_back.png", "./img/ui_mis.png", "./img/ui_exp.png", "./img/gc_close.png"
];
/* 정상 응답(200, 같은 출처 또는 CORS)만 캐시에 넣는다. 404·오류·불투명 응답은 넣지 않는다 */
function cacheable(res){ return res && res.ok && (res.type === "basic" || res.type === "cors"); }

self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    /* 글꼴(구글 폰트)은 따로 담는다 — 받지 못해도 나머지 파일 저장은 막지 않게. 글꼴 파일은 처음 쓸 때 아래 fetch에서 저장된다 */
    return c.addAll(FILES);
  }).catch(function(){}));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ return k.indexOf("mgh-") === 0 && k !== CACHE ? caches.delete(k) : null; }));
  }).then(function(){ return self.clients.claim(); }));
});

/* 코드 파일(html/js/css)은 네트워크 우선 — 새 버전을 배포하면 바로 반영된다.
   네트워크가 없으면 캐시로 떨어진다. 그 밖의 파일은 캐시 우선.
   (캐시 우선으로만 두면 게임을 고쳐도 옛 코드가 계속 돌아간다. 실제로 겪은 문제다.) */
function isCode(url){ return /\.(html|js|css|webmanifest)(\?|$)/.test(url); }

self.addEventListener("fetch", function(e){
  if (e.request.method !== "GET") return;
  var url = e.request.url;
  /* 다른 주소(새 버전 확인 등)는 저장하지 않고 그대로 보낸다 */
  if (url.indexOf(self.location.origin + "/") !== 0) return;

  if (isCode(url) || e.request.mode === "navigate"){
    e.respondWith(
      fetch(e.request).then(function(res){
        if (cacheable(res)){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); }).catch(function(){});
        }
        return res;
      }).catch(function(){
        return caches.match(e.request, { ignoreSearch:true }).then(function(hit){
          return hit || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error());
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function(hit){
      if (hit) return hit;
      return fetch(e.request).then(function(res){
        if (cacheable(res)){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); }).catch(function(){});
        }
        return res;
      });
    })
  );
});
