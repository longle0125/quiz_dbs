"""Build the local keyword index for image-only lecture slides (dev task).
Requires Pillow, tesserocr and tessdata_fast/{vie,eng}.traineddata under .tools/tessdata.
No slides are uploaded. The web app does not require OCR libraries at run time.
"""
import json
import os
import sys
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import local

ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'web'
HELPERS=ROOT.parent/'.tools'
CACHE=HELPERS/'ocr-text'
sys.path[:0]=[str(HELPERS/'ocrpkgs'),str(HELPERS)]
os.environ['OMP_THREAD_LIMIT']='1'
from PIL import Image
import tesserocr as t
thread=local()


def ocr(file):
    key=file.stem
    out=CACHE/(key+'.txt')
    if not out.is_file():
        if not hasattr(thread,'api'):
            thread.api=t.PyTessBaseAPI(path=str(HELPERS/'tessdata'),lang='vie+eng',psm=t.PSM.SPARSE_TEXT)
        api=thread.api
        with Image.open(file) as im:
            api.SetImage(im)
            raw=api.GetUTF8Text()
        out.write_text(raw,encoding='utf-8')
    raw=out.read_text(encoding='utf-8')
    s=unicodedata.normalize('NFD',raw.casefold().replace('đ','d'))
    terms=re.findall('[a-z0-9_]{2,42}',re.sub(r'[\u0300-\u036f]','',s))
    return key,' '.join(dict.fromkeys(terms))


def main():
    CACHE.mkdir(exist_ok=True,parents=True)
    files=sorted((WEB/'slides').glob('*.webp'))
    out={}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for n,(key,data) in enumerate(pool.map(ocr,files),1):
            if data:out[key]=data
            if n%25==0:print(n,len(files),key,flush=True)
    path=WEB/'slide-index.json'
    path.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
    print('Indexed',len(out),'of',len(files),'slide and syllabus pages')


if __name__=='__main__':main()
