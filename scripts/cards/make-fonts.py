"""Cuts the fonts of the link pictures down to the letters that the site uses, and measures them.

The server that draws the pictures has no fonts of its own, so without these every word is missing.
Run it again only to change the font or to add letters:

    npm pack geist && tar xzf geist-*.tgz
    pip install fonttools
    python3 scripts/cards/make-fonts.py package/dist/fonts/geist-sans
"""
import base64
import json
import sys
import tempfile
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

OUT = Path("src/lib/cards/fonts")
# Latin with accents, and the punctuation, arrows and signs in our own texts
LETTERS = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2027), 0x2030, 0x2032, 0x2033]
LETTERS += [0x2039, 0x203A, 0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2248, 0x2264, 0x2265]

widths, fonts = {}, {}
for weight in ("Medium", "Bold"):
    options = subset.Options(layout_features=["kern"], notdef_outline=True)
    font = subset.load_font(f"{sys.argv[1]}/Geist-{weight}.ttf", options)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=LETTERS)
    cut.subset(font)
    path = Path(tempfile.mkdtemp()) / f"Geist-{weight}.ttf"
    subset.save_font(font, str(path), options)

    font = TTFont(path)
    size, advances = font["head"].unitsPerEm, font["hmtx"]
    widths[weight] = {
        chr(code): round(advances[glyph][0] / size, 3) for code, glyph in sorted(font.getBestCmap().items())
    }
    fonts[weight] = base64.b64encode(path.read_bytes()).decode()
    print(path.name, path.stat().st_size, "bytes", font["name"].getDebugName(1), font["OS/2"].usWeightClass)
(OUT / "widths.json").write_text(json.dumps(widths, ensure_ascii=False, separators=(",", ":")) + "\n")
# As text in the code, because a font file would have to be copied to the server separately
(OUT / "fonts.json").write_text(json.dumps(fonts, indent="\t") + "\n")
