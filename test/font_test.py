"""게임 글꼴 테스트: 줄 간격이 두 배인 폰 글꼴(손글씨 등)에서도 모든 화면이 그대로인지 봐요.
사용: python3 test/font_test.py  (문제가 있는 줄에는 ❌)
1) 글자·기호·이모지가 모두 게임 글꼴로 나오는지 2) 폰 글꼴을 바꿔도 글자 칸 높이가 같은지 3) 오류가 없는지"""
import functools, http.server, os, re, threading
from playwright.sync_api import sync_playwright
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
MAIN, END, SIZES = 'app.js', '})();', [(360, 640), (360, 800)]
PRE = ''
S = {'lobby': "S.coins=99999;go('lobby')", 'pick': "S.coins=99999;go('pick')", 'chars': "S.coins=99999;go('chars')", 'gacha': "S.coins=99999;go('gacha')", 'costume': "S.coins=99999;go('costume')", 'shop': "S.coins=99999;go('shop')", 'missions': "S.coins=99999;go('missions')", 'rank': "S.coins=99999;go('rank')", 'guide': "S.coins=99999;go('guide')", 'settings': "S.coins=99999;go('settings')", '상세': "S.coins=99999;go('chars');document.querySelector('[data-screen=chars] [data-id],[data-screen=chars] button').click()", '게임mujjil': "S.coins=99999;S.seen['mujjil']=true;startGame('mujjil')", '게임meogeo': "S.coins=99999;S.seen['meogeo']=true;startGame('meogeo')", '게임neomeo': "S.coins=99999;S.seen['neomeo']=true;startGame('neomeo')", '게임dalyeo': "S.coins=99999;S.seen['dalyeo']=true;startGame('dalyeo')", '첫판안내': "S.coins=99999;delete S.seen.mujjil;startGame('mujjil')", '멈춤': "S.coins=99999;S.seen.mujjil=true;startGame('mujjil');setPause(true)", '결과': "S.coins=99999;S.seen.mujjil=true;startGame('mujjil');G.score=12345;finish()", '오늘': 'S.coins=99999;openDaily()', '알림': "S.coins=99999;toast('오늘의 도전은 끝났어요. 내일 새로 열려요')", '릴레이': 'openRelay()', '대결': 'openDuel()', '정보창': "document.getElementById('ver').click()"}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=A)); threading.Thread(target=srv.serve_forever, daemon=True).start()
FF = lambda t: '@font-face{font-family:HW;src:local("Noto Sans CJK KR"),local("NotoSansCJKkr-Regular")' + (';ascent-override:210%;descent-override:130%' if t else '') + '}'
def rt(r, sim=True):
    f = r.request.url.split('?')[0].split('/')[-1] or 'index.html'; s = open(os.path.join(A, f), encoding='utf8').read()
    if sim: s = s.replace('system-ui', 'HW')
    if f == MAIN: i = s.rindex(END); s = s[:i] + '\nwindow.__e=c=>eval(c);\n' + s[i:]
    r.fulfill(body=s, content_type={'js': 'text/javascript', 'css': 'text/css'}.get(f.split('.')[-1], 'text/html') + '; charset=utf-8')
MEAS = """()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&!e.closest('svg')&&(e.tagName==='BUTTON'||[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))}).map(e=>[e.__id||(e.__id=window.__n=(window.__n||0)+1),e.id||e.className||e.tagName,e.textContent.trim().slice(0,12),e.getBoundingClientRect().height])"""
PHONE = "function(){return (this.id||this.className||this.tagName)+':'+this.textContent.trim().slice(0,14)}"
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    for w, h in SIZES:
        for n, c in S.items():
            x = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, service_workers='block'); g = x.new_page(); out = []
            g.on('pageerror', lambda e: out.append(str(e)[:120])); g.route(re.compile(r'\.(js|css|html)(\?.*)?$|/$'), rt)
            g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_function('!!window.__e'); g.wait_for_timeout(200)
            g.evaluate("f=>{const s=document.createElement('style');s.id='__f';s.textContent=f;document.head.append(s);return document.fonts.load('16px HW')}", FF(0))
            g.evaluate('c=>{__e(c)}', (PRE + ';' if PRE else '') + c); g.wait_for_timeout(700); one = {e[0]: e[3] for e in g.evaluate(MEAS)}
            g.evaluate("f=>{document.getElementById('__f').textContent=f;return document.fonts.load('16px HW').then(()=>{dispatchEvent(new Event('resize'))})}", FF(1)); g.wait_for_timeout(250)
            out += [f'{k}[{t}] {one[i]:.0f}→{v:.0f}' for i, k, t, v in g.evaluate(MEAS) if i in one and v - one[i] > 2]
            if (w, h) == SIZES[0]:   # 글꼴을 흉내 내지 않은 원래 화면에서, 폰 글꼴로 나오는 글자·기호·이모지가 없는지
                y = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, service_workers='block'); q = y.new_page(); q.route(re.compile(re.escape('/' + MAIN)), lambda r: rt(r, False))
                q.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); q.wait_for_function('!!window.__e'); q.evaluate('c=>{__e(c)}', c); q.wait_for_timeout(800)
                q.evaluate("()=>document.querySelectorAll('details').forEach(d=>d.open=true)"); q.wait_for_timeout(300)
                d = y.new_cdp_session(q); d.send('DOM.enable'); d.send('CSS.enable'); r = d.send('DOM.getDocument')['root']['nodeId']; own = set()
                for i in d.send('DOM.querySelectorAll', {'nodeId': r, 'selector': 'body *'})['nodeIds']:
                    try:
                        if all(f['isCustomFont'] for f in d.send('CSS.getPlatformFontsForNode', {'nodeId': i})['fonts']): continue
                        own.add(d.send('Runtime.callFunctionOn', {'objectId': d.send('DOM.resolveNode', {'nodeId': i})['object']['objectId'], 'functionDeclaration': PHONE, 'returnByValue': True})['result']['value'])
                    except Exception as e:
                        if 'node' not in str(e).lower(): raise   # 그사이 사라진 칸은 넘어가요
                out += [f'폰 글꼴로 나옴 [{t}]' for t in own if t]; y.close()
            bad += len(out); print('❌' if out else '✅', f'{w}×{h}', n, ' / '.join(out[:6])); x.close()
    b.close()
print('문제', bad, '개')
