"""Create a synthetic PDF used only by the offline browser regression test."""
from pathlib import Path
import sys
import fitz

out=Path(sys.argv[1] if len(sys.argv)>1 else "tests/fixtures")
out.mkdir(parents=True,exist_ok=True)
doc=fitz.open()
for n in range(1,184):
    page=doc.new_page(width=612,height=842 if n==182 else 792)
    for box in [(25,20,270,200),(300,350,560,530),(30,650,250,780)]:
        page.draw_rect(fitz.Rect(*box),color=(0,.2,.6),fill=(.85,.94,1),width=2)
    page.insert_text((40,55),f"Synthetic test source page {n}",fontsize=14)
doc.save(out/"offline-fixture.pdf")
