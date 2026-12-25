import sys
from pathlib import Path
from PIL import Image,ImageDraw
d=Path(sys.argv[1]);names=sys.argv[3:] or sorted(p.stem for p in d.glob('*.jpg'));c=3 if len(names)>4 else 2;w=640 if c==3 else 900;h=w*9//16
o=Image.new('RGB',(c*w,-(-len(names)//c)*h));D=ImageDraw.Draw(o)
for i,n in enumerate(names):
    x,y=i%c*w,i//c*h;o.paste(Image.open(d/(n+'.jpg')).resize((w,h)),(x,y));D.rectangle((x,y,x+130,y+14),fill='black');D.text((x+3,y+1),n,fill='white')
o.save(sys.argv[2],quality=85)
