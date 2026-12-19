"""Manifest discovery, read-only LearnPack adapter and exam blueprints for the shell."""
import json
from pathlib import Path
import random
import re

ROOT = Path(__file__).resolve().parent
WEB = ROOT / 'web'
SUBJECTS = ROOT / 'subjects'
PACKS = WEB / 'learnpack' / 'packs'
ID = re.compile(r'[a-z][a-z0-9-]{0,47}')
FEATURES = {'library','sqlLab','erdDraw','databaseTools','papers','pythonLab'}
ICONS = ['book','network','workflow','pencil-line','boxes','file-text','brain','compass','chart-column']


def load(path):
    return json.loads(path.read_text(encoding='utf8'))


def short_text(text):
    """Plain text for the recap. Rich Markdown remains in LearnPack."""
    text = re.sub(r'!\[.*?\]\(.+?\)', '', text)
    text = re.sub(r'\[([^]]+)\]\(.+?\)', r'\1', text)
    text = re.sub(r'^[#>]+\s*', '', text)
    return text.replace('**','').replace(chr(96),'').strip()


def recap(lesson):
    body = lesson.get('body', '')
    parts = re.split(r'^### ', body, flags=re.M)
    points = re.findall(r'^\*\*(.+?)\*\* · (.+)$', parts[0], re.M)
    case, _, solution = (parts[1] if len(parts)>1 else '').partition('\n')
    trap = re.search(r'^> \*\*Dễ nhầm\*\* · (.+)$', body, re.M)
    solution = solution.split('\n>')[0]
    reading = body.partition('**Đọc thêm theo số trang PDF**')[2]
    if not points:
        paragraphs = [short_text(p) for p in re.split(r'\n\s*\n', parts[0]) if p.strip()]
        points = [(lesson['title'],p) for p in paragraphs if p][:10]
    return dict(id=lesson['id'], title=lesson['title'], refs=[], qs=[],
                points=[[short_text(t),short_text(v)] for t,v in points],
                case=short_text(case), solution=short_text(solution),
                trap=short_text(trap[1]) if trap else '',
                reading=[line[2:] for line in reading.splitlines() if line.startswith('- ')])


def from_pack(pack, manifest):
    chapters, lessons, questions, code = [], [], [], []
    icons = manifest.get('chapterIcons') or ICONS
    for i,section in enumerate(pack['sections'],1):
        chapters.append(dict(id=i, title=re.sub(r'^[IVX]+\.\s+', '', section['title']),
                             icon=icons[(i-1)%len(icons)], desc=section.get('summary','')))
        for item in section['lessons']:
            lesson = dict(recap(item), ch=i)
            lessons.append(lesson)
            for task in item.get('practice',[]):
                if task['type']=='code' and task.get('language', pack.get('language'))=='python':
                    code.append(dict(id=task['id'],title=task['title'],ch=i,lesson=item['id'],
                                     prompt=task.get('prompt','')))
                if task['type']!='quiz':
                    continue
                q = dict(id=task['id'],lesson=item['id'],ch=i,kind='choice',ref=[],
                         prompt=task['question'],options=task['options'],answer=task['answer'],
                         why=task.get('explanation',''),hard=task.get('hard'))
                if not 2 <= len(q['options']) <= 5 or type(q['answer']) is not int or not 0 <= q['answer'] < len(q['options']):
                    raise ValueError(f"Unsupported quiz in {pack['id']}: {q['id']}")
                questions.append(q)
                lesson['qs'].append(q['id'])
    return dict(chapters=chapters,lessons=lessons,questions=questions,code=code)


def choice_forms(subject, course):
    """Deal each chapter across the forms. A question appears at most once."""
    exam = subject['exam']
    n, size = exam['count'], exam['size']
    choices = [q for q in course['questions'] if q['kind']=='choice']
    if type(n) is not int or type(size) is not int or n < 1 or size < 1 or n*size>len(choices):
        raise ValueError(f"Not enough questions for {subject['id']}")
    rng = random.Random(subject['id']+'-exams-v1')
    piles = []
    for chapter in course['chapters']:
        items = [q['id'] for q in choices if q['ch']==chapter['id']]
        rng.shuffle(items)
        piles.append(items)
    # Proportional sampling also covers later chapters when the bank is larger than the exams.
    bank = [qid for _,qid in sorted(((j+.5)/len(pile),qid)
            for pile in piles for j,qid in enumerate(pile))]
    if len(bank)>n*size:
        bank=[bank[int((i+.5)*len(bank)/(n*size))] for i in range(n*size)]
    # Interleave by chapter, shifting the first recipient to share remainders.
    selected=set(bank)
    bank=[qid for pile in piles for qid in pile if qid in selected]
    forms=[]
    for i in range(n):
        ids=bank[i::n]
        rng.shuffle(ids)
        n_ch=len({q['ch'] for q in choices if q['id'] in ids})
        forms.append(dict(id=f'quiz{i+1}', title=f'Đề mô phỏng {i+1:02d}', ids=ids, scheme='equal',
                          minutes=exam['minutes'], detail=f'{len(ids)} trắc nghiệm',
                          desc=f'Tổng hợp {n_ch} chương · Chấm tự động', icon=ICONS[i%len(ICONS)]))
    return forms


def glossary(path,course):
    """One definition per course, multiple lesson references. Resolve forward links in a second pass."""
    if not path.is_file():
        return {}
    by_id={lesson['id']:lesson for lesson in course['lessons']}
    terms,topics={},{}
    topic=None
    for line_no,raw in enumerate(path.read_text(encoding='utf8').splitlines(),1):
        line=raw.strip()
        if not line or line.startswith('//'):
            continue
        if line.startswith('#'):
            topic,_,example=line[1:].partition('|')
            if topic not in by_id or topic in topics:
                raise ValueError(f'Unknown or duplicate concept lesson {path}:{line_no}')
            lesson=by_id[topic]
            topics[topic]=dict(title=lesson['title'],ch=lesson['ch'],example=example,concepts=[],related=[])
            continue
        name,*fields=line.removeprefix('+').split('|')
        if not name or topic is None:
            raise ValueError(f'Invalid concept {path}:{line_no}')
        if fields:
            if len(fields) not in (2,3) or not fields[1] or name in terms:
                raise ValueError(f'Invalid or duplicated definition at {path}:{line_no} ({name})')
            aliases=fields[2].split('~') if len(fields)==3 else []
            terms[name]=[name,fields[0],fields[1],topic,aliases]
        topics[topic]['related' if line.startswith('+') else 'concepts'].append(name)
    if set(topics)!=set(by_id):
        raise ValueError(f'Incomplete glossary {path}: {set(topics)^set(by_id)}')
    for key,lesson in topics.items():
        names=lesson['concepts']+lesson['related']
        if not lesson['concepts'] or len(set(names))!=len(names) or not set(names)<=terms.keys():
            raise ValueError(f'Invalid terms in {key}: {set(names)-terms.keys()}')
    return dict(terms=list(terms.values()),lessons=topics)


def read_catalog(root=SUBJECTS, packs=PACKS):
    subjects, courses, forms, concepts = {}, {}, {}, {}
    for path in sorted(root.glob('*/subject.json')):
        meta=load(path)
        key=meta['id']
        if (not ID.fullmatch(key) or key!=path.parent.name or meta['pack']!=key
            or not re.fullmatch(r'#[a-fA-F0-9]{6}', meta['accent'])
            or not re.fullmatch(r'zstudy\.[\w-]+\.v1', meta['storage'])
            or not set(meta['features'])<=FEATURES or meta['content'] not in ('native','learnpack')):
            raise ValueError(f'Invalid manifest: {path}')
        if any(m['storage']==meta['storage'] for m in subjects.values()):
            raise ValueError(f'Duplicate storage namespace for {key}')
        pack=load(packs/(key+'.json'))
        if pack['id']!=key:
            raise ValueError(f'Wrong pack id for {key}')
        course=load(WEB/'course.json') if meta['content']=='native' else from_pack(pack,meta)
        ids=[v['id'] for part in ('lessons','questions','code') for v in course.get(part,[])]
        if (not course['chapters'] or not course['lessons'] or not course['questions'] or
            any(not c['lessons'] for c in pack['sections']) or
            len(set(ids))!=len(ids) or any(not re.fullmatch(r'[\w-]+',v) for v in ids)):
            raise ValueError(f'Invalid content IDs or empty course for {key}')
        if not all(l['qs'] and l['points'] for l in course['lessons']):
            raise ValueError(f'Each lesson needs a summary and a quiz in {key}')
        if meta['exam']['forms']=='fixed':
            exams=load(path.parent/'exams.json')
        elif meta['exam']['forms']=='choice':
            exams=choice_forms(meta,course)
        else:
            raise ValueError(f'Unsupported exam format for {key}')
        meta['counts'] = dict(chapters=len(course['chapters']),lessons=len(course['lessons']),
                              questions=len(course['questions']),code=len(course.get('code',[])),exams=len(exams))
        concepts[key]=glossary(path.parent/'concepts.txt',course)
        meta['counts']['concepts']=len(concepts[key].get('terms',[]))
        subjects[key]=meta
        courses[key]=course
        forms[key]=exams
    if sum(bool(m.get('default')) for m in subjects.values())!=1:
        raise ValueError('Select exactly one default subject')
    return subjects,courses,forms,concepts


SUBJECT_MAP, COURSES, FORMS, CONCEPTS = read_catalog()
DEFAULT = next(m['id'] for m in SUBJECT_MAP.values() if m.get('default'))
CATALOG = dict(default=DEFAULT, subjects=sorted(SUBJECT_MAP.values(),key=lambda s:s['id']!=DEFAULT))
