#!/usr/bin/env python3
"""Dot Farm icon set — Sunny Farm flat storybook style.
One style for every icon: thick dark-brown outline (#43301A),
warm cream / grass / soil palette, soft ground shadow, no text.
Regenerate:  python3 make_icons.py   (needs cairosvg)
Outputs 512x512 transparent PNGs next to the SVGs in assets/.
"""
import pathlib, cairosvg

OUT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(__file__).resolve().parent
OUT.mkdir(parents=True, exist_ok=True)
SRC.mkdir(parents=True, exist_ok=True)

O = "#43301A"          # outline
CREAM = "#FFF6E3"
GRASS = "#7AB648"
LEAF = "#4E9A3D"
LEAF_L = "#8FC97A"
SOIL = "#C89B6A"
WOOD = "#8B5A2B"
WOOD_L = "#B07A3F"
GOLD = "#FFC93C"
GOLD_D = "#F0A500"
PINK = "#FFB3C1"
PINK_D = "#F27D93"
RED = "#E4573D"
WHITE = "#FFFFFF"

def svg(body, shadow=True):
    sh = '<ellipse cx="256" cy="436" rx="150" ry="26" fill="#43301A" opacity="0.12"/>' if shadow else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
            f'{sh}{body}</svg>')

def el(tag, **kw):
    attrs = " ".join(f'{k.replace("_","-")}="{v}"' for k, v in kw.items())
    return f"<{tag} {attrs}/>"

def circ(cx, cy, r, fill, sw=14, stroke=O):
    return el("circle", cx=cx, cy=cy, r=r, fill=fill, stroke=stroke, stroke_width=sw)
def ell(cx, cy, rx, ry, fill, sw=14, stroke=O, extra=""):
    return el("ellipse", cx=cx, cy=cy, rx=rx, ry=ry, fill=fill, stroke=stroke, stroke_width=sw) if extra == "" else f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def rect(x, y, w, h, fill, rx=18, sw=14, stroke=O):
    return el("rect", x=x, y=y, width=w, height=h, rx=rx, fill=fill, stroke=stroke, stroke_width=sw)
def poly(points, fill, sw=14, stroke=O):
    return el("polygon", points=points, fill=fill, stroke=stroke, stroke_width=sw, stroke_linejoin="round")
def path(d, fill, sw=14, stroke=O, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def line(x1, y1, x2, y2, stroke=O, sw=14):
    return el("line", x1=x1, y1=y1, x2=x2, y2=y2, stroke=stroke, stroke_width=sw, stroke_linecap="round")

def eyes(cx, cy, dx=52, r=13, pr=6):
    return (circ(cx-dx, cy, r, WHITE, sw=8) + circ(cx+dx, cy, r, WHITE, sw=8)
            + circ(cx-dx, cy+2, pr, O, sw=0) + circ(cx+dx, cy+2, pr, O, sw=0))
def cheek(cx, cy):
    return circ(cx, cy, 16, "#FF9AA8", sw=0)

ICONS = {}

def add(name, body, shadow=True):
    ICONS[name] = svg(body, shadow)

# ---------- farm ----------
add("seedling",
    path("M256 380 C256 300 256 240 256 190", "none", sw=18)
    + path("M256 260 C190 260 150 210 148 150 C210 150 250 190 256 260Z", LEAF_L)
    + path("M256 220 C322 220 362 170 364 110 C302 110 262 150 256 220Z", LEAF)
    + ell(256, 400, 130, 34, SOIL))
add("corn",
    path("M150 300 C150 380 200 420 256 420 C312 420 362 380 362 300 L362 220 C362 150 312 110 256 110 C200 110 150 150 150 220 Z", "#FFD94A")
    + "".join(circ(x, y, 9, "#F0A500", sw=0) for x in (200, 256, 312) for y in (170, 230, 290, 350))
    + path("M150 300 C120 340 110 400 130 440 C170 420 180 360 178 300Z", LEAF)
    + path("M362 300 C392 340 402 400 382 440 C342 420 332 360 334 300Z", LEAF_L)
    + path("M256 420 L256 452", LEAF, sw=16))
add("fertilizer",
    rect(196, 120, 120, 260, "#7ED0C5", rx=28)
    + rect(196, 240, 120, 140, "#3FA98F", rx=0, sw=0, stroke="none")
    + rect(226, 72, 60, 60, "#5B8C5A", rx=12)
    + rect(216, 190, 80, 90, CREAM, rx=12)
    + path("M236 232 L276 232 M236 258 L276 258", LEAF, sw=10, stroke=LEAF))
add("pig-baby",
    circ(176, 150, 42, PINK_D) + circ(336, 150, 42, PINK_D)
    + circ(176, 150, 20, "#FFD3DC", sw=8) + circ(336, 150, 20, "#FFD3DC", sw=8)
    + circ(256, 250, 132, PINK)
    + ell(256, 290, 58, 44, PINK_D) + circ(238, 290, 9, O, sw=0) + circ(274, 290, 9, O, sw=0)
    + eyes(256, 210) + cheek(150, 280) + cheek(362, 280))
add("pig",
    ell(256, 300, 165, 110, PINK)
    + circ(392, 250, 78, PINK) + circ(392, 250, 78, "none", sw=0)
    + poly("360,180 392,130 424,180", PINK_D)
    + ell(430, 262, 34, 26, PINK_D) + circ(424, 262, 6, O, sw=0) + circ(438, 262, 6, O, sw=0)
    + circ(372, 226, 12, WHITE, sw=8) + circ(372, 228, 5, O, sw=0)
    + rect(150, 380, 26, 52, PINK_D, rx=10) + rect(330, 380, 26, 52, PINK_D, rx=10)
    + path("M96 300 C70 290 70 260 96 258", "none", sw=14)
    + circ(150, 200, 18, PINK_D, sw=10))
add("sheep-baby",
    circ(256, 240, 118, WHITE)
    + circ(160, 200, 52, WHITE, sw=10) + circ(352, 200, 52, WHITE, sw=10)
    + circ(160, 300, 52, WHITE, sw=10) + circ(352, 300, 52, WHITE, sw=10)
    + ell(256, 268, 62, 78, "#5A4632")
    + circ(238, 252, 10, WHITE, sw=0) + circ(274, 252, 10, WHITE, sw=0)
    + circ(238, 254, 5, O, sw=0) + circ(274, 254, 5, O, sw=0)
    + ell(256, 296, 16, 10, "#3A2E22", sw=0))
add("sheep",
    ell(256, 300, 160, 105, WHITE)
    + circ(160, 250, 58, WHITE, sw=10) + circ(352, 250, 58, WHITE, sw=10)
    + circ(180, 340, 52, WHITE, sw=10) + circ(330, 340, 52, WHITE, sw=10)
    + circ(400, 250, 68, "#5A4632") + poly("368,200 392,150 420,196", "#5A4632")
    + circ(416, 240, 10, WHITE, sw=0) + circ(416, 242, 5, O, sw=0)
    + ell(448, 272, 14, 9, "#3A2E22", sw=0)
    + rect(170, 380, 24, 52, "#5A4632", rx=10) + rect(320, 380, 24, 52, "#5A4632", rx=10))
add("wool",
    circ(256, 256, 130, "#FFF1F5")
    + path("M150 220 C200 180 310 180 362 220", "#F2C6D4", sw=12, stroke="#F2C6D4")
    + path("M140 270 C200 230 320 230 372 270", "#F2C6D4", sw=12, stroke="#F2C6D4")
    + path("M150 320 C210 280 310 280 362 320", "#F2C6D4", sw=12, stroke="#F2C6D4")
    + path("M360 340 C420 360 440 410 420 450", "#F2C6D4", sw=12, stroke="#F2C6D4"))
add("meat",
    ell(250, 280, 150, 110, "#D96A5F")
    + ell(250, 280, 115, 80, "#E88A7A", sw=0, stroke="none")
    + circ(360, 200, 44, CREAM) + circ(344, 184, 16, CREAM, sw=8) + circ(376, 184, 16, CREAM, sw=8))
add("egg",
    path("M256 100 C330 100 372 190 372 280 C372 360 320 410 256 410 C192 410 140 360 140 280 C140 190 182 100 256 100Z", CREAM)
    + circ(210, 220, 12, "#E8D9B8", sw=0) + circ(290, 280, 10, "#E8D9B8", sw=0) + circ(240, 330, 9, "#E8D9B8", sw=0))
add("tractor",
    rect(120, 230, 190, 110, RED, rx=20)
    + rect(250, 150, 110, 110, "#BFE8F5", rx=16)
    + rect(250, 150, 110, 110, "none", sw=14)
    + circ(185, 360, 58, "#3A2E22") + circ(185, 360, 26, "#D9D9D9", sw=10)
    + circ(345, 375, 42, "#3A2E22") + circ(345, 375, 18, "#D9D9D9", sw=10)
    + rect(100, 300, 40, 26, GOLD, rx=10))
add("pen",
    rect(96, 180, 320, 34, WOOD_L, rx=12) + rect(96, 300, 320, 34, WOOD_L, rx=12)
    + rect(120, 140, 44, 220, WOOD, rx=12) + rect(234, 140, 44, 220, WOOD, rx=12) + rect(348, 140, 44, 220, WOOD, rx=12))
add("warehouse",
    poly("96,250 256,120 416,250", RED)
    + rect(120, 250, 272, 160, "#C96F3B", rx=8)
    + rect(206, 290, 100, 120, "#8B5A2B", rx=8)
    + path("M206 290 L306 410 M306 290 L206 410", CREAM, sw=10)
    + circ(256, 210, 16, CREAM, sw=8))
add("butcher",
    poly("150,150 330,150 330,280 150,280", "#C9CDD3")
    + circ(180, 215, 14, "#8A939E", sw=0) + circ(240, 215, 14, "#8A939E", sw=0) + circ(300, 215, 14, "#8A939E", sw=0)
    + rect(330, 190, 110, 52, WOOD, rx=16))
add("pet-house",
    path("M256 110 L400 230 L400 250 L112 250 L112 230 Z", "#E8B04B")
    + rect(140, 250, 232, 150, WOOD_L, rx=10)
    + ell(256, 400, 52, 52, "#5B3A1E", sw=0) + path("M256 348 A52 52 0 0 1 308 400 L204 400 A52 52 0 0 1 256 348Z", "#7A4A21")
    + circ(330, 300, 10, O, sw=0))

# ---------- animals / pets ----------
add("rat",
    ell(250, 300, 150, 95, "#9AA0A6")
    + circ(380, 240, 70, "#9AA0A6") + circ(380, 240, 70, "none", sw=0)
    + circ(350, 180, 34, "#B9BEC4") + circ(350, 180, 16, PINK, sw=8)
    + circ(398, 228, 11, WHITE, sw=8) + circ(398, 230, 5, O, sw=0)
    + ell(438, 252, 16, 10, PINK, sw=8)
    + path("M110 320 C60 340 50 390 80 420", "none", sw=14, stroke="#C98A8A")
    + rect(160, 370, 22, 50, "#7A7F85", rx=10) + rect(300, 370, 22, 50, "#7A7F85", rx=10))
add("lobster",
    ell(256, 290, 70, 110, RED)
    + path("M256 180 L256 120", RED, sw=18)
    + circ(226, 130, 10, O, sw=0) + circ(286, 130, 10, O, sw=0)
    + circ(150, 200, 52, RED) + circ(362, 200, 52, RED)
    + circ(150, 200, 22, "#FF8A70", sw=8) + circ(362, 200, 22, "#FF8A70", sw=8)
    + path("M210 380 L180 440 M256 395 L256 450 M302 380 L332 440", RED, sw=16)
    + path("M200 300 L312 300 M205 340 L307 340", "#B73A26", sw=8, stroke="#B73A26"))
add("weasel",
    circ(256, 260, 128, "#B07A3F")
    + circ(170, 160, 36, "#8B5A2B") + circ(342, 160, 36, "#8B5A2B")
    + ell(256, 300, 78, 62, CREAM)
    + eyes(256, 240) + ell(256, 300, 18, 12, O, sw=0)
    + rect(176, 96, 160, 44, "#2E2A26", rx=10) + rect(196, 20, 120, 88, "#2E2A26", rx=14)
    + rect(196, 84, 120, 16, GOLD, rx=6, sw=0, stroke="none"))
add("lizard",
    path("M110 300 C110 220 190 170 280 180 C370 190 420 240 420 300 C420 350 380 380 320 380 L180 380 C140 380 110 350 110 300Z", "#5FA85A")
    + circ(210, 220, 34, WHITE, sw=10) + circ(210, 222, 12, O, sw=0)
    + path("M380 300 L420 285 L420 320Z", WHITE)
    + circ(340, 330, 8, "#3E7A3A", sw=0) + circ(300, 340, 8, "#3E7A3A", sw=0) + circ(260, 340, 8, "#3E7A3A", sw=0)
    + path("M150 200 L170 170 L190 200 M210 185 L230 155 L250 185", "#3E7A3A", sw=10, stroke="#3E7A3A"))

# ---------- stats / ui ----------
add("strength",
    rect(120, 226, 60, 60, "#5A6B7A", rx=14) + rect(332, 226, 60, 60, "#5A6B7A", rx=14)
    + rect(96, 196, 34, 120, "#7A8A99", rx=12) + rect(382, 196, 34, 120, "#7A8A99", rx=12)
    + rect(180, 240, 152, 32, "#8A939E", rx=12))
add("agility",
    path("M120 180 C220 150 320 190 400 160", "#7ED0C5", sw=26, stroke="#7ED0C5")
    + path("M120 256 C220 226 320 266 400 236", "#5AB8AD", sw=26, stroke="#5AB8AD")
    + path("M120 332 C220 302 320 342 400 312", "#3FA98F", sw=26, stroke="#3FA98F"))
add("vitality",
    path("M256 400 C140 320 110 230 150 170 C185 120 250 140 256 190 C262 140 327 120 362 170 C402 230 372 320 256 400Z", "#E4573D"))
add("toughness",
    path("M256 110 L380 160 L380 260 C380 350 320 410 256 440 C192 410 132 350 132 260 L132 160 Z", "#5A8FD6")
    + path("M200 260 L246 306 L316 220", CREAM, sw=20, stroke=CREAM))
add("luck",
    circ(210, 200, 52, LEAF) + circ(302, 200, 52, LEAF) + circ(210, 292, 52, LEAF) + circ(302, 292, 52, LEAF)
    + path("M256 300 C256 360 270 400 300 430", LEAF, sw=16))
add("shield", path("M256 110 L380 160 L380 260 C380 350 320 410 256 440 C192 410 132 350 132 260 L132 160 Z", "#5A8FD6")
    + path("M200 260 L246 306 L316 220", CREAM, sw=20, stroke=CREAM))
add("tophat", rect(136, 300, 240, 52, "#2E2A26", rx=12) + rect(166, 170, 180, 140, "#2E2A26", rx=16)
    + rect(166, 266, 180, 22, GOLD, rx=8, sw=0, stroke="none"))
add("coin",
    circ(256, 256, 140, GOLD) + circ(256, 256, 104, GOLD_D, sw=10)
    + poly("256,180 276,232 332,236 288,270 304,326 256,296 208,326 224,270 180,236 236,232", "#FFF1B8", sw=8))
add("shop",
    path("M120 150 L400 150 L370 320 L150 320Z", "#7FB3D5")
    + path("M150 320 L370 320", "#5A8FD6", sw=14)
    + circ(180, 380, 30, "#3A2E22") + circ(330, 380, 30, "#3A2E22")
    + path("M120 150 L100 110 L150 110", "#5A8FD6", sw=16))
add("build",
    rect(196, 110, 120, 90, "#8A939E", rx=16)
    + rect(236, 190, 40, 210, WOOD_L, rx=14))
add("market",
    path("M256 130 C200 130 170 180 170 230 C170 300 210 350 256 380 C302 350 342 300 342 230 C342 180 312 130 256 130Z", "#F5D67A")
    + path("M170 230 C210 210 302 210 342 230", GOLD_D, sw=12, stroke=GOLD_D)
    + path("M210 150 L256 110 L302 150", GOLD_D, sw=14, stroke=GOLD_D))
add("storage",
    rect(120, 190, 272, 190, "#D9A05B", rx=12)
    + poly("120,190 190,120 322,120 392,190", "#E8B96F")
    + path("M256 190 L256 380", "#B07A3F", sw=12, stroke="#B07A3F"))
add("pets",
    circ(256, 260, 122, "#FFD94A")
    + poly("200,160 220,120 240,158", "#FFB300") + poly("272,158 292,120 312,160", "#FFB300")
    + circ(216, 250, 12, WHITE, sw=8) + circ(296, 250, 12, WHITE, sw=8)
    + circ(216, 252, 5, O, sw=0) + circ(296, 252, 5, O, sw=0)
    + poly("236,280 276,280 256,312", "#F27D2D"))
add("mail",
    rect(96, 170, 320, 200, CREAM, rx=16)
    + path("M96 186 L256 300 L416 186", "#E4573D", sw=16)
    + circ(256, 290, 26, RED))
add("basket",
    path("M120 220 L392 220 L370 400 C368 420 350 430 330 430 L182 430 C162 430 144 420 142 400Z", "#C89B6A")
    + path("M120 220 C120 160 180 130 256 130 C332 130 392 160 392 220", WOOD, sw=18)
    + path("M150 280 L360 280 M155 340 L355 340", "#A9743F", sw=10, stroke="#A9743F"))
add("lock",
    rect(156, 230, 200, 160, GOLD, rx=20)
    + path("M196 230 L196 180 C196 130 316 130 316 180 L316 230", "#8A939E", sw=26)
    + circ(256, 290, 20, O, sw=0) + rect(248, 300, 16, 40, O, rx=8, sw=0, stroke="none"))
add("trash",
    path("M150 170 L362 170 L350 400 C348 420 332 430 312 430 L200 430 C180 430 164 420 162 400Z", "#9AA0A6")
    + rect(130, 140, 252, 34, "#7A7F85", rx=12)
    + path("M210 230 L210 370 M256 230 L256 370 M302 230 L302 370", "#5A6068", sw=12, stroke="#5A6068"))
add("timer",
    circ(256, 256, 140, CREAM) + circ(256, 256, 104, WHITE, sw=0, stroke="none")
    + path("M256 256 L256 170 M256 256 L320 290", O, sw=18)
    + circ(256, 256, 14, RED, sw=0))
add("swords",
    poly("170,380 350,160 372,182 192,402", "#DDE3E8")
    + poly("342,380 162,160 140,182 320,402", "#C9CDD3")
    + rect(140, 370, 70, 34, WOOD, rx=12) + rect(302, 370, 70, 34, WOOD, rx=12)
    + circ(362, 168, 16, GOLD, sw=10) + circ(150, 168, 16, GOLD, sw=10))
add("trophy",
    path("M170 120 L342 120 L342 220 C342 290 300 330 256 330 C212 330 170 290 170 220Z", GOLD)
    + path("M170 150 L120 150 C120 210 150 240 185 245 M342 150 L392 150 C392 210 362 240 327 245", GOLD_D, sw=16, stroke=GOLD_D)
    + rect(236, 330, 40, 50, GOLD_D, rx=8) + rect(196, 380, 120, 30, GOLD, rx=10))
add("backpack",
    rect(150, 150, 212, 250, "#E8823D", rx=60)
    + rect(150, 250, 212, 70, "#D96A2D", rx=20, sw=0, stroke="none")
    + rect(216, 110, 80, 60, "#C96A2D", rx=20)
    + circ(256, 285, 26, GOLD, sw=10))
add("bowl",
    path("M120 240 L392 240 C392 330 330 380 256 380 C182 380 120 330 120 240Z", "#7FB3D5")
    + ell(256, 240, 136, 30, "#FFD94A")
    + circ(210, 225, 18, "#E4573D", sw=8) + circ(290, 220, 18, LEAF, sw=8) + circ(250, 210, 14, "#FF9AA8", sw=8))
add("star",
    poly("256,120 292,210 390,214 316,274 340,372 256,322 172,372 196,274 122,214 220,210", GOLD))
add("pencil",
    poly("150,360 340,170 372,202 182,392", "#FFC93C")
    + poly("150,360 182,392 132,402", "#F2C6B8")
    + poly("340,170 372,202 392,172 362,142", "#5A6068"))
add("party",
    poly("256,110 340,380 172,380", "#E4573D")
    + path("M200 250 L312 250 M220 300 L292 300", CREAM, sw=12, stroke=CREAM)
    + circ(180, 160, 12, GOLD, sw=0) + circ(340, 180, 12, "#7ED0C5", sw=0) + circ(360, 280, 10, PINK, sw=0))
add("bolt", poly("290,90 170,280 240,280 210,420 340,220 262,220", GOLD))
add("crit",
    poly("256,90 282,180 372,150 310,226 400,256 310,286 372,362 282,332 256,422 230,332 140,362 202,286 112,256 202,226 140,150 230,180", "#FF8A3D"))
add("sad",
    circ(256, 250, 130, "#BFE8F5")
    + circ(216, 240, 12, O, sw=0) + circ(296, 240, 12, O, sw=0)
    + path("M210 320 C240 300 272 300 302 320", O, sw=12)
    + path("M320 300 C340 330 330 360 312 368 C296 374 282 356 290 336Z", "#5AB8E8", sw=10))
add("eyes",
    circ(190, 256, 62, WHITE) + circ(322, 256, 62, WHITE)
    + circ(200, 260, 26, "#5A8FD6", sw=0) + circ(332, 260, 26, "#5A8FD6", sw=0)
    + circ(200, 260, 12, O, sw=0) + circ(332, 260, 12, O, sw=0))
add("ninja",
    circ(256, 256, 130, "#3A3F4A")
    + rect(140, 220, 232, 70, "#2E2A26", rx=30, sw=0, stroke="none")
    + circ(200, 255, 18, WHITE, sw=0) + circ(312, 255, 18, WHITE, sw=0)
    + circ(200, 255, 8, O, sw=0) + circ(312, 255, 8, O, sw=0)
    + path("M220 320 L292 320", "#9AA0A6", sw=10, stroke="#9AA0A6"))

for name, data in ICONS.items():
    (SRC / f"{name}.svg").write_text(data)
    cairosvg.svg2png(bytestring=data.encode(), write_to=str(OUT / f"{name}.png"),
                     output_width=512, output_height=512)
    print(name, (OUT / f"{name}.png").stat().st_size)
print(f"done: {len(ICONS)} icons -> {OUT}")
