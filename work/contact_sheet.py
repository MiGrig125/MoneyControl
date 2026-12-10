from PIL import Image,ImageOps,ImageDraw
from pathlib import Path
paths=sorted(Path('work/render').glob('page-*.png'),key=lambda p:int(p.stem.split('-')[1]))
canvas=Image.new('RGB',(5*220,4*330),'#ccd0d7');draw=ImageDraw.Draw(canvas)
for i,p in enumerate(paths):
 im=Image.open(p);im.thumbnail((210,300));x=(i%5)*220;y=(i//5)*330;canvas.paste(im,(x,y+20));draw.text((x+5,y+3),str(i+1),fill='black')
canvas.save('work/contact.png')
import fitz
pdf=fitz.open('work/render/qa.pdf')
for i,page in enumerate(pdf):
 txt=page.get_text();print(i+1,len(txt),txt[:110].replace('\n',' / '),txt[-100:].replace('\n',' / '))
