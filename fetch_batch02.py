#!/usr/bin/env python3
"""Fetch batch-02 assets. Batch-1 URLs are read out of the persisted tool
result; batch-2 URLs are inline. Signed URLs are used verbatim (see README)."""
import json
import os
import re
import subprocess
import sys

PERSISTED = ("/tmp/claude-tool-results/f6f73206-0d5b-5229-b320-ae5911731eb5/"
             "toolu_01V8Yag5YMGfm5ZuX2jHfT4U-f017a7d9.json")

# generation_id -> destination path
GEN2DEST = {
    "3S5wifOCTKdo8XT74Mqe": "A/shot01.png", "on62RFF4fT8A0XKwNHsX": "A/shot02.png",
    "wO5kmLjj22HCcuX6Xpmq": "A/shot03.png", "Y5LMHEiqHtfipvu0OXqr": "A/shot04.png",
    "UO9k2MzkOetkid7oOPPv": "A/shot05.png", "W5BuPDnMEqbfvBt1J3Xp": "A/shot06.png",
    "OLrGbSrnMSg9fuxxPpJ0": "A/shot07.png", "wkiCasVuGAtZKpQw3v2N": "A/shot08.png",
    "L7WhKsE1HdtFn1m4T675": "B/shot01.png", "Lt5bJHoyv7f70v0GPYRX": "B/shot02.png",
    "pwFBlUOqMG1fBAfCFsWI": "B/shot03.png", "tBkB5QAoDrvEKFQ15XMD": "B/shot04.png",
    "0dvLumtdw5Gn33Yle7tW": "B/shot05.png", "MffCxZ7hj6grvMMIo1t5": "B/shot06.png",
    "drcCBdi5H3Prl4Jg9Dm3": "B/shot07.png", "DIUZ8YiPJ1iv10o8P6ML": "B/shot08.png",
}

E = "Expires=1796302800&KeyName=assets-cdn-key-1"
B = ("https://elevenlabsusercontent.com/database/workspace/"
     "9c9df471e4df4331afcc8c49aca90f7a/content_generation")
D = "response-content-disposition=attachment%3B%20filename%3D%22"

INLINE = {
 "C/shot01.png": f"{B}/kZHG82K6WNzlhvrmEvkF/YkWTJHnyDhIE3ezNJvy1/content.png?{D}ElevenLabs_image_flux-3-image_A%20vast%20open-pla_2026-12-03T10%3A10%3A05.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_flux-3-image_A%2520vast%2520open-pla_2026-12-03T10%253A10%253A05.png&{E}&Signature=om-YesT6dtkZleSKgPbitZppRlw=",
 "C/shot02.png": f"{B}/FAY3s1OxyDKgAAaYyvJX/Wg6bFdwjO3Y6i0Z7ku23/content.png?{D}ElevenLabs_image_seedream-5-lite_One%20completely%20_2026-12-03T10%3A09%3A51.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_One%2520completely%2520_2026-12-03T10%253A09%253A51.png&{E}&Signature=7gfnaxs0gmCp6W0CrfJDB7UhTdA=",
 "C/shot03.png": f"{B}/npmG7ZZbGBhOgrVItPfX/MQbV3gkGX5K7SXtlsAV7/content.png?{D}ElevenLabs_image_seedream-5-lite_Extreme%20macro%20o_2026-12-03T10%3A09%3A50.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_Extreme%2520macro%2520o_2026-12-03T10%253A09%253A50.png&{E}&Signature=ptdTWL3I6AfqJh7o-1jM8BjK31M=",
 "C/shot04.png": f"{B}/2z0xK2eTDJn7wyjoNu9V/Z04uL79G6vSlKqgSJIox/content.png?{D}ElevenLabs_image_seedream-5-lite_Long%20rows%20of%20id_2026-12-03T10%3A09%3A54.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_Long%2520rows%2520of%2520id_2026-12-03T10%253A09%253A54.png&{E}&Signature=hoftGwvhf1HKENwfbl4iGACKjgo=",
 "C/shot05.png": f"{B}/kDQTkGYs0s9fDK2FtWBW/gNwxLJ2dvJwnhoqhxdvk/content.png?{D}ElevenLabs_image_seedream-5-lite_Tight%20close-up%20_2026-12-03T10%3A10%3A04.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_Tight%2520close-up%2520_2026-12-03T10%253A10%253A04.png&{E}&Signature=gp3One8UubAZY70vCjsMRRBxDCA=",
 "C/shot06.png": f"{B}/Ike9NP8l1FO0f3cZLZzs/2L6LCq21CIBy6G1KP4iY/content.png?{D}ElevenLabs_image_seedream-5-lite_A%20single%20desk%20l_2026-12-03T10%3A09%3A58.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_A%2520single%2520desk%2520l_2026-12-03T10%253A09%253A58.png&{E}&Signature=ktVwNXlNHQaB8Y-LlVUnOR6mFho=",
 "C/shot07.png": f"{B}/cl3DoZMnUuuz9xjYBu9D/tJpWNs8nLQXqLsAojwue/content.png?{D}ElevenLabs_image_seedream-5-lite_An%20old%20beige%20te_2026-12-03T10%3A10%3A21.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_An%2520old%2520beige%2520te_2026-12-03T10%253A10%253A21.png&{E}&Signature=ENQ78bu6OStlBEhcmc6RVFruD_I=",
 "C/shot08.png": f"{B}/QoqbsLrdzFHrSyBbKhrm/YxSMRXRV8gpBKccq5zry/content.png?{D}ElevenLabs_image_seedream-5-lite_A%20long%20row%20of%20e_2026-12-03T10%3A09%3A50.png%22%3B%20filename%2A%3DUTF-8%27%27ElevenLabs_image_seedream-5-lite_A%2520long%2520row%2520of%2520e_2026-12-03T10%253A09%253A50.png&{E}&Signature=f7sa00SYrBgWpA9OIJdAdMS2Iv0=",
 "A/vo.mp3": f"{B}/23Ls90JyNpoEniOQzZk5/ZXCqzWNOcMghJHI3Md2k/content.mp3?{E}&Signature=lpbsZHawFfFth8-wD8gQRGSWucQ=",
 "B/vo.mp3": f"{B}/nNDBFvYqtkCLfCt0vriH/8plW0V2pCw4vyKulMpYQ/content.mp3?{E}&Signature=9bkW87XlyqO9Yu2Dq3D9CRZeGhE=",
 "C/vo.mp3": f"{B}/XCxgs92A5JFkzoaSqK4i/xRhDGMejhlwNCyRXcCQT/content.mp3?{E}&Signature=Z8zzWtlOM4ar1FSYw72Rs2WgBT4=",
}


def urls_from_persisted(path: str) -> dict:
    """Read content_urls out of the persisted tool result.

    The file is [{"type":"text","text":"<the JSON as a string>"}], so it needs
    decoding twice. Regexing the raw bytes instead mangles the signature and
    every download 403s — the signature covers the whole query string.
    """
    outer = json.load(open(path))
    found = {}
    for item in outer:
        if item.get("type") != "text":
            continue
        inner = json.loads(item["text"])
        for g in inner.get("generations", []):
            dest = GEN2DEST.get(g.get("id"))
            url = g.get("content_url")
            if dest and url:
                found[dest] = url
    return found


def main() -> None:
    jobs = {}
    if os.path.exists(PERSISTED):
        jobs.update(urls_from_persisted(PERSISTED))
    else:
        print(f"!! persisted result missing: {PERSISTED}", file=sys.stderr)
    jobs.update(INLINE)

    missing = [d for d in list(GEN2DEST.values()) if d not in jobs]
    if missing:
        print("!! no URL found for:", missing, file=sys.stderr)

    fails = []
    for dest, url in sorted(jobs.items()):
        out = os.path.join("assets", dest)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        r = subprocess.run(["curl", "-sS", "-L", "--max-time", "180",
                            "-w", "%{http_code}", "-o", out, url],
                           capture_output=True, text=True)
        code = r.stdout.strip()[-3:]
        size = os.path.getsize(out) if os.path.exists(out) else 0
        ok = code == "200" and size > 20000
        if not ok:
            fails.append(dest)
        print(f"{'OK  ' if ok else 'FAIL'} {dest:<16} http={code} {size:>10,}B")

    print(f"\n{len(jobs) - len(fails)}/{len(jobs)} downloaded")
    if fails:
        raise SystemExit(f"failed: {fails}")


if __name__ == "__main__":
    main()
