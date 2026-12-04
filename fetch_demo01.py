#!/usr/bin/env python3
"""One-off fetcher for demo01 assets.

NOTE for the pipeline: ElevenLabs signs the ENTIRE query string, including the
response-content-disposition filename. Signed URLs must be passed through
byte-for-byte — rewriting the filename gives 403.
"""
import json
import os
import subprocess

URLS = {
 "shot01.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/1uMAbHtrnOEkakv1epUf/CLYtyAUs9KAd9Jm9btAs/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_An%20abandoned%20ho_2026-12-03T09%3A34%3A19.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_An%2520abandoned%2520ho_2026-12-03T09%253A34%253A19.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=MyvJ12OVmu0cSUldfd4s9NN3neM=",
 "shot02.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/KO67E6LgeeWEUvbeJS28/vcZ0JC9ansi4pdt7R8bx/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_A%20very%20long%20hos_2026-12-03T09%3A33%3A57.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_A%2520very%2520long%2520hos_2026-12-03T09%253A33%253A57.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=9bxN5WoIIf-BT4y0EWY-rIbCPEY=",
 "shot03.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/Nu9vLAvwXARZEdXuuJF5/zuo27vAXBW9FueVjPd4W/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_A%20single%20hospit_2026-12-03T09%3A34%3A05.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_A%2520single%2520hospit_2026-12-03T09%253A34%253A05.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=u6UjSfM2KBXfYeRVSUQv0wsk97k=",
 "shot04.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/EUvSW3W9wtDYA2eQlFAu/o3KnCnPHVVBVnoxE92lh/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_An%20empty%20moulde_2026-12-03T09%3A33%3A51.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_An%2520empty%2520moulde_2026-12-03T09%253A33%253A51.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=krxjH9MadZ4KWMZFs-6UCsTl-kQ=",
 "shot05.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/tqq1GozJpswW3FlRevf0/CEW21j4xCVIYPoQNIICP/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_Standing%20at%20the_2026-12-03T09%3A33%3A51.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_Standing%2520at%2520the_2026-12-03T09%253A33%253A51.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=naNCeRw0mSYyokeIFGC5XGp5ktE=",
 "shot06.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/62J4HNWtNPFb6zZuR6vk/b25G6qoUsUbXbJc19Rsm/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_Extreme%20close-u_2026-12-03T09%3A34%3A05.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_Extreme%2520close-u_2026-12-03T09%253A34%253A05.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=N0Fc_5FuS1vRikJIRRRgjYK8ark=",
 "shot07.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/lFipUWbczWDqmX61PTml/a2R3GQMq6cau79l9mNF6/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_Looking%20straigh_2026-12-03T09%3A33%3A50.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_Looking%2520straigh_2026-12-03T09%253A33%253A50.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=s6bRYPHqVC4KGldqeqkBH5tYUJY=",
 "shot08.png": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/qm7bdvWpsRtPXOHA9eC5/EURmEnc14Mmgch7E5uhC/content.png?response-content-disposition=attachment%3B%20filename%3D%22ElevenLabs_image_flux-3-image_Overhead%20macro%20_2026-12-03T09%3A34%3A21.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_Overhead%2520macro%2520_2026-12-03T09%253A34%253A21.png&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=P3O-fkbzknoW2jKbWGsdsLDLI_I=",
 "words.json": "https://elevenlabsusercontent.com/database/workspace/9c9df471e4df4331afcc8c49aca90f7a/content_generation/OnCZLNdtDDhBvXcBytY0/dPcXSfLdOqx5bdtawR7d/words.json?response-content-disposition=attachment%3B%20filename%3D%22transcript-dPcXSfLdOqx5bdtawR7d-words.json%22&Expires=1796299200&KeyName=assets-cdn-key-1&Signature=CD3Afj6non4ydOQgydbuO5c4K6c=",
}

os.makedirs("assets", exist_ok=True)
fails = []
for name, url in URLS.items():
    dest = os.path.join("assets", name)
    r = subprocess.run(["curl", "-sS", "-L", "--max-time", "180",
                        "-w", "%{http_code}", "-o", dest, url],
                       capture_output=True, text=True)
    code = r.stdout.strip()[-3:]
    size = os.path.getsize(dest) if os.path.exists(dest) else 0
    good = code == "200" and size > 2000
    if not good:
        fails.append(name)
    print(f"{'OK  ' if good else 'FAIL'} {name:<12} http={code} {size:>10,}B")

if fails:
    raise SystemExit(f"\nfailed: {fails}")

with open("assets/words.json") as fh:
    w = json.load(fh)
toks = w if isinstance(w, list) else w.get("words", [])
print(f"\nwords.json: {len(toks)} tokens, "
      f"last end = {toks[-1].get('end') if toks else '?'}")
