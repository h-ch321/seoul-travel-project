from pathlib import Path
p=Path(__file__).resolve().parent
s=(p/'index_source.html').read_text(encoding='utf-8')
for name in ['data.js','algorithms.js','api.js','app.js']:
    s=s.replace(f'<script src="{name}"></script>', '<script>\n'+(p/name).read_text(encoding='utf-8')+'\n</script>')
(p/'index.html').write_text(s,encoding='utf-8')
