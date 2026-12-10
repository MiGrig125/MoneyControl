from docx import Document
from docx.oxml.ns import qn
from pathlib import Path
from copy import deepcopy
import sys
sys.path.insert(0,'work/renderdeps')
import aspose.words as aw
x=Document('MoneyControl_Отчёт.docx');body=x.element.body;found=False
for el in list(body):
 text=''.join(el.itertext())
 if 'Приложение А.' in text:found=True
 if not found and el.tag!=qn('w:sectPr'):body.remove(el)
x.save('work/tail.docx')
d=aw.Document('work/tail.docx');print('tail pages',d.page_count)
o=aw.saving.ImageSaveOptions(aw.SaveFormat.PNG);o.horizontal_resolution=96;o.vertical_resolution=96
for i in range(d.page_count):o.page_set=aw.saving.PageSet(i);d.save(f'work/render/tail-{i+1}.png',o)
d.save('work/render/tail.pdf')
from PIL import Image,ImageDraw
paths=[Path(f'work/render/page-{i}.png') for i in range(1,15)]+[Path(f'work/render/tail-{i}.png') for i in range(1,d.page_count+1)]
cols=4;rows=(len(paths)+cols-1)//cols
canvas=Image.new('RGB',(cols*270,rows*400),'#ccd0d7');draw=ImageDraw.Draw(canvas)
for i,path in enumerate(paths):
 im=Image.open(path);im.thumbnail((260,370));xp=(i%cols)*270;yp=(i//cols)*400;canvas.paste(im,(xp,yp+22));draw.text((xp+5,yp+3),path.stem,fill='black')
canvas.save('work/contact-new.png')
