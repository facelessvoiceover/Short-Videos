"""Download the finished generations of an ElevenLabs flow.
Usage: python3 dl.py <status.json> <outdir> <ext> <id1,id2,...>
  status.json = saved result of creative_get_flow_run_status (field generation_links)
  files are numbered by the position in the id list: 01.<ext>, 02.<ext> ...  (for a single late file use a temp dir and rename)"""
import json, subprocess, sys
src, outdir, ext = sys.argv[1], sys.argv[2], sys.argv[3]
ids = sys.argv[4].split(',')
d = json.load(open(src))
links = {l['generation_id']: l for l in d.get('generation_links', [])}
ok = 0
for n, gid in enumerate(ids, 1):
    l = links.get(gid)
    if not l:
        print('missing link', n, gid); continue
    out = f'{outdir}/{n:02d}.{ext}'
    for u in filter(None, (l.get('download_url'), l.get('fallback_download_url'))):   # the CDN is blocked in some containers
        r = subprocess.run(['curl', '-sS', '-L', '-o', out, '-w', '%{http_code} %{size_download}', u], capture_output=True, text=True)
        if r.stdout.startswith('200'): break
    print(n, gid, r.stdout, r.stderr[:100]); ok += r.stdout.startswith('200')
print('downloaded', ok, 'of', len(ids))
