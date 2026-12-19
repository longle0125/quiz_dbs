"""Checks for manifest discovery and worked CO2013 examples."""
from collections import Counter
from itertools import combinations
import json
import math
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from catalog import CONCEPTS, COURSES, DEFAULT, FORMS, SUBJECT_MAP, read_catalog

COURSE=COURSES['co2013']
BANK={q['id']:q for q in COURSE['questions']}


class Subjects(unittest.TestCase):
    def test_manifest_and_terms(self):
        self.assertEqual(DEFAULT,'co2013')
        self.assertEqual(SUBJECT_MAP[DEFAULT]['storage'],'zstudy.CO2013.v1')
        bank=CONCEPTS[DEFAULT]
        self.assertEqual(set(bank['lessons']),{l['id'] for l in COURSE['lessons']})
        self.assertEqual(len(bank['terms']),232)
        self.assertEqual(len({x[0].lower() for x in bank['terms']}),232)
        for name,full,definition,lid,aliases in bank['terms']:
            self.assertIn(name,bank['lessons'][lid]['concepts']+bank['lessons'][lid]['related'])
            self.assertTrue(definition.strip())

    def test_exam_bank(self):
        self.assertEqual(Counter(q['kind'] for q in BANK.values()),{'choice':336,'short':99,'write':45})
        self.assertEqual(sum(bool(q['fig']) for q in BANK.values()),79)
        forms=FORMS[DEFAULT]
        self.assertEqual(len(forms),12)
        used=set()
        for form in forms:
            if 'source' in form:continue
            ids=form['ids']
            self.assertFalse(used.intersection(ids))
            used.update(ids)
            self.assertEqual(len(set(ids)),len(ids))
            self.assertEqual({BANK[k]['ch'] for k in ids},set(range(1,9)))
            kinds=['choice']*35+['write']*2 if form['scheme']=='written' else ['choice']*30+['short']*10
            self.assertEqual([BANK[k]['kind'] for k in ids],kinds)

    def test_external_manifest_has_independent_exams(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)
            for key,flag in [('alpha',True),('beta',False)]:
                folder=path/key
                folder.mkdir()
                manifest=dict(id=key,pack=key,storage='zstudy.'+key+'.v1',content='learnpack',
                              accent='#123456',features=[],default=flag,
                              exam=dict(forms='choice',count=2,size=2,minutes=15))
                quizzes=[dict(id=f'q{i}',type='quiz',question=str(i),options=['0','1'],answer=i%2) for i in range(4)]
                lesson=dict(id='sample',title='Sample',body='Reading',practice=quizzes)
                pack=dict(id=key,sections=[dict(title='One',lessons=[lesson])])
                (folder/'subject.json').write_text(json.dumps(manifest),encoding='utf8')
                (path/(key+'.json')).write_text(json.dumps(pack),encoding='utf8')
            subjects,courses,forms,terms=read_catalog(path,path)
            self.assertNotEqual(subjects['alpha']['storage'],subjects['beta']['storage'])
            self.assertEqual({i for f in forms['beta'] for i in f['ids']},{'q0','q1','q2','q3'})
            self.assertFalse(terms['alpha'])
            self.assertEqual(forms,read_catalog(path,path)[2])


class WorkedExamples(unittest.TestCase):
    def test_numeric_answers(self):
        subsets=[set(t) for i in range(5) for t in combinations('ABCD',i)]
        values={'schema-8':75+2-3,'weak-7':4*3,'special-7':48+35-72,
                'relation-6':sum('C' in x or {'A','B'}<=x for x in subsets),
                'algebra-8':len({1,1,2,2}-{2,3}),
                'blocks-8':math.ceil(953/((2048-48)//125)),
                'mac-7':3+4+2,'big-6':6000//1500,'graph-7':len(set('XYY'))}
        level,total=5001,0
        while level>1:
            level=math.ceil(level/50)
            total+=level
        values['multilevel-6']=total
        for qid,value in values.items():
            self.assertIn(str(value),BANK[qid]['accept'])

    def test_sql_examples(self):
        db=sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.executescript("""
        CREATE TABLE T(v);
        INSERT INTO T VALUES (1),(1),(2);
        CREATE TABLE A(id);
        INSERT INTO A VALUES (1),(2);
        CREATE TABLE B(aid,v);
        INSERT INTO B VALUES (1,3),(1,7);
        CREATE TABLE Lop(id);
        INSERT INTO Lop VALUES (1),(2);
        CREATE TABLE DangKy(lop);
        INSERT INTO DangKy VALUES (1),(NULL);
        """)
        query=lambda qid:BANK[qid]['prompt'].split('\n',1)[1]
        self.assertEqual(len(db.execute(query('select-8')).fetchall()),4)
        self.assertEqual(sorted(db.execute(query('sqljoin-6'))),[(1,),(2,)])
        q=BANK['subquery-7']
        self.assertEqual(db.execute(q['options'][q['answer']]).fetchall(),[(2,)])
        db.executescript("""
        DELETE FROM T;
        INSERT INTO T VALUES (3),(3),(5),(NULL),(NULL);
        CREATE TABLE SV(MaSV,Ten);
        INSERT INTO SV VALUES (1,'An'),(2,'Vy'),(3,'Nam'),(4,'Anh');
        CREATE TABLE THI(MaSV,MaMH,Lan,Diem);
        INSERT INTO THI VALUES (1,'CO2013',1,9),(1,'CO2013',2,6),(2,'Other',3,8),(4,'CO2013',2,NULL);
        """)
        self.assertEqual(db.execute(query('group-8')).fetchone(),(3,))
        sql=BANK['sql-latest']['why'].split('\nĐiều kiện')[0]
        self.assertEqual(sorted(db.execute(sql)),[(1,'An',2,6),(2,'Vy',None,None),(3,'Nam',None,None),(4,'Anh',2,None)])
