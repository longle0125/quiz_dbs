"""Compile locally authored study notes into LearnPack v1 and quiz exchange formats."""
from pathlib import Path
import json, re, random, zipfile
from exercises import EXERCISES

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
TITLES = [
    ("Tổng quan quản trị mạng", "OAMP, FCAPS, Manager–Agent và cách NOC xử lý sự cố."),
    ("Dự phòng lớp 2", "Tính đường STP, hội tụ RSTP, EtherChannel và bảo vệ cổng."),
    ("Dự phòng lớp 3", "Gateway ảo, HSRP, VRRP, GLBP, tracking và chia tải."),
    ("Quy hoạch IP & VLAN", "Địa chỉ IPv4, VLSM, IPAM, trunk và định tuyến liên VLAN."),
    ("Giám sát & phân tích lưu lượng", "SNMP, MIB, RMON, NetFlow, sFlow, SPAN và Wireshark."),
    ("Hệ thống quản trị mạng", "Kiến trúc NMS, cảnh báo, dashboard, KPI và SLA."),
    ("Quản trị bảo mật mạng", "Phòng thủ nhiều lớp, ACL, firewall, 802.1X và AAA."),
    ("Cấu hình & tự động hóa", "Sao lưu, khôi phục, Git, Python, Netmiko và Ansible."),
    ("SDN & điện toán đám mây", "Ảo hóa, API, OpenFlow, ACI, SD-Access và NetDevOps."),
]
ROMAN = 'I II III IV V VI VII VIII IX'.split()


def save(name, obj):
    (WEB/name).write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding="utf-8")


def compile_course():
    sources = json.loads((WEB/'sources.json').read_text(encoding='utf-8'))
    essentials={}
    for row in (ROOT/'essentials.txt').read_text(encoding='utf-8').splitlines():
        if not row:continue
        lesson,term,summary=row.split('|')
        assert lesson not in essentials and term and summary
        essentials[lesson]=[term,summary]
    scenarios={}
    for txt in sorted((ROOT/'applied').glob('*.txt')):
        for line in txt.read_text(encoding='utf-8').splitlines():
            if not line or line.startswith('#'):continue
            lesson,question=line.split('|',1)
            scenarios.setdefault(lesson,[]).append('?'+question)
    mapped = {k:set() for k in sources}
    course = dict(format=1, id='co3151', title="CO3151 · Quản trị mạng", description="Ôn thi học kỳ 261",
                  language="python", version="1.0.0", theme={"accent":"#2255D6"}, sections=[])
    meta, seen, prompts = {}, set(), set()
    bank = dict(title="CO3151 · Quản trị mạng", lang="en", random=10, exam_count=60, exam_minutes=90, questions=[])
    quizapp, downs = [], []
    for c, (title, summary) in enumerate(TITLES,1):
        prefix=ROMAN[c-1]
        section = dict(id=f"ch-{c}",title=f"{prefix}. {title}",summary=summary,lessons=[])
        course['sections'].append(section)
        md = ["---","shuffleAnswers: true","---",""]
        for txt in sorted((ROOT/'content').glob(f"{c:02}*.txt")):
            for lesson in re.split(r'(?m)^#',txt.read_text(encoding='utf-8'))[1:]:
                first,*lines=lesson.strip().splitlines()
                key,name,refs,lead=first.split('|')
                assert key not in seen and re.fullmatch('[a-z0-9-]+',key),key
                seen.add(key)
                ref_list=[]
                for ref in refs.split():
                    file,span=ref.split(':')
                    a,b=map(int,[span.split('-')[0], span.split('-')[-1]])
                    assert 1<=a<=b<=sources[file]['pages'],ref
                    mapped[file].update(range(a,b+1))
                    ref_list.append([file,a,b])
                assert ref_list[0][0].split('.')[0]==prefix,(key,prefix)
                detail = dict(refs=ref_list,lead=lead,terms=[],applied=[])
                meta[key]=detail
                body=[lead]
                item=dict(id=key,title=name,practice=[])
                section['lessons'].append(item)
                for line_number,s in enumerate(lines+scenarios.get(key,[])):
                    if not s:continue
                    if s[0]=='?':
                        q,*options,why=s[1:].split('|')
                        assert len(options)==len(set(options))==4 and q not in prompts and why,(key,q)
                        prompts.add(q)
                        uid=key+'-q'+str(len(item['practice'])+1)
                        if line_number>=len(lines):
                            detail['applied'].append(uid)
                        good=options[0]
                        random.Random(uid).shuffle(options)
                        correct=options.index(good)
                        item['practice'].append(dict(type='quiz',id=uid,question=q,options=options,answer=correct,explanation=why))
                        bank['questions'].append(dict(topic=section['title'],text=q,answers=options,correct=[correct+1]))
                        quizapp.append(dict(question=q,options=options,correctAnswer=correct,explanation=why))
                        md.extend(['### '+q,'']+[f"1. [{'x' if j==correct else ' '}] {a}" for j,a in enumerate(options)]+[''])
                    elif s[0]=='!':
                        detail['warn']=s[1:]
                        body.append('> **Dễ nhầm** · '+s[1:])
                    elif s[0]=='>':
                        case,answer=s[1:].split('|')
                        detail.update(case=case,answer=answer)
                        body.extend(['### '+case,answer])
                    elif s[0]=='~':
                        detail['code']=s[1:].replace('\\n','\n')
                        body.append('''```\n'''+detail['code']+'''\n```''')
                    else:
                        term,desc=s.split('|')
                        detail['terms'].append([term,desc])
                        body.append('**'+term+'** · '+desc)
                assert detail['terms'] and detail['answer'] and detail['warn'] and len(item['practice'])>=3 and detail['applied'],key
                term,recap=essentials[key]
                detail['essential']=len(detail['terms'])
                detail['terms'].append(essentials[key])
                body.extend(['### '+term,recap])
                for ex in EXERCISES.values():
                    if ex['lesson']==key:item["practice"].append(ex['item'])
                body.append("**Đọc thêm theo số trang PDF**\n\n"+'\n'.join("- "+sources[f]['title']+f", tr. {a}"+(f"–{b}" if a!=b else "") for f,a,b in ref_list))
                item['body']='\n\n'.join(body)
        downs.append('\n'.join(md))
    for k,src in sources.items():
        if k in ['0','sy']:continue
        if k in ('cc1','cc2','py','tan','man'):
            assert mapped[k],k
        else:
            missing=set(range(1,src['pages']+1))-mapped[k]
            assert not missing,(k,missing)
    assert all(ex['lesson'] in seen for ex in EXERCISES.values())
    assert not (scenarios.keys()-seen), scenarios.keys()-seen
    assert essentials.keys()==seen
    save('course.json',course)
    save('study.json',meta)
    save('one-file.json',bank)
    save('quiz-app.json',{'questions':quizapp})
    save('quizdown.json',downs)
    save('examples.json',{k:v["cases"][0] for k,v in EXERCISES.items()})
    with zipfile.ZipFile(WEB/'co3151-learnpack.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
        z.write(WEB/'course.json','co3151/course.json')
    print(len(meta),"lessons,",len(prompts),"MCQ,",sum(len(x['terms']) for x in meta.values()),"cards,",len(EXERCISES),"Python exercises.")
    print("PDF page coverage by lesson, excluding introduction and syllabus:", {k:len(v) for k,v in mapped.items() if v})


if __name__ == "__main__":
    compile_course()
