"""改了中文文字，或换了 site/data 里的文件之后运行一次：
  1. 按游戏里实际用到的字，重新裁剪标题字体 site/suan.woff2
  2. 重写 site/data/files.json（加载进度条用的文件大小）

    pip install fonttools brotli
    python tools/pack.py 字体.ttf

字体是「站酷庆科黄油体」（SIL OFL 1.1）：https://github.com/googlefonts/zcool-qingke-huangyou
不带参数时只做第 2 步。
"""
import glob, json, os, re, subprocess, sys, tempfile

font = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))

if font:
    use = set(map(chr, range(33, 127))) | set('©×“”、。　？！…—：，·')
    for f in glob.glob('site/js/*.js') + ['site/index.html', 'site/data/world.json']:
        s = re.sub(r'(?m)^\s*//.*$', '', open(f, encoding='utf8').read())
        use |= {c for c in s if '\u4e00' <= c <= '\u9fff' or '\u3000' <= c <= '\u303f' or '\uff00' <= c <= '\uffef'}
    with tempfile.TemporaryDirectory() as d:
        t = os.path.join(d, 'chars.txt')
        open(t, 'w', encoding='utf8').write(''.join(sorted(use)))
        subprocess.run([sys.executable, '-m', 'fontTools.subset', font, '--text-file=' + t, '--flavor=woff2',
                        '--output-file=site/suan.woff2', '--layout-features=*'], check=True)
    print(len(use), '个字，', os.path.getsize('site/suan.woff2'), '字节')

old = json.load(open('site/data/files.json'))
now = {os.path.basename(f): os.path.getsize(f) for f in glob.glob('site/data/*.b64.json') + glob.glob('site/data/*.webp')}
json.dump({k: now[k] for k in [*[k for k in old if k in now], *sorted(set(now) - set(old))]}, open('site/data/files.json', 'w'))
print(len(now), '个数据文件，', sum(now.values()), '字节')
