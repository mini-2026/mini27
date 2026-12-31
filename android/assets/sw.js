/* 미니27 서비스 워커 — 오프라인 플레이용 (DEV-B)
   웹페이지 / APK 경로 전용. */
/* 버전을 올리면 옛 캐시가 지워진다. 배포할 때마다 반드시 올릴 것. */
var CACHE = "mgh-1.0.30";   /* 화면 버전(설정 > 버전)과 같게 */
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
/* 나머지 그림 — 처음 한 번만 열고 인터넷이 끊겨도 그림이 나오게. 하나를 못 받아도 나머지는 담는다. 목록은 tools/syncver.py가 맞춘다 */
var IMGS = ["a_chicken_hit.png","a_chicken_jump.png","a_chicken_walk.png","a_dragon_hit.png","a_dragon_jump.png","a_dragon_walk.png","a_horse_hit.png","a_horse_jump.png","a_horse_walk.png","a_monkey_hit.png","a_monkey_jump.png","a_monkey_walk.png","a_ox_hit.png","a_ox_jump.png","a_ox_walk.png","a_pig_hit.png","a_pig_jump.png","a_pig_walk.png","a_rabbit_hit.png","a_rabbit_jump.png","a_rabbit_walk.png","a_rat_hit.png","a_rat_jump.png","a_rat_walk.png","a_sheep_hit.png","a_sheep_jump.png","a_sheep_walk.png","a_snake_hit.png","a_snake_jump.png","a_snake_walk.png","a_tiger_hit.png","a_tiger_jump.png","a_tiger_walk.png","bg_abyss.webp","bg_cave.webp","bg_desert.webp","bg_dusk.webp","bg_gold.webp","bg_lava.webp","bg_meadow.webp","bg_mint.webp","bg_night.webp","bg_sky.webp","bg_snow.webp","bg_space.webp","c_chicken.png","c_dog.png","c_dragon.png","c_horse.png","c_monkey.png","c_ox.png","c_pig.png","c_rabbit.png","c_rat.png","c_sheep.png","c_snake.png","c_tiger.png","cookie.png","cs_back_balloons.png","cs_back_basket.png","cs_back_bat.png","cs_back_beetlewing.png","cs_back_bigsword.png","cs_back_board.png","cs_back_broom.png","cs_back_bubblepack.png","cs_back_cape.png","cs_back_crystalwing.png","cs_back_drumpack.png","cs_back_fairy.png","cs_back_feather.png","cs_back_fishtail.png","cs_back_flag.png","cs_back_guitar.png","cs_back_icewing.png","cs_back_jet.png","cs_back_kite.png","cs_back_ladder.png","cs_back_lantern.png","cs_back_leafwing.png","cs_back_pack.png","cs_back_rocket.png","cs_back_scarfcape.png","cs_back_scroll.png","cs_back_shell.png","cs_back_shield.png","cs_back_starcape.png","cs_back_sunwing.png","cs_back_tail.png","cs_back_umbrella.png","cs_back_windmill.png","cs_back_wings.png","cs_bg_aurora.webp","cs_bg_bamboo.webp","cs_bg_beach.webp","cs_bg_candyland.webp","cs_bg_carnival.webp","cs_bg_check.webp","cs_bg_cloudcity.webp","cs_bg_dusk.webp","cs_bg_forest.webp","cs_bg_garden.webp","cs_bg_lantern.webp","cs_bg_library.webp","cs_bg_meadow.webp","cs_bg_night.webp","cs_bg_rainbow.webp","cs_bg_sakura.webp","cs_bg_sea.webp","cs_bg_sky.webp","cs_bg_snow.webp","cs_bg_space.webp","cs_bg_stage.webp","cs_eye_bandaid.png","cs_eye_clownnose.png","cs_eye_cyber.png","cs_eye_glasses.png","cs_eye_goggles.png","cs_eye_gold.png","cs_eye_heart.png","cs_eye_mask.png","cs_eye_monocle.png","cs_eye_moustache.png","cs_eye_nerd.png","cs_eye_oneeye.png","cs_eye_patch.png","cs_eye_pixelshade.png","cs_eye_rainbowg.png","cs_eye_red3d.png","cs_eye_shades.png","cs_eye_sleepmask.png","cs_eye_snorkel.png","cs_eye_starpatch.png","cs_eye_visor.png","cs_hat_antenna.png","cs_hat_antlers.png","cs_hat_band.png","cs_hat_bandage.png","cs_hat_beanie.png","cs_hat_bone.png","cs_hat_bow.png","cs_hat_bubblehat.png","cs_hat_bucket.png","cs_hat_cactus.png","cs_hat_candle.png","cs_hat_cap.png","cs_hat_chef.png","cs_hat_cloud.png","cs_hat_cone.png","cs_hat_cowboy.png","cs_hat_crown.png","cs_hat_crownice.png","cs_hat_flower.png","cs_hat_flowerc.png","cs_hat_halo.png","cs_hat_helmet.png","cs_hat_horn.png","cs_hat_laurel.png","cs_hat_leafhat.png","cs_hat_mushroom.png","cs_hat_party.png","cs_hat_phones.png","cs_hat_pilot.png","cs_hat_pirate.png","cs_hat_propeller.png","cs_hat_pumpkin.png","cs_hat_sprout.png","cs_hat_starclip.png","cs_hat_straw.png","cs_hat_sunflower.png","cs_hat_tophat.png","cs_hat_witch.png","cs_neck_bandana.png","cs_neck_beads.png","cs_neck_bell.png","cs_neck_binocular.png","cs_neck_bowbig.png","cs_neck_bowtie.png","cs_neck_camera.png","cs_neck_candyneck.png","cs_neck_chain.png","cs_neck_choker.png","cs_neck_crystal.png","cs_neck_feathercollar.png","cs_neck_frill.png","cs_neck_fur.png","cs_neck_garland.png","cs_neck_harmonica.png","cs_neck_keyring.png","cs_neck_lanyard.png","cs_neck_lei.png","cs_neck_medal.png","cs_neck_neckband.png","cs_neck_neckphones.png","cs_neck_pearl.png","cs_neck_ribbon.png","cs_neck_ropeknot.png","cs_neck_ruff.png","cs_neck_scarf.png","cs_neck_scarf2.png","cs_neck_shawl.png","cs_neck_starbadge.png","cs_neck_starn.png","cs_neck_tie.png","cs_neck_tielong.png","cs_neck_towel.png","cs_neck_whistle.png","d_hit.png","d_jump.png","d_walk.png","f_apple.png","f_banana.png","f_basket.png","f_bomb.png","f_cherry.png","f_grape.png","f_orange.png","fl_desert.webp","fl_meadow.webp","fl_night.webp","fl_snow.webp","fl_space.webp","g_dalyeo.png","g_meogeo.png","g_mujjil.png","g_neomeo.png","gm_idle.webp","gm_out.webp","gr_bush.webp","gr_desert.webp","gr_lava.webp","gr_meadow.webp","gr_night.webp","gr_snow.webp","gr_space.webp","m_arrow.png","m_bat.png","m_bat_abyss.png","m_bat_lava.png","m_bat_snow.png","m_boss.png","m_boss_hit.png","m_boss_swing.png","m_boss_wind.png","m_bullet.png","m_frog.png","m_frog_abyss.png","m_slash.png","m_slime.png","m_slime_moon.png","m_slime_snow.png","m_sprout.png","m_sprout_abyss.png","m_sprout_cave.png","m_sprout_lava.png","m_sprout_snow.png","md_1.png","md_2.png","md_3.png","o_chick.png","o_fence.png","o_mole.png","o_squirrel.png","o_step.png","o_thorn.png","s_bgm.png","s_store.png","t_cactus.png","t_pine.png","t_tree.png","u_dmg.png","u_heal.png","u_range.png","u_speed.png","u_walk.png","w_bow.png","w_dagger.png","w_fan.png","w_gun.png","w_sword.png","wl_desert.webp","wl_meadow.webp","wl_night.webp","wl_snow.webp","wl_space.webp"];
/* 정상 응답(200, 같은 출처 또는 CORS)만 캐시에 넣는다. 404·오류·불투명 응답은 넣지 않는다 */
function cacheable(res){ return res && res.ok && (res.type === "basic" || res.type === "cors"); }

self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    /* 글꼴(구글 폰트)은 따로 담는다 — 받지 못해도 나머지 파일 저장은 막지 않게. 글꼴 파일은 처음 쓸 때 아래 fetch에서 저장된다 */
    return c.addAll(FILES).then(function(){
      return Promise.all(IMGS.map(function(f){ return c.add("./img/" + f).catch(function(){}); }));
    });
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
