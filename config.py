"""
ShortFactory — criteria presets.

This is the "menu" the user picks from. Everything else in the pipeline is
driven by these dicts, so adding a new genre or look means adding one entry
here, not touching the renderer.
"""

# ----------------------------------------------------------------------------
# OUTPUT TARGETS
# ----------------------------------------------------------------------------
# max_sec is enforced by build.py. caption_y was chosen from each platform's
# safe area (top / bottom share left free): YouTube 0.10 / 0.22,
# TikTok 0.12 / 0.26, Reels 0.12 / 0.28.
PLATFORMS = {
    "youtube_shorts": {"w": 1080, "h": 1920, "fps": 30, "max_sec": 180, "caption_y": 0.60},
    "tiktok":         {"w": 1080, "h": 1920, "fps": 30, "max_sec": 600, "caption_y": 0.58},
    "instagram_reels":{"w": 1080, "h": 1920, "fps": 30, "max_sec": 90,  "caption_y": 0.57},
    # One file that is safe on all three at once (tightest safe area of each).
    "all_platforms":  {"w": 1080, "h": 1920, "fps": 30, "max_sec": 90,  "caption_y": 0.57},
}

# ----------------------------------------------------------------------------
# GENRES  — shape the story, not the look.
#   beats      : how many distinct shots/story beats to plan for
#   structure  : the narrative skeleton the script must follow
#   image_motifs: subject vocabulary fed into the image prompts
# ----------------------------------------------------------------------------
GENRES = {
    "nosleep_liminal": {
        "label": "Night-shift / liminal institutional horror",
        "structure": ["cold hook", "the mundane rule", "first break in the rule",
                      "escalation", "the impossible detail", "escape",
                      "the twist that proves it followed"],
        "image_motifs": "empty corridors, fluorescent tubes, stairwells, service doors, "
                        "waiting rooms, wheelchairs, staff lockers, exit signs",
        "narration_style": "first person, past tense, short flat sentences, no adjectives on the horror itself",
    },
    "haunted_place": {
        "label": "Haunted house / location",
        "structure": ["cold hook", "arrival", "the wrongness noticed",
                      "escalation", "confrontation", "the twist"],
        "image_motifs": "derelict farmhouse, peeling wallpaper, attic hatch, cellar steps, "
                        "net curtains, family photographs, long hallway, mirror",
        "narration_style": "first person, slow and specific, physical detail before dread",
    },
    "cosmic_dread": {
        "label": "Cosmic / existential dread",
        "structure": ["cold hook", "the anomaly", "the data that shouldn't exist",
                      "the scale reveal", "futility", "the twist"],
        "image_motifs": "radio telescope at night, deep ocean trench, star field, "
                        "abandoned research station, endless stairwell, impossible geometry",
        "narration_style": "calm, factual, scientific register that slowly cracks",
    },
    "creature": {
        "label": "Creature / something is out there",
        "structure": ["cold hook", "the sound", "the first glimpse",
                      "the chase", "the hiding place", "the twist"],
        "image_motifs": "pine forest at night, torch beam, treeline, animal tracks in mud, "
                        "trail camera footage, cabin window, frozen lake",
        "narration_style": "breathless, present tense in the chase, short fragments",
    },
    "cursed_object": {
        "label": "Cursed object / inheritance",
        "structure": ["cold hook", "how it arrived", "the rule it came with",
                      "breaking the rule", "the consequence", "the twist"],
        "image_motifs": "antique mirror, wind-up music box, dead relative's ring, "
                        "old polaroid, locked wooden box, doll, wedding photograph",
        "narration_style": "first person, almost affectionate about the object, then cold",
    },
    "sleep_paralysis": {
        "label": "Sleep paralysis / night visitor",
        "structure": ["cold hook", "the routine", "the first night",
                      "it gets closer", "the night it speaks", "the twist"],
        "image_motifs": "bedroom ceiling, doorway at night, bedside clock, curtains, "
                        "shadow on the wall, empty side of the bed, baby monitor",
        "narration_style": "intimate, close, second-person flickers ('you know the feeling')",
    },
    "backrooms": {
        "label": "Backrooms / wrong place",
        "structure": ["cold hook", "the wrong turn", "the realisation",
                      "walking too long", "the sound ahead", "the twist"],
        "image_motifs": "endless yellow rooms, damp carpet, humming strip lights, "
                        "service tunnel, car park level with no exit, identical doors",
        "narration_style": "flat, disoriented, obsessed with time and distance",
    },
    "folk_horror": {
        "label": "Folk horror / village ritual",
        "structure": ["cold hook", "the welcome", "the custom explained",
                      "the date approaches", "the ritual", "the twist"],
        "image_motifs": "harvest field at dusk, stone church, wicker figure, village hall, "
                        "standing stones, masked procession, cold hearth",
        "narration_style": "polite outsider narrating, dread in what's left unsaid",
    },
    "true_crime_eerie": {
        "label": "Unsolved / eerie true-crime register",
        "structure": ["cold hook", "the person", "the last known movement",
                      "what the tape shows", "what was never explained", "the twist"],
        "image_motifs": "police tape, roadside at night, CCTV timestamp, missing poster, "
                        "motel door, empty car with door open, evidence bag",
        "narration_style": "documentary, sourced-sounding, dates and times, no melodrama",
        "note": "Use invented names and places only — never real cases or real people.",
    },
    "ai_horror": {
        "label": "Machine / AI horror",
        "structure": ["cold hook", "the system", "the first anomaly in the logs",
                      "it anticipates", "the shutdown attempt", "the twist"],
        "image_motifs": "server room, blinking rack LEDs, CRT terminal, camera lens, "
                        "smart speaker in a dark room, cable runs, empty office at night",
        "narration_style": "technical, logs and timestamps, clinical until the end",
    },
}

# ----------------------------------------------------------------------------
# VISUAL STYLES — shape the look, not the story.
#   prompt_suffix : appended to every image prompt
#   sheet_suffix  : optional; the same look worded for a character reference sheet
#   grade         : ffmpeg colour grade
#   grain / vignette / flicker / bloom : film emulation strength
# ----------------------------------------------------------------------------
VISUAL_STYLES = {
    "cinematic_35mm": {
        "label": "Cinematic 35mm horror (A24-ish)",
        "prompt_suffix": ("shot on 35mm anamorphic, shallow depth of field, volumetric haze, "
                          "motivated practical lighting, deep crushed blacks, desaturated teal "
                          "and sickly green palette, heavy film grain, cinematic horror still, "
                          "no text, no watermark, no people facing camera"),
        "grade": "curves=b='0/0.03 0.5/0.47 1/0.95':r='0/0 0.5/0.48 1/0.97',eq=saturation=0.72:contrast=1.14",
        "grain": 9, "vignette": 0.26, "flicker": 0.012, "bloom": 0.18,
        "accent": "&H0030E0F5&",   # amber (ASS = BGR)
    },
    "analog_vhs": {
        "label": "Analog VHS / found footage (1994)",
        "prompt_suffix": ("1990s VHS camcorder footage, interlaced scanlines, chromatic bleed, "
                          "low resolution, timestamp burn-in aesthetic, harsh on-camera flash, "
                          "muddy blacks, tape warp, horror found footage still, no text overlay"),
        "grade": "eq=saturation=0.85:contrast=1.2:brightness=-0.02,chromashift=cbh=3:crh=-3",
        "grain": 22, "vignette": 0.34, "flicker": 0.045, "bloom": 0.10,
        "accent": "&H00FFFFFF&",
    },
    "cold_clinical": {
        "label": "Cold clinical (hospital / lab / institutional)",
        "prompt_suffix": ("hard fluorescent overhead lighting, clinical white and pale green, "
                          "wet reflective linoleum, sterile institutional architecture, "
                          "wide symmetrical composition, fine grain, horror still, no people, no text"),
        "grade": "eq=saturation=0.55:contrast=1.22,colorbalance=bs=0.06:gm=0.04",
        "grain": 7, "vignette": 0.20, "flicker": 0.055, "bloom": 0.24,
        "accent": "&H00F5F0C0&",
    },
    "moonlit_woods": {
        "label": "Moonlit woods / rural night",
        "prompt_suffix": ("moonlight through pine canopy, cold blue night, ground fog, "
                          "single torch beam, silhouetted treeline, long lens compression, "
                          "natural grain, horror still, no people facing camera, no text"),
        "grade": "eq=saturation=0.65:contrast=1.16,colorbalance=bs=0.14:rs=-0.05",
        "grain": 11, "vignette": 0.32, "flicker": 0.008, "bloom": 0.14,
        "accent": "&H00D0F0A0&",
    },
    "grayscale_dread": {
        "label": "Black and white dread",
        "prompt_suffix": ("black and white photograph, high contrast silver gelatin print, "
                          "deep shadow, single hard light source, grainy monochrome, "
                          "unsettling composition, horror still, no text"),
        "grade": "hue=s=0,eq=contrast=1.32:brightness=-0.03",
        "grain": 15, "vignette": 0.30, "flicker": 0.018, "bloom": 0.20,
        "accent": "&H00FFFFFF&",
    },
    "neon_noir": {
        "label": "Neon noir / urban night",
        "prompt_suffix": ("rain-slick city street at night, sodium and magenta neon reflections, "
                          "wet asphalt, steam from vents, anamorphic flares, high contrast, "
                          "cinematic horror still, no readable text, no people facing camera"),
        "grade": "eq=saturation=1.08:contrast=1.18,colorbalance=rs=0.07:bs=0.10",
        "grain": 10, "vignette": 0.28, "flicker": 0.022, "bloom": 0.32,
        "accent": "&H00F060C0&",
    },
    "thermal_cctv": {
        "label": "CCTV / night-vision surveillance",
        "prompt_suffix": ("infrared security camera view, monochrome green night vision, "
                          "high angle wide lens distortion, sensor noise, blown highlights, "
                          "empty room, horror surveillance still, no text overlay"),
        "grade": "hue=s=0,colorbalance=gm=0.26:gh=0.18,eq=contrast=1.26",
        "grain": 26, "vignette": 0.38, "flicker": 0.030, "bloom": 0.12,
        "accent": "&H0040FF40&",
    },
    "illustrated": {
        "label": "Illustrated — graphic-novel comic art (no film grain) [TIKTOK STORY FORMAT]",
        "prompt_suffix": ("graphic novel illustration, bold black ink outlines of varying "
                          "weight, flat cel shading with hard-edged shadows, limited "
                          "desaturated slate blue and teal palette with warm amber accents, "
                          "large expressive eyes with bright white sclera, gritty "
                          "printed-comic texture, full scene illustration, no panels, "
                          "no borders, no text, no lettering, no watermark"),
        # the sheet itself IS panels, so it cannot use the "no panels" wording above
        "sheet_suffix": ("graphic novel illustration, bold confident black ink outlines of "
                         "varying weight, flat cel shading with hard-edged shadows, a limited "
                         "desaturated palette of slate blue, teal and cool grey with warm amber "
                         "accents, large expressive eyes with bright white sclera and small "
                         "dark pupils, gritty printed-comic texture"),
        # Illustration already carries its own palette; film emulation fights it.
        # Grain in particular makes flat cel shading look like a bad scan.
        "grade": "eq=saturation=1.03:contrast=1.04",
        "grain": 0, "vignette": 0.10, "flicker": 0.0, "bloom": 0.06,
        "accent": "&H002020E0&",   # red, to match the format's one-red-word captions
    },
    "restrained": {
        "label": "Restrained — natural grade, light grain, no showy effects [LESS FLASHY]",
        "prompt_suffix": ("naturalistic lighting, understated colour, shot on 35mm, "
                          "shallow depth of field, quiet unsettling composition, "
                          "fine grain, horror still, no text, no watermark"),
        # barely-there grade: lift the blacks a touch, pull a little saturation
        "grade": "eq=saturation=0.86:contrast=1.06",
        "grain": 4, "vignette": 0.16, "flicker": 0.003, "bloom": 0.08,
        "accent": "&H00E8E8E8&",   # near-white: no colour pop on the captions
    },
    "oil_painting_dread": {
        "label": "Painted / storybook dread",
        "prompt_suffix": ("dark romantic oil painting, visible impasto brushwork, chiaroscuro, "
                          "muted ochre and bitumen palette, candlelit, unsettling folk art, "
                          "gallery varnish texture, no text"),
        "grade": "eq=saturation=0.80:contrast=1.10,colorbalance=rs=0.05:gm=0.03",
        "grain": 6, "vignette": 0.30, "flicker": 0.006, "bloom": 0.22,
        "accent": "&H0060C0E0&",
    },
}

# ----------------------------------------------------------------------------
# CAPTION STYLES
# ----------------------------------------------------------------------------
CAPTION_STYLES = {
    "tiktok_punch": {
        "label": "TikTok punch — big bold, active word in colour",
        "font": "Montserrat", "bold": -1, "size": 96, "outline": 7, "shadow": 3,
        "base": "&H00FFFFFF&", "active": None,      # None = use the visual style's accent
        "words_per_card": 3, "uppercase": True, "pop": True,
    },
    "blood": {
        "label": "Blood — white with red active word",
        "font": "Montserrat", "bold": -1, "size": 96, "outline": 7, "shadow": 3,
        "base": "&H00FFFFFF&", "active": "&H002020E0&",
        "words_per_card": 3, "uppercase": True, "pop": True,
    },
    "one_word": {
        "label": "One word at a time — maximum retention",
        "font": "Montserrat", "bold": -1, "size": 124, "outline": 9, "shadow": 4,
        "base": "&H00FFFFFF&", "active": None,
        "words_per_card": 1, "uppercase": True, "pop": True,
    },
    "comic_red": {
        "label": "Comic red — 2 big words, active word in red [TIKTOK STORY FORMAT]",
        "font": "Montserrat", "bold": -1, "size": 104, "outline": 8, "shadow": 3,
        "base": "&H00FFFFFF&", "active": "&H002020E0&",
        "words_per_card": 2, "uppercase": True, "pop": True,
    },
    "quiet": {
        "label": "Quiet — bold but calm; no colour pop, no bounce [LESS FLASHY]",
        "font": "Poppins", "bold": -1, "size": 78, "outline": 5, "shadow": 2,
        "base": "&H00FFFFFF&", "active": "&H00FFFFFF&",
        "words_per_card": 4, "uppercase": False, "pop": False,
    },
    "clean_sub": {
        "label": "Clean subtitle — documentary / true-crime look",
        "font": "Poppins", "bold": -1, "size": 68, "outline": 4, "shadow": 2,
        "base": "&H00FFFFFF&", "active": "&H00FFFFFF&",
        "words_per_card": 6, "uppercase": False, "pop": False,
    },
    "typewriter": {
        "label": "Typewriter — case-file / report feel",
        "font": "DejaVu Sans Mono", "bold": -1, "size": 62, "outline": 4, "shadow": 2,
        "base": "&H00FFFFFF&", "active": None,
        "words_per_card": 5, "uppercase": True, "pop": False,
    },
    "none": {"label": "No captions", "disabled": True},
}

# ----------------------------------------------------------------------------
# PACING — how long each shot holds, and the camera-move vocabulary
# ----------------------------------------------------------------------------
# Pacing changes how far the camera travels and how long a dissolve lasts. Shot
# LENGTH comes only from how many stills a video has (more stills = shorter shots).
PACING = {
    "slow_burn": {"label": "Slow burn (long holds, creeping moves)",
                  "move_scale": 0.7, "trans_sec": 0.7},
    "standard":  {"label": "Standard (balanced)",
                  "move_scale": 1.0, "trans_sec": 0.45},
    "rapid":     {"label": "Rapid (hard cuts, retention-optimised)",
                  "move_scale": 1.35, "trans_sec": 0.0},
}

# ----------------------------------------------------------------------------
# SOUND BEDS — procedural, costs nothing
# ----------------------------------------------------------------------------
SOUND_BEDS = {
    "creepy_music": {"label": "Creepy music - dissonant pad that tightens, drone, heartbeat [DEFAULT]",
                     "drone": 0.60, "hiss": 0.25, "pulse": 0.40, "music": 0.90,
                     "riser": True, "stingers": True},
    "sub_drone":    {"label": "Deep sub drone", "drone": 0.85, "hiss": 0.30,
                     "pulse": 0.35, "riser": True, "stingers": True},
    "room_tone":    {"label": "Room tone only (quiet, documentary)", "drone": 0.30, "hiss": 0.45,
                     "pulse": 0.0, "riser": False, "stingers": False},
    "heartbeat":    {"label": "Accelerating heartbeat", "drone": 0.55, "hiss": 0.25,
                     "pulse": 0.95, "riser": True, "stingers": True},
    "tape_hum":     {"label": "Tape hum + mains buzz (VHS)", "drone": 0.45, "hiss": 0.70,
                     "pulse": 0.10, "riser": False, "stingers": True},
    "silence":      {"label": "No bed — voice only", "drone": 0.0, "hiss": 0.0,
                     "pulse": 0.0, "riser": False, "stingers": False},
}

# ----------------------------------------------------------------------------
# VOICES — verified present on this workspace (ids from creative_list_voices)
# ----------------------------------------------------------------------------
VOICES = {
    "james": {
        "voice_id": "EkK5I93UQWFDigLMpZcX",
        "label": "James — Husky, Engaging and Bold (deep US narrator) [DEFAULT]",
        "model": "eleven_v4",
    },
    "james_marshall": {
        "voice_id": "52kr5hcaYuzG0TawIW4e",
        "label": "James Marshall — cinematic baritone, deliberate pauses",
        "model": "eleven_v4",
    },
    "james_spillane": {
        "voice_id": "JYS55IxaZjstFRi7f2Uv",
        "label": "James A. Spillane — mature US narrator, dramatic range",
        "model": "eleven_v4",
    },
    "james_earl": {
        "voice_id": "HK3xkNbHTfHbcqlp7mXo",
        "label": "James Earl — older, resonant, audiobook weight",
        "model": "eleven_v4",
    },
    "james_british": {
        "voice_id": "XeVF8tGt58dp5qkNhJex",
        "label": "James — British, calm, informative (documentary register)",
        "model": "eleven_v4",
    },
}

# ----------------------------------------------------------------------------
# ENCODE QUALITY — film grain is incompressible, so this is the real lever on
# file size. All three look the same after a platform re-encode; pick by how
# much you want to upload from a phone.
# ----------------------------------------------------------------------------
# preset "faster" (was "medium"): measured on grainy test footage it encodes
# 27-52% faster at the same file size, and scores equal or slightly higher on
# PSNR/SSIM (the bitrate cap, not the preset, decides quality on grain).
QUALITY = {
    "high":     {"label": "High (~9 Mbps, ~75 MB/min) — archival master",
                 "crf": 21, "maxrate": "9M", "bufsize": "18M", "preset": "faster"},
    "balanced": {"label": "Balanced (~6 Mbps, ~50 MB/min) [DEFAULT]",
                 "crf": 22, "maxrate": "6M", "bufsize": "12M", "preset": "faster"},
    "light":    {"label": "Light (~4 Mbps, ~33 MB/min) — fast mobile upload",
                 "crf": 23, "maxrate": "4M", "bufsize": "8M", "preset": "faster"},
}

# ----------------------------------------------------------------------------
# CREDIT PRICES — measured on this account at 9:16 / 2K (README "Cost model").
# 1 credit = $0.0002. Voice: ~930 credits for ~900 characters (tags included).
# bytedance-seedream-5.5 is the default for every shot and for new character sheets;
# gemini-3-pro-image is the proven sheet model and the one for a real close-up.
# REFERENCE_CREDITS is added to each still that has the character sheet wired in
# (Seedream 5.5: 98 plain, 127 with the sheet, measured 8 Dec 2026).
# ----------------------------------------------------------------------------
IMAGE_CREDITS = {"bytedance-seedream-5.5": 98, "gemini-3-pro-image": 1218}
REFERENCE_CREDITS = 29
# Animated shot: a still turned into a clip. Measured with estimate_only on 10 Dec 2026 (9:16 still as
# start frame; audio on or off costs the same). LTX-2 Fast 6 s 1080p is the cheapest: 1,454 credits. The rest per
# clip: Kling 2.5 Turbo 5 s 2,121, Veo 3.1 Lite 2,424, Wan 2.6 3,030, Seedance 2.5 Flash 4 s 480p 3,408,
# Seedance 2 Mini 4,581. The clip is made from a still that is paid for anyway, so it is added on top.
VIDEO_MODEL = "ltx-v2-fast"
VIDEO_CREDITS = {"ltx-v2-fast": 1455}
CLIP_SECONDS = 6
VOICE_CREDITS_PER_CHAR = 1.03
USD_PER_CREDIT = 0.0002

DEFAULTS = {
    "platform": "all_platforms",
    "genre": "nosleep_liminal",
    "visual_style": "illustrated",
    "caption_style": "comic_red",
    "pacing": "standard",
    "sound_bed": "creepy_music",
    "voice": "james",
    "shots": 12,   # 10 Dec 2026: 12 instead of 14 (about 250 credits less per part)
    "animate": 0,  # off (owner, 10 Dec 2026: look at clips after the first months of data); --animate 3 = hook shot + 2, +4,365 credits a part
    # settled decision (8 Dec 2026): one model for every shot, FLUX is dropped
    "image_model": "bytedance-seedream-5.5",
    "character_sheet_model": "bytedance-seedream-5.5",  # proven alternative: gemini-3-pro-image
    "quality": "balanced",   # the menu marks balanced [DEFAULT]; high is ~50% bigger files
}


def menu() -> str:
    """Human-readable list of every choice, for printing to the user."""
    out = []
    for name, table in (("GENRE", GENRES), ("VISUAL STYLE", VISUAL_STYLES),
                        ("CAPTION STYLE", CAPTION_STYLES), ("PACING", PACING),
                        ("SOUND BED", SOUND_BEDS), ("VOICE", VOICES),
                        ("PLATFORM", PLATFORMS), ("QUALITY", QUALITY)):
        out.append(f"\n{name}")
        for key, val in table.items():
            lbl = val.get("label", key) if isinstance(val, dict) else key
            out.append(f"  {key:<20} {lbl}")
    return "\n".join(out)


if __name__ == "__main__":
    print(menu())
