from pathlib import Path
from copy import deepcopy
from docx import Document
from docx.oxml.ns import qn
from PIL import Image,ImageDraw
import sys
sys.path.insert(0,'work/renderdeps')
import aspose.words as aw
folder=Path('work/render-new');folder.mkdir(exist_ok=True)
paths=[]
for prefix,heading in [('main',None),('details','1.8.')]:
 if heading:
  x=Document('MoneyControl_Отчёт.docx');found=False
  for el in list(x.element.body):
   if heading in ''.join(el.itertext()):found=True
   if not found and el.tag!=qn('w:sectPr'):x.element.body.remove(el)
  source='work/report-details.docx';x.save(source)
 else:source='MoneyControl_Отчёт.docx'
 d=aw.Document(source);print(prefix,d.page_count)
 options=aw.saving.ImageSaveOptions(aw.SaveFormat.PNG);options.horizontal_resolution=96;options.vertical_resolution=96
 for i in range(d.page_count):
  options.page_set=aw.saving.PageSet(i);out=folder/f'{prefix}-{i+1}.png';d.save(str(out),options);paths.append(out)
 d.save(str(folder/f'{prefix}.pdf'))
cols=5;rows=(len(paths)+cols-1)//cols
im=Image.new('RGB',(cols*230,rows*340),'#cbd0d9');draw=ImageDraw.Draw(im)
for i,path in enumerate(paths):
 pic=Image.open(path);pic.thumbnail((220,312));x=i%cols*230;y=i//cols*340;im.paste(pic,(x,y+20));draw.text((x+5,y+2),path.stem,fill='black')
im.save(str(folder/'contact.png'))
