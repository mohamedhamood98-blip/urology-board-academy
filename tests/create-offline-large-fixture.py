"""Create a synthetic 3.6 MB test PDF (no medical or user data)."""
from pathlib import Path
import sys,io,random,fitz
from PIL import Image
out=Path(sys.argv[1] if len(sys.argv)>1 else "tests/fixtures")
out.mkdir(parents=True,exist_ok=True)
rng=random.Random(42)
img=Image.frombytes("RGB",(1100,1100),rng.randbytes(1100*1100*3))
b=io.BytesIO()
img.save(b,format="PNG")
doc=fitz.open()
for i in range(4):
    p=doc.new_page(width=612,height=792)
    p.insert_text((42,50),f"Synthetic PDF page {i+1}",fontsize=20)
    if i==0:
        p.insert_image(fitz.Rect(25,90,580,645),stream=b.getvalue())
doc.save(out/"offline-large-fixture.pdf")
