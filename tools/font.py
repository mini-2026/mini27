"""게임 글꼴(Noto Sans KR)에서 게임에 나오는 글자만 골라 android/assets/fonts에 넣어요. 어떤 폰 글꼴을 써도 화면이 똑같아요.
문구를 바꾼 뒤: python3 tools/font.py          (fonttools와 NotoSansCJK 글꼴이 있어야 해요)
빠진 글자 확인: python3 tools/font.py --check   (빠진 글자가 있을 때만 출력)
이모지는 넣지 않아요(폰 이모지로 나와요). 빠진 글자도 폰 글꼴로 나와서 안 보이지는 않아요."""
import glob, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
A, D = 'android/assets', 'android/assets/fonts'
SRC = '/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'
def used():
    s = set(map(chr, range(0x20, 0x7f))) | set(map(chr, range(0x3131, 0x3164)))
    for f in glob.glob(A + '/*.js') + glob.glob(A + '/*.html') + glob.glob(A + '/*.css'): s |= set(open(f, encoding='utf8').read())
    return {c for c in s if c >= ' '}
have = set(open('tools/font-chars.txt', encoding='utf8').read()) if os.path.exists('tools/font-chars.txt') else set()
if '--check' in sys.argv:
    miss = sorted(c for c in used() - have if '가' <= c <= '힣' or 'ㄱ' <= c <= 'ㅣ' or '!' <= c <= '~')
    if miss: print('글꼴에 없는 글자 ' + str(len(miss)) + '개: ' + ''.join(miss) + ' → python3 tools/font.py')
    if not all(os.path.exists(f'{D}/noto-{w}.woff') for w in (400, 700)): print('글꼴 파일 없음')
    sys.exit()
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.ttCollection import TTCollection
emo = set()
for f in glob.glob('/usr/share/fonts/**/NotoColorEmoji.ttf', recursive=True): emo = {chr(c) for c in TTFont(f).getBestCmap() if c > 0xff}
os.makedirs(D, exist_ok=True)
for w, n in ((400, 'Regular'), (700, 'Bold')):
    num = next(i for i, f in enumerate(TTCollection(SRC % n).fonts) if f['name'].getDebugName(1).startswith('Noto Sans CJK KR'))
    f = TTFont(SRC % n, fontNumber=num); cm = f.getBestCmap()
    cs = sorted(c for c in used() if ord(c) in cm and c not in emo and ord(c) < 0x1f000)
    o = subset.Options(); o.flavor = 'woff'; o.layout_features = ['kern', 'palt', 'tnum'][:1]; o.hinting = False; o.desubroutinize = False; o.name_IDs = [0, 1, 2, 13, 14]
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in cs]); s.subset(f); subset.save_font(f, f'{D}/noto-{w}.woff', o)
open('tools/font-chars.txt', 'w', encoding='utf8').write(''.join(cs))
print(len(cs), '글자', [os.path.getsize(f'{D}/noto-{w}.woff') // 1024 for w in (400, 700)], 'KB')
