from pathlib import Path
from zipfile import ZipFile
z=ZipFile('work/MoneyControl-before-redesign.zip')
for p in Path('MoneyControl/MoneyControl').rglob('*'):
 if p.is_file():
  key='MoneyControl/'+p.relative_to('MoneyControl/MoneyControl').as_posix()
  print(p, 'old-copy' if key in z.namelist() and p.read_bytes()==z.read(key) else 'different')
