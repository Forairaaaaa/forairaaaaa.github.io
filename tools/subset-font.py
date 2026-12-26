"""Build the local reading face from Adobe's SourceHanSerifCN-VF.ttf."""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
src = root / "src"
files = [root / "index.html", src / "Home.tsx", src / "gallery.ts", *src.glob("*.json")]
text = "".join(path.read_text(encoding="utf-8") for path in files)
# The reading face covers mixed Chinese, model numbers and Latin text.
codes = set(range(0x20, 0x7f)) | {ord(c) for c in text if ord(c) >= 0xa0}
font = TTFont(sys.argv[1], recalcTimestamp=False)
missing = codes - font.getBestCmap().keys()
if missing:
    raise SystemExit("Missing glyphs: " + "".join(map(chr, sorted(missing))))

options = subset.Options()
options.name_IDs = ["*"]
options.name_languages = ["*"]
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=codes)
subsetter.subset(font)

# Rename the derived font and all its named instances. Retain Adobe's notices.
for record in font["name"].names:
    name = record.toUnicode()
    if record.nameID in (1, 4):
        record.string = "Forair Serif SC".encode(record.getEncoding())
    elif "SourceHanSerifCNVF" in name:
        record.string = name.replace("SourceHanSerifCNVF", "ForairSerifSC").encode(record.getEncoding())

font.flavor = "woff2"
font.save(src / "fonts" / "forair-serif-sc.woff2")
