/* 미니27 서비스 워커 — 오프라인 플레이용 (DEV-B)
   웹페이지 / APK 경로 전용. */
/* 버전을 올리면 옛 캐시가 지워진다. 배포할 때마다 반드시 올릴 것. */
var CACHE = "mgh-1.0.40";   /* 화면 버전(설정 > 버전)과 같게 */
var FILES = [
  "./index.html",
  "./app.css",
  "./chars.js",
  "./games.js",
  "./app.js",
  "./app-info.js",
  "./config.js",
  "./fonts/noto-400.woff", "./fonts/noto-700.woff", "./fonts/sym.woff", "./fonts/emoji.woff",
  "./icon-192.png", "./icon-512.png",
  "./manifest.webmanifest",
  "./img/ui_coin.webp", "./img/ui_gem.webp", "./img/ui_gear.webp", "./img/ui_home.webp", "./img/ui_paw.webp", "./img/ui_play.webp", "./img/ui_book.webp", "./img/ui_pause.webp",
  "./img/ui_shop.webp", "./img/ui_rank.webp", "./img/ui_mission.webp",
  "./img/ui_heart.webp", "./img/ui_heart0.webp", "./img/ui_star.webp", "./img/ui_star0.webp", "./img/ui_snd.webp", "./img/ui_mute.webp", "./img/ui_back.webp", "./img/ui_mis.webp", "./img/ui_exp.webp", "./img/gc_close.webp"
];
/* 나머지 그림 — 처음 한 번만 열고 인터넷이 끊겨도 그림이 나오게. 하나를 못 받아도 나머지는 담는다. 목록은 tools/syncver.py가 맞춘다 */
var IMGS = ["a_chicken_hit.webp","a_chicken_jump.webp","a_chicken_walk.webp","a_dragon_hit.webp","a_dragon_jump.webp","a_dragon_walk.webp","a_horse_hit.webp","a_horse_jump.webp","a_horse_walk.webp","a_monkey_hit.webp","a_monkey_jump.webp","a_monkey_walk.webp","a_ox_hit.webp","a_ox_jump.webp","a_ox_walk.webp","a_pig_hit.webp","a_pig_jump.webp","a_pig_walk.webp","a_rabbit_hit.webp","a_rabbit_jump.webp","a_rabbit_walk.webp","a_rat_hit.webp","a_rat_jump.webp","a_rat_walk.webp","a_sheep_hit.webp","a_sheep_jump.webp","a_sheep_walk.webp","a_snake_hit.webp","a_snake_jump.webp","a_snake_walk.webp","a_tiger_hit.webp","a_tiger_jump.webp","a_tiger_walk.webp","bg_abyss.webp","bg_cave.webp","bg_desert.webp","bg_dusk.webp","bg_gold.webp","bg_lava.webp","bg_meadow.webp","bg_mint.webp","bg_night.webp","bg_sky.webp","bg_snow.webp","bg_space.webp","c_chicken.webp","c_dog.webp","c_dragon.webp","c_horse.webp","c_monkey.webp","c_ox.webp","c_pig.webp","c_rabbit.webp","c_rat.webp","c_sheep.webp","c_snake.webp","c_tiger.webp","cs_back_balloons.webp","cs_back_basket.webp","cs_back_bat.webp","cs_back_beetlewing.webp","cs_back_bigsword.webp","cs_back_board.webp","cs_back_broom.webp","cs_back_bubblepack.webp","cs_back_cape.webp","cs_back_crystalwing.webp","cs_back_drumpack.webp","cs_back_fairy.webp","cs_back_feather.webp","cs_back_fishtail.webp","cs_back_flag.webp","cs_back_guitar.webp","cs_back_icewing.webp","cs_back_jet.webp","cs_back_kite.webp","cs_back_ladder.webp","cs_back_lantern.webp","cs_back_leafwing.webp","cs_back_pack.webp","cs_back_rocket.webp","cs_back_scarfcape.webp","cs_back_scroll.webp","cs_back_shell.webp","cs_back_shield.webp","cs_back_starcape.webp","cs_back_sunwing.webp","cs_back_tail.webp","cs_back_umbrella.webp","cs_back_windmill.webp","cs_back_wings.webp","cs_bg_aurora.webp","cs_bg_bamboo.webp","cs_bg_beach.webp","cs_bg_candyland.webp","cs_bg_carnival.webp","cs_bg_check.webp","cs_bg_cloudcity.webp","cs_bg_dusk.webp","cs_bg_forest.webp","cs_bg_garden.webp","cs_bg_lantern.webp","cs_bg_library.webp","cs_bg_meadow.webp","cs_bg_night.webp","cs_bg_rainbow.webp","cs_bg_sakura.webp","cs_bg_sea.webp","cs_bg_sky.webp","cs_bg_snow.webp","cs_bg_space.webp","cs_bg_stage.webp","cs_eye_bandaid.webp","cs_eye_clownnose.webp","cs_eye_cyber.webp","cs_eye_glasses.webp","cs_eye_goggles.webp","cs_eye_gold.webp","cs_eye_heart.webp","cs_eye_mask.webp","cs_eye_monocle.webp","cs_eye_moustache.webp","cs_eye_nerd.webp","cs_eye_oneeye.webp","cs_eye_patch.webp","cs_eye_pixelshade.webp","cs_eye_rainbowg.webp","cs_eye_red3d.webp","cs_eye_shades.webp","cs_eye_sleepmask.webp","cs_eye_snorkel.webp","cs_eye_starpatch.webp","cs_eye_visor.webp","cs_hat_antenna.webp","cs_hat_antlers.webp","cs_hat_band.webp","cs_hat_bandage.webp","cs_hat_beanie.webp","cs_hat_bone.webp","cs_hat_bow.webp","cs_hat_bubblehat.webp","cs_hat_bucket.webp","cs_hat_cactus.webp","cs_hat_candle.webp","cs_hat_cap.webp","cs_hat_chef.webp","cs_hat_cloud.webp","cs_hat_cone.webp","cs_hat_cowboy.webp","cs_hat_crown.webp","cs_hat_crownice.webp","cs_hat_flower.webp","cs_hat_flowerc.webp","cs_hat_halo.webp","cs_hat_helmet.webp","cs_hat_horn.webp","cs_hat_laurel.webp","cs_hat_leafhat.webp","cs_hat_mushroom.webp","cs_hat_party.webp","cs_hat_phones.webp","cs_hat_pilot.webp","cs_hat_pirate.webp","cs_hat_propeller.webp","cs_hat_pumpkin.webp","cs_hat_sprout.webp","cs_hat_starclip.webp","cs_hat_straw.webp","cs_hat_sunflower.webp","cs_hat_tophat.webp","cs_hat_witch.webp","cs_neck_bandana.webp","cs_neck_beads.webp","cs_neck_bell.webp","cs_neck_binocular.webp","cs_neck_bowbig.webp","cs_neck_bowtie.webp","cs_neck_camera.webp","cs_neck_candyneck.webp","cs_neck_chain.webp","cs_neck_choker.webp","cs_neck_crystal.webp","cs_neck_feathercollar.webp","cs_neck_frill.webp","cs_neck_fur.webp","cs_neck_garland.webp","cs_neck_harmonica.webp","cs_neck_keyring.webp","cs_neck_lanyard.webp","cs_neck_lei.webp","cs_neck_medal.webp","cs_neck_neckband.webp","cs_neck_neckphones.webp","cs_neck_pearl.webp","cs_neck_ribbon.webp","cs_neck_ropeknot.webp","cs_neck_ruff.webp","cs_neck_scarf.webp","cs_neck_scarf2.webp","cs_neck_shawl.webp","cs_neck_starbadge.webp","cs_neck_starn.webp","cs_neck_tie.webp","cs_neck_tielong.webp","cs_neck_towel.webp","cs_neck_whistle.webp","d_hit.webp","d_jump.webp","d_walk.webp","f_apple.webp","f_banana.webp","f_basket.webp","f_bomb.webp","f_cherry.webp","f_grape.webp","f_orange.webp","fl_desert.webp","fl_meadow.webp","fl_night.webp","fl_snow.webp","fl_space.webp","fx_bfly.webp","fx_blossom.webp","fx_bolt.webp","fx_bubble.webp","fx_candy.webp","fx_circle.webp","fx_coin.webp","fx_comet.webp","fx_confetti.webp","fx_drop.webp","fx_ember.webp","fx_firefly.webp","fx_flame.webp","fx_heart.webp","fx_ice.webp","fx_leaf.webp","fx_moon.webp","fx_note.webp","fx_petal.webp","fx_plume.webp","fx_puff.webp","fx_snow.webp","fx_spark.webp","fx_wave.webp","g_dalyeo.webp","g_meogeo.webp","g_mujjil.webp","g_neomeo.webp","gm_idle.webp","gm_out.webp","gr_bush.webp","gr_desert.webp","gr_lava.webp","gr_meadow.webp","gr_night.webp","gr_snow.webp","gr_space.webp","m_arrow.webp","m_bat_abyss.webp","m_bat_lava.webp","m_bat_snow.webp","m_boss.webp","m_boss_hit.webp","m_boss_swing.webp","m_boss_wind.webp","m_bullet.webp","m_frog_abyss.webp","m_slash.webp","m_slime_moon.webp","m_slime_snow.webp","m_sprout_abyss.webp","m_sprout_cave.webp","m_sprout_lava.webp","m_sprout_snow.webp","md_1.webp","md_2.webp","md_3.webp","o_chick.webp","o_fence.webp","o_mole.webp","o_mound.webp","o_squirrel.webp","o_step.webp","o_thorn.webp","s_bgm.webp","s_store.webp","t_cactus.webp","t_pine.webp","t_planet.webp","t_star.webp","t_tree.webp","u_dbl.webp","u_dmg.webp","u_heal.webp","u_ice.webp","u_push.webp","u_range.webp","u_shield.webp","u_speed.webp","u_walk.webp","w_bow.webp","w_dagger.webp","w_fan.webp","w_gun.webp","w_sword.webp","wl_desert.webp","wl_meadow.webp","wl_night.webp","wl_snow.webp","wl_space.webp","x_bubble.webp","x_claw.webp","x_ice.webp"];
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
