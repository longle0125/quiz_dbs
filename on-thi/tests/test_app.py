"""Run with python -B -m unittest discover -s tests in the on-thi directory."""
from pathlib import Path
import hashlib
import json
import sys
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from server import Handler, Server, SOURCES
from sql_lab import LabError, process, same
from sql_tasks import TASKS
from sql_data import SETS

class Content(unittest.TestCase):
    def test_sources(self):
        seen=set()
        for key,doc in SOURCES.items():
            with self.subTest(doc=key):
                pdf=ROOT/'library'/(key+'.pdf')
                self.assertEqual(doc['sha'],hashlib.sha256(pdf.read_bytes()).hexdigest())
                self.assertNotIn(doc['sha'],seen)
                seen.add(doc['sha'])
                pages=json.loads((ROOT/'library/text'/(key+'.json')).read_text(encoding='utf8'))
                self.assertEqual(doc['pages'],len(pages))
                self.assertTrue(all(0<p<=doc['pages'] for _,_,p in doc['toc']))
        self.assertTrue({'sy','lab','book','1','2A','2B','3A','3B','4A','4B','5','6','7','8'} <= set(SOURCES))
        for prefix in ('ZIP 1','ZIP 2'):
            self.assertTrue(any(doc['source'].startswith(prefix) for doc in SOURCES.values()))

    def checkref(self,r):
        doc,p=r.split(':')
        self.assertTrue(0<int(p)<=SOURCES[doc]['pages'], r)

    def test_content(self):
        course=json.loads((ROOT/'web/course.json').read_text(encoding='utf8'))
        lessons=course['lessons']
        questions=course['questions']
        all_ids=[x['id'] for x in lessons+questions+list(TASKS.values())]+list(SOURCES)
        self.assertEqual(len(all_ids),len(set(all_ids)))
        self.assertEqual({l['ch'] for l in lessons},set(range(1,9)))
        self.assertTrue(len(lessons)>=48 and len(questions)>=289)
        for lesson in lessons:
            self.assertTrue(lesson['points'] and lesson['case'] and lesson['solution'] and lesson['trap'])
            self.assertEqual(lesson['qs'],[q['id'] for q in questions if q['kind']!='write' and q['lesson']==lesson['id']])
            for r in lesson['refs']:self.checkref(r)
        for q in questions:
            self.assertTrue(q['prompt'] and q['why'] and q['ref'])
            self.assertEqual(q['ch'],next(l['ch'] for l in lessons if l['id']==q['lesson']))
            if q['kind']=='choice':
                self.assertEqual(len(set(q['options'])),len(q['options']))
                self.assertIn(q['answer'],range(len(q['options'])))
            elif q['kind']=='short':
                self.assertTrue(all(x.isdigit() or (x.isalpha() and x.isupper()) for x in q['accept']))
            else:
                self.assertTrue(len(q['rubric'])>=2)
            for r in q['ref']:self.checkref(r)
            if q.get('fig') and ':' in q['fig']:self.checkref(q['fig'])
        for t in TASKS.values():
            for r in t['source']:self.checkref(r)

def grade(k,code):
    return process(dict(id=k,code=code,check=True))

class SQL(unittest.TestCase):
    def test_roundtrip(self):
        self.assertGreaterEqual(len(TASKS),24)
        for k,t in TASKS.items():
            with self.subTest(task=k):
                out=grade(k,t['solution'])
                self.assertTrue(out['passed'],out['tests'])
                self.assertEqual(len(out['tests']),len(SETS[t['db']][3]))
                self.assertGreaterEqual(len(out['tests']),4)

    def test_alternatives(self):
        # Alternative correct queries, including different projection labels and physical order.
        self.assertTrue(grade('s01',"SELECT s.MaSV AS Id, Ten FROM SinhVien s WHERE Khoa IN ('CSE') ORDER BY 1;")['passed'])
        self.assertTrue(grade('s05',"SELECT m.MaMH, (SELECT COUNT(*) FROM DangKy d WHERE d.MaMH=m.MaMH) FROM MonHoc m ORDER BY 1 DESC")['passed'])
        self.assertTrue(grade('s06',"SELECT s.MaSV, s.Ten FROM SinhVien s LEFT JOIN DangKy d USING(MaSV) WHERE d.MaSV IS NULL")['passed'])
        self.assertTrue(grade('s08',"WITH best AS (SELECT MaMH, MaSV, Diem, DENSE_RANK() OVER (PARTITION BY MaMH ORDER BY Diem DESC) AS n FROM DangKy WHERE Diem IS NOT NULL) SELECT MaMH, MaSV, Diem FROM best WHERE n=1")['passed'])
        self.assertTrue(grade('s13',"UPDATE DangKy SET Diem=MIN(10, Diem+0.5) WHERE MaMH='DB'")['passed'])

    def test_common_errors(self):
        cases=[
          ('s01',"SELECT MaSV, Ten FROM SinhVien WHERE Khoa='CSE' ORDER BY 1 DESC"),
          ('s01',"SELECT MaSV, Ten FROM SinhVien WHERE Khoa='CSE'"),
          ('s03',"SELECT MaSV, MaMH FROM DangKy WHERE Diem=NULL"),
          ('s04',TASKS['s04']['solution'].replace('>=5','>5')),
          ('s05',TASKS['s05']['solution'].replace('COUNT(d.MaSV)','COUNT(*)')),
          ('s08',"SELECT MaMH, MaSV, MAX(Diem) FROM DangKy GROUP BY MaMH"),
          ('s09',"SELECT MaSV FROM DangKy WHERE MaMH='DB'"),
          ('s10',TASKS['s10']['solution'].replace('WHERE NOT EXISTS','WHERE EXISTS (SELECT 1 FROM MonHoc WHERE BatBuoc=1) AND NOT EXISTS',1)),
          ('s12',"INSERT INTO DangKy VALUES (7,'DB',NULL)"),
          ('s13',"UPDATE DangKy SET Diem=0"),
          ('s14',"DELETE FROM DangKy WHERE Diem=0 OR Diem IS NULL"),
          ('s15',TASKS['s15']['solution'].replace('MaSV, MaMH, Diem','MaMH, MaSV, Diem')),
          ('s15',TASKS['s15']['solution'].replace('MaSV, MaMH, Diem','MaSV, MaMH, Diem, 5 AS x')),
          ('s16',TASKS['s16']['solution'].replace('CHECK (Ky IN (1,2,3))','CHECK (Ky BETWEEN 1 AND 3)')),
          ('c03',TASKS['c03']['solution'].replace('p.MaPB, p.TenPB;','p.TenPB;')),
          ('c05',TASKS['c05']['solution'].replace('DISTINCT ','')),
          ('c08',TASKS['c08']['solution'].replace(' < ',' <= ')),
          ('c08',TASKS['c08']['solution'].replace('ABORT','FAIL')),
        ]
        for k,sql in cases:
            with self.subTest(task=k,sql=sql):
                self.assertFalse(grade(k,sql)['passed'])

    def test_isolation_and_limits(self):
        run=lambda sql:process(dict(id='free-school',code=sql))['result']
        self.assertEqual(run("DELETE FROM DangKy; SELECT COUNT(*) FROM DangKy;")['rows'],[[0]])
        self.assertEqual(run("SELECT COUNT(*) FROM DangKy;")['rows'],[[13]])
        self.assertEqual(run("SELECT 'x;y' AS t; -- trailing comment")['rows'],[['x;y']])
        self.assertRaises(LabError,grade,'s01','DELETE FROM DangKy')
        self.assertRaises(LabError,run,'SELECT * FROM SinhVien a, SinhVien b, SinhVien c')
        self.assertRaises(LabError,run,'SELECT 1;'*11)
        self.assertRaises(LabError,run,'')
        self.assertRaises(LabError,run,'a'*15001)
        self.assertFalse(same({'columns':['a'],'rows':[[1],[1]]},{'columns':['a'],'rows':[[1]]}))

class Http(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv=Server(('127.0.0.1',0),Handler)
        cls.runner=threading.Thread(target=cls.srv.serve_forever,daemon=True)
        cls.runner.start()
        cls.base='http://127.0.0.1:'+str(cls.srv.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.runner.join()
        cls.srv.server_close()

    def req(self,path,method='GET',data=None,headers=None):
        return urlopen(Request(self.base+path,data,headers or {},method=method),timeout=8)

    def test_pages(self):
        with self.req('/') as res:self.assertIn('Zstudy',res.read().decode())
        with self.req('/learnpack/') as res:
            page=res.read().decode()
            self.assertIn('Zstudy',page)
            self.assertIn('app.js',page)
        for file in (ROOT/'web').rglob('*'):
            if file.is_file() and file.suffix in ('.js','.css','.woff2','.svg','.mjs','.wasm','.json','.pfb','.ttf','.webp','.png','.zip'):
                with self.subTest(file=file),self.req('/'+file.relative_to(ROOT/'web').as_posix(),'HEAD') as res:
                    self.assertEqual(int(res.headers['Content-Length']),file.stat().st_size)
        for key in SOURCES:
            with self.req('/pdf/'+key,headers={'Range':'bytes=0-7'}) as res:
                self.assertEqual(res.status,206)
                self.assertIn(b'%PDF-',res.read())
            with self.req('/text/'+key,'HEAD') as res:self.assertEqual(res.status,200)
        with self.req('/pdf/sy',headers={'Range':'bytes=-10'}) as res:self.assertEqual(len(res.read()),10)
        with self.assertRaises(HTTPError) as e:self.req('/pdf/sy',headers={'Range':'bytes=9999999999-'})
        self.assertEqual(e.exception.code,416)
        e.exception.close()
        for path in ('/server.py','/pdf/no-such-id','/.work/look.py','/text/book/invalid'):
            with self.assertRaises(HTTPError) as e:self.req(path)
            self.assertEqual(e.exception.code,404)
            e.exception.close()

    def test_sql(self):
        with self.req('/api/status') as res:self.assertEqual(json.load(res)['sources'],len(SOURCES))
        with self.req('/api/lab') as res:self.assertEqual(len(json.load(res)['tasks']),len(TASKS))
        body=json.dumps(dict(id='s01',code=TASKS['s01']['solution'],check=True)).encode()
        with self.req('/api/sql','POST',body,{'Origin':self.base,'Content-Type':'application/json'}) as res:
            self.assertTrue(json.load(res)['passed'])
        with self.assertRaises(HTTPError) as e:self.req('/api/sql','POST',body,{'Content-Type':'application/json'})
        self.assertEqual(e.exception.code,403)
        e.exception.close()

if __name__=='__main__':unittest.main()
