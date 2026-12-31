package io.github.mini2026.mini27;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;

/**
 * 미니27 안드로이드 앱. 게임 화면은 앱 안의 웹 파일(assets)이에요.
 * 여기서는 화면 띄우기, 뒤로 가기, 세로 전체 화면, 새 버전 받기(브라우저), 기록 백업 파일 저장·열기만 해요.
 * 인터넷은 새 버전을 확인할 때만 써요.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String REPO = "mini-2026/mini27";
    static final int REQ_SAVE = 11, REQ_OPEN = 12, REQ_IMG = 13, BAK_MAX = 900000, IMG_MAX = 8000000;
    WebView web;
    byte[] img;   // 기록 카드 이미지 (자리를 고를 때까지)
    String bak;   // '파일 저장' 창에서 자리를 고를 때까지 들고 있는 백업 내용

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setTextZoom(100);   /* 휴대폰 글자 크기 설정 때문에 화면이 깨지지 않게 — 글자 크기는 게임 안 화면 칸에서 고른다 */
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Bridge(), "Bridge");
        web.loadUrl("https://" + HOST + "/index.html");
        hideBars();
    }

    void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); web.evaluateJavascript("window.onAppPause&&window.onAppPause()", null); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.removeJavascriptInterface("Bridge"); web.destroy(); super.onDestroy(); }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(window.onBackKey&&window.onBackKey())?1:0", v -> { if (!"1".equals(v)) finish(); });
    }

    void js(String code) { if (web != null) web.evaluateJavascript(code, null); }

    /** 백업은 사용자가 '파일' 창에서 직접 고른 파일 하나만 쓰고 읽어요 (저장 공간 권한 없음). */
    void saveBackup(String text) {
        if (text == null || text.length() > BAK_MAX) { js("window.onBackupSaved&&window.onBackupSaved(false)"); return; }
        bak = text;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE, "mini27-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + ".json");
        try { startActivityForResult(i, REQ_SAVE); } catch (Exception e) { bak = null; js("window.onBackupSaved&&window.onBackupSaved(false)"); }
    }

    /** 기록 카드도 사용자가 고른 자리에만 저장해요. PNG가 아니면 저장하지 않아요. */
    void saveImage(String b64) {
        byte[] d = null;
        try { if (b64 != null && b64.length() <= IMG_MAX) d = Base64.decode(b64, Base64.DEFAULT); } catch (Exception ignored) { }
        if (d == null || d.length < 8 || (d[0] & 0xFF) != 0x89 || d[1] != 'P' || d[2] != 'N' || d[3] != 'G') { js("window.onImageSaved&&window.onImageSaved(false)"); return; }
        img = d;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/png");
        i.putExtra(Intent.EXTRA_TITLE, "mini27-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + ".png");
        try { startActivityForResult(i, REQ_IMG); } catch (Exception e) { img = null; js("window.onImageSaved&&window.onImageSaved(false)"); }
    }

    void pickBackup() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, REQ_OPEN); } catch (Exception e) { js("window.onBackupText&&window.onBackupText('')"); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        Uri u = res == RESULT_OK && data != null ? data.getData() : null;
        if (req == REQ_SAVE) {
            String t = bak;
            bak = null;
            if (u == null) return;
            boolean ok = false;
            if (t != null) try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                if (o != null) { o.write(t.getBytes(StandardCharsets.UTF_8)); ok = true; }
            } catch (Exception ignored) { }
            js("window.onBackupSaved&&window.onBackupSaved(" + ok + ")");
        } else if (req == REQ_IMG) {
            byte[] d = img;
            img = null;
            if (u == null || d == null) return;
            boolean ok = false;
            try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                if (o != null) { o.write(d); ok = true; }
            } catch (Exception ignored) { }
            js("window.onImageSaved&&window.onImageSaved(" + ok + ")");
        } else if (req == REQ_OPEN && u != null) {
            String t = "";
            try (InputStream in = getContentResolver().openInputStream(u)) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[8192];
                int n;
                while (in != null && (n = in.read(b)) > 0) {
                    o.write(b, 0, n);
                    if (o.size() > BAK_MAX) throw new IOException("too big");
                }
                t = new String(o.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) { t = ""; }
            js("window.onBackupText&&window.onBackupText(" + JSONObject.quote(t) + ")");
        }
    }

    void openExternal(String url) {
        try {
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme())) return;
            String h = u.getHost();
            if (!"github.com".equals(h) && !"mini-2026.github.io".equals(h)) return;
            startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) { }
    }

    static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    static String mime(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html")) return "text/html";
        if (l.endsWith(".js")) return "text/javascript";
        if (l.endsWith(".css")) return "text/css";
        if (l.endsWith(".json") || l.endsWith(".webmanifest")) return "application/json";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".woff")) return "font/woff";
        return "application/octet-stream";
    }

    /** 앱 안 파일만 보여 줘요. 다른 주소로 가는 링크는 브라우저로 열어요(https만). */
    class Client extends WebViewClient {
        // 화면이 꺼진 사이 휴대폰이 게임 화면만 정리하면 앱이 꺼지지 않고 다시 띄워요
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            if (!"https".equals(u.getScheme())) return notFound();
            String p = u.getPath();
            if (p == null || p.equals("/")) p = "/index.html";
            if (p.contains("..") || p.contains("\\")) return notFound();
            try {
                String m = mime(p);
                boolean text = m.startsWith("text/") || m.equals("application/json");
                return new WebResourceResponse(m, text ? "utf-8" : null, getAssets().open(p.substring(1)));
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            openExternal(u.toString());
            return true;
        }
    }

    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void saveBackup(String text) { runOnUiThread(() -> MainActivity.this.saveBackup(text)); }
        @JavascriptInterface public void saveImage(String b64) { runOnUiThread(() -> MainActivity.this.saveImage(b64)); }
        @JavascriptInterface public void pickBackup() { runOnUiThread(() -> MainActivity.this.pickBackup()); }
        @JavascriptInterface public void openUrl(String url) { runOnUiThread(() -> openExternal(url)); }
        @JavascriptInterface public void updateInBrowser() { runOnUiThread(() -> openExternal("https://github.com/" + REPO + "/releases/latest/download/mini27.apk")); }
    }
}
