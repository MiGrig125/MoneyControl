import sys
sys.path.insert(0,'work/renderdeps')
import aspose.words as aw
from pathlib import Path
Path('work/render').mkdir(exist_ok=True)
d=aw.Document('MoneyControl_Отчёт.docx')
print('pages',d.page_count)
options=aw.saving.ImageSaveOptions(aw.SaveFormat.PNG)
options.horizontal_resolution=96;options.vertical_resolution=96
for i in range(d.page_count):
 options.page_set=aw.saving.PageSet(i)
 d.save(f'work/render/page-{i+1}.png',options)
d.save('work/render/qa.pdf')

