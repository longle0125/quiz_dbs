"""Compile and validate the study material. Python 3.10+, standard library."""
import hashlib
import json
from collections import Counter
from pathlib import Path
import re
import random

ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'web'
INPUT=ROOT/'content'
SOURCES=json.loads((WEB/'sources.json').read_text(encoding='utf8'))
CHAPTERS=[
 ('Tổng quan hệ cơ sở dữ liệu','DBMS, lược đồ và độc lập dữ liệu','database','1.1 · 1.3'),
 ('Mô hình ER và EER','Thực thể, liên kết và kế thừa','workflow','2.1'),
 ('Mô hình quan hệ và đại số','Khóa, ánh xạ và các phép toán quan hệ','table-2','1.2 · 2.2'),
 ('SQL cơ bản và nâng cao','Truy vấn, thủ tục, hàm và trigger','code-xml','3.1 · 3.2'),
 ('Phụ thuộc hàm và chuẩn hóa','Bao đóng, khóa, 1NF đến BCNF và phân rã','git-fork','2.3'),
 ('Lưu trữ và chỉ mục','Phân khối, tổ chức tệp và cây B+','hard-drive','1.2 · 4.2'),
 ('Bảo mật cơ sở dữ liệu','DAC, MAC, RBAC và kiểm soát dòng tin','shield-check','3.3 · 4.1'),
 ('Big Data và NoSQL','Dữ liệu lớn và lựa chọn mô hình lưu trữ','boxes','4.2'),
]
lessons=[]
questions=[]
written=[]
def checkref(ref):
    name,page=ref.split(':')
    assert 1<=int(page)<=SOURCES[name]['pages'], ref
    return ref

def question(line,lesson):
    meta,prompt,*opts,why=line.split('|')
    meta,*args=meta.split()
    hard=meta.endswith('*')
    page=meta.strip('*')
    ref=page if ':' in page else lesson['refs'][0].split(':')[0]+':'+page
    refs=[checkref(ref)]
    fig=None
    for arg in args:
        if arg.startswith('@'):
            fig=arg[1:]
        else:
            refs.append(checkref(arg))
    qid=lesson['id']+'-'+str(len(lesson['qs'])+1)
    q=dict(id=qid,lesson=lesson['id'],ch=lesson['ch'],hard=hard,ref=list(dict.fromkeys(refs)),
           prompt=prompt.replace('~','\n'),why=why.replace('~','\n'),fig=fig)
    if len(opts)==1:
        q.update(kind='short',accept=opts[0].split('/'))
    else:
        assert len(opts)==4 and len(set(opts))==4,(qid,line)
        answer=opts[0]
        random.Random(qid).shuffle(opts)
        q.update(kind='choice',options=opts,answer=opts.index(answer))
    lesson['qs'].append(qid)
    questions.append(q)

def compile_course():
    for ch in range(1,9):
        for ln,line in enumerate((INPUT/f'{ch}.txt').read_text(encoding='utf8').splitlines(),1):
            line=line.strip()
            if not line or line.startswith('//'):continue
            try:
                if line.startswith('#'):
                    slug,title,slide,book,*extra=line[1:].split('|')
                    lesson=dict(id=slug,ch=ch,title=title,refs=list(map(checkref,[slide,'book:'+book,*extra])),
                                points=[],qs=[])
                    assert slide[0]==str(ch) and re.fullmatch('[a-z0-9-]+',slug)
                    lessons.append(lesson)
                elif line.startswith('+'):
                    key,value=line[1:].split('|')
                    lesson['points'].append([key,value])
                elif line.startswith('='):
                    case,solution=line[1:].split('|')
                    lesson.update(case=case,solution=solution.replace('~','\n'))
                elif line.startswith('!'):
                    lesson.update(trap=line[1:])
                elif line.startswith('%'):
                    lesson['figure']=line[1:]
                else:question(line,lesson)
            except Exception as e:
                raise RuntimeError(f'{ch}.txt line {ln} / {line}') from e
        for l in [l for l in lessons if l['ch']==ch]:
            assert l.get('case') and l.get('trap') and len(l['points'])>=2 and len(l['qs'])>=3,l['id']
    for path in sorted(INPUT.glob('written*.txt')):
        for block in path.read_text(encoding='utf8').split('##')[1:]:
            header,prompt,answer,rubric=block.strip().split('\n--\n')
            slug,lid,title,tag,*refs=header.strip().split('|')
            l=next(l for l in lessons if l['id']==lid)
            fig=next((x[1:] for x in refs if x.startswith('@')),None)
            criteria=rubric.splitlines()
            assert len(criteria)>=2 and len(prompt)>30 and len(answer)>40,slug
            written.append(dict(id=slug,lesson=lid,ch=l['ch'],title=title,tag=tag,fig=fig,
                ref=[checkref(x) for x in refs if not x.startswith('@')],kind='write',
                prompt=prompt,why=answer,rubric=criteria,hard=True))
    ids=[x['id'] for x in lessons+questions+written]
    assert len(set(ids))==len(ids), Counter(ids).most_common(3)
    assert len(set(x['prompt'] for x in questions))==len(questions)
    course=dict(chapters=[dict(id=i,title=t,desc=d,icon=ic,lo=lo) for i,(t,d,ic,lo) in enumerate(CHAPTERS,1)],
                lessons=lessons,questions=questions+written)
    (WEB/'course.json').write_text(json.dumps(course,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print(len(lessons),'lessons,',len(questions),'objective,',len(written),'written,',sum(bool(q['fig']) for q in questions+written),'diagrams')
    print(Counter(q['ch'] for q in questions), Counter(q['kind'] for q in questions))

if __name__=='__main__':compile_course()
