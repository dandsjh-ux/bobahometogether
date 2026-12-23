# python tools/sheet.py out.png a.png b.png ...   joins screenshots two or three across
import sys
from PIL import Image
o,*f=sys.argv[1:]; n=len(f); c=2 if n<=4 else 3; W=1600//c; ims=[Image.open(x).convert('RGB') for x in f]; H=max(int(i.height*W/i.width) for i in ims); r=(n+c-1)//c
s=Image.new('RGB',(W*c,H*r)); [s.paste(i.resize((W,int(i.height*W/i.width))),((k%c)*W,(k//c)*H)) for k,i in enumerate(ims)]; s.save(o)
