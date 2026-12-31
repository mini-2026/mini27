"""게임 전용 글꼴을 만들어 android/assets/fonts에 넣어요. 어떤 폰을 써도 글자·기호·이모지가 똑같아요.
- noto-400/700: Noto Sans KR(글자) · sym: DejaVu Sans(✕ ↻ ▴ ▾ ✦ 같은 기호) · emoji: Noto Color Emoji(이모지)
문구를 바꾼 뒤: python3 tools/font.py          (fonttools·Pillow와 위 글꼴이 있어야 해요)
빠진 글자 확인: python3 tools/font.py --check   (빠진 글자가 있을 때만 출력)"""
import glob, io, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
A, D, L = 'android/assets', 'android/assets/fonts', 'tools/font-chars.txt'
SRC, SYM = '/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FILES = ['noto-400.woff', 'noto-700.woff', 'sym.woff', 'emoji.woff']
SKIP = {'\ufeff', '\ufe0f', '\u200d', '\u2066', '\u2069'}
# 그림 파일로 나오는 것(화면에 이모지로는 안 나옴)은 용량을 아끼려고 빼요
DROP = ''
def text(): return '\n'.join(re.sub(DROP, '', open(f, encoding='utf8').read()) if DROP else open(f, encoding='utf8').read() for x in ('js', 'html', 'css') for f in sorted(glob.glob(f'{A}/*.{x}')))
T = text()
T += ''.join(chr(int(h, 16)) for h in re.findall(r'\\(?:u\{?)?([0-9a-fA-F]{4,5})(?![0-9a-fA-F])', T) if 0x2000 <= int(h, 16) < 0x20000)   # "\25B6"처럼 번호로 적은 기호도
used = {c for c in T if c >= ' '} | set(map(chr, range(0x20, 0x7f))) | set(map(chr, range(0x3131, 0x3164)))
if '--check' in sys.argv:
    miss = sorted(used - set(open(L, encoding='utf8').read()) - SKIP)
    if miss: print(f'글꼴에 없는 글자 {len(miss)}개: ' + ' '.join(miss) + ' → python3 tools/font.py')
    for f in FILES:
        if f.replace('.woff', '') in T and not os.path.exists(f'{D}/{f}'): print('글꼴 파일 없음', f)
    sys.exit()
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.ttCollection import TTCollection
from PIL import Image
def sub(f, cs, out, feats=('kern',), **kw):
    o = subset.Options(); o.flavor = 'woff'; o.layout_features = list(feats); o.hinting = False; o.name_IDs = [0, 1, 2, 13, 14]
    for k, v in kw.items(): setattr(o, k, v)
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in cs]); s.subset(f); return f, o, f'{D}/{out}'
def save(f, o, p): subset.save_font(f, p, o)
EF = TTFont(glob.glob('/usr/share/fonts/**/NotoColorEmoji.ttf', recursive=True)[0]); emo = {chr(c) for c in EF.getBestCmap() if c > 0xff}
# 폰에서 원래 글자처럼 나오는 기호(▶ 등)는 글자 글꼴로, 뒤에 이모지 표시(U+FE0F)가 붙으면 이모지로
plain = {c for c in '▶◀↔' if re.search(c + '(?!\ufe0f)', T)}
os.makedirs(D, exist_ok=True); done = set()
for w, n in ((400, 'Regular'), (700, 'Bold')):
    num = next(i for i, f in enumerate(TTCollection(SRC % n).fonts) if f['name'].getDebugName(1).startswith('Noto Sans CJK KR'))
    f = TTFont(SRC % n, fontNumber=num); cm = f.getBestCmap(); cs = {c for c in used if ord(c) in cm and (c not in emo or c in plain)}
    save(*sub(f, cs, f'noto-{w}.woff')); done |= cs
rest = used - done - SKIP; ec = {c for c in rest if c in emo} | {c for c in plain if c + '\ufe0f' in T}
f = TTFont(SYM); cs = {c for c in rest - ec if ord(c) in f.getBestCmap()}; done |= cs | ec
if cs:
    f, o, p = sub(f, cs, 'sym.woff')
    for r in f['name'].names:   # DejaVu 라이선스: 고친 글꼴은 이름을 바꿔요
        if r.nameID == 1: r.string = 'GameSym'
    save(f, o, p)
if ec:
    f, o, p = sub(EF, ec | {'\u200d', '\ufe0f'}, 'emoji.woff', ('*',), glyph_names=False)
    k = 80 / 109   # 109 → 80 크기로 줄이고 색 수를 줄여 용량을 아껴요
    for st, lo in zip(f['CBLC'].strikes, f['CBDT'].strikeData):
        b = st.bitmapSizeTable; b.ppemX = b.ppemY = 80
        for m in (b.hori, b.vert):
            for a in ('ascender', 'descender', 'widthMax', 'minOriginSB', 'minAdvanceSB', 'maxBeforeBL', 'minAfterBL'): setattr(m, a, round(getattr(m, a) * k))
        for g in lo.values():
            im = Image.open(io.BytesIO(g.imageData)).convert('RGBA'); m = g.metrics
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); z = io.BytesIO(); im.quantize(128, method=Image.Quantize.FASTOCTREE).save(z, 'PNG', optimize=True)
            g.imageData = z.getvalue(); m.width, m.height = im.size
            for a in ('BearingX', 'BearingY', 'Advance'): setattr(m, a, round(getattr(m, a) * k))
    save(f, o, p)
print('못 넣은 글자:', sorted(used - done - SKIP)) if used - done - SKIP else None
open(L, 'w', encoding='utf8').write(''.join(sorted(done)))
print(len(done), '글자,', {x: f'{os.path.getsize(D + "/" + x) // 1024}KB' for x in FILES if os.path.exists(D + '/' + x)})
