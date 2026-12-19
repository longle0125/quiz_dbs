"""Regression cases from the CO2013 coding and final-exam collections."""
from pathlib import Path
from itertools import combinations
from collections import Counter
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sql_lab import TASKS, SETS, SQL_EXAMS, LabError, process, sample


def grade(key,code):
    return process(dict(id=key,code=code,check=True))


class CodingBank(unittest.TestCase):
    def test_structure_and_data(self):
        self.assertEqual(len(TASKS),100)
        self.assertEqual(Counter(t['db'] for t in TASKS.values()),dict(school=32,company=32,shop=20,retake=16))
        self.assertEqual(len(SQL_EXAMS),6)
        ids=[key for f in SQL_EXAMS for key in f['ids']]
        self.assertEqual(len(ids),30)
        self.assertEqual(len(set(ids)),len(ids))
        for key in ids:self.assertIn(key,TASKS)
        for t in TASKS.values():
            self.assertTrue(t['trap'] and t['hint'] and t['topic'])
        for key,(_,_,tables,fixtures) in SETS.items():
            self.assertEqual(len(fixtures),6)
            for variant in range(6):
                data=sample(key,variant)
                sql='SELECT * FROM '+tables[-1]
                result=process(dict(id='free-'+key,code=sql,variant=variant))['result']
                self.assertEqual(result['rows'],[list(row) for row in data['tables'][-1]['rows']])
        for v in (-1,6,'0',1.5,True):
            with self.assertRaises(LabError):process(dict(id='s01',code='SELECT 1',variant=v))

    def test_diagnostic(self):
        # Sample has no pair of unregistered students. The fifth fixture has one.
        code=TASKS['s21']['solution'].replace('WHERE NOT EXISTS (',
            'WHERE EXISTS (SELECT 1 FROM DangKy WHERE MaSV=a.MaSV) AND NOT EXISTS (',1)
        result=grade('s21',code)
        self.assertTrue(result['tests'][0]['ok'])
        self.assertFalse(result['passed'])
        fail=result['failure']
        self.assertEqual(fail['variant'],4)
        self.assertEqual(fail['missing']['rows'],[[6,7]])
        self.assertEqual(fail['extra']['count'],0)
        self.assertEqual(process(dict(id='s21',code=code,variant=4))['result'],fail['result'])

    def test_mutations(self):
        for key,before,after in [
            ('s17','THEN d.MaMH','THEN 1'), ('s18','FROM DangKy','FROM DangKy WHERE Diem>=5'),
            ('s25','COUNT(DISTINCT','COUNT('),('s29','m.BatBuoc=1','m.BatBuoc=0'),
            ('s30','DaCham, Dat','Dat, DaCham'),('s31','NEW.Diem IS NULL OR ',''),
            ('s32','Ky IN (1,2,3)','Ky BETWEEN 1 AND 3'), ('s32','SoTien=3000','SoTien IN (1500,3000)'),
            ('c14','n.MaPB IS NULL OR ',''),('c16','SUM(n.Luong)','SUM(DISTINCT n.Luong)'),
            ('c17','COUNT(DISTINCT','COUNT('),('c21','<2','<=2'),
            ('c30','>48','>=48'),('c30','ABORT','FAIL'),('c31','AFTER UPDATE','AFTER UPDATE OF Gio'),
            ('c31','ABORT','FAIL'), ('o06','SUM(SoTien)','SUM(DISTINCT SoTien)'),
            ('o08','x.MaDon>d.MaDon','x.MaDon<d.MaDon'), ('o10',"EXISTS (SELECT 1 FROM SanPham WHERE Nhom='Bút')","1=1"),
            ('o13','COUNT(DISTINCT','COUNT('),('o16','SELECT DISTINCT','SELECT'),
            ('o20','ABORT','FAIL'),('o20','> COALESCE','>= COALESCE'),
            ('r04',' AND x.Diem IS NOT NULL',''),('r07','SUM(m.SoTC)','SUM(DISTINCT m.SoTC)'),
            ('r14','MAX(Lan)+1','COUNT(*)+1'),('r16','ABORT','FAIL'),('r16','t.Diem>=5','t.Diem>5')]:
            with self.subTest(task=key,mutation=after):
                solution=TASKS[key]['solution']
                self.assertIn(before,solution)
                self.assertFalse(grade(key,solution.replace(before,after))['passed'])

    def test_alternatives(self):
        for key,sql in {
            's25':"""WITH R AS (SELECT MaMH, MaSV, Diem,
              DENSE_RANK() OVER (PARTITION BY MaMH ORDER BY Diem DESC) AS h
              FROM DangKy WHERE Diem IS NOT NULL) SELECT MaMH, MaSV, Diem FROM R WHERE h=2""",
            'c31':"""CREATE TRIGGER GioSua BEFORE UPDATE ON PhanCong
              WHEN NEW.Gio+COALESCE((SELECT SUM(Gio) FROM PhanCong WHERE MaNV=NEW.MaNV
                AND NOT (MaNV=OLD.MaNV AND MaDA=OLD.MaDA)),0)>48
              BEGIN SELECT RAISE(ABORT,'48'); END;""",
            'o06':"""SELECT MaDon,h,t,h-t FROM (SELECT d.MaDon,
              COALESCE((SELECT SUM(SoLuong*DonGia) FROM ChiTiet WHERE MaDon=d.MaDon),0) h,
              COALESCE((SELECT SUM(SoTien) FROM ThanhToan WHERE MaDon=d.MaDon),0) t
              FROM DonHang d WHERE TrangThai IN ('GIAO','MO'))""",
        }.items():
            with self.subTest(key=key):self.assertTrue(grade(key,sql)['passed'])


class FinalCalculations(unittest.TestCase):
    def test_superkeys(self):
        def keys(attrs,fds):
            supers,minimum=[],[]
            for n in range(1,len(attrs)+1):
                for combo in combinations(attrs,n):
                    closure=set(combo)
                    while True:
                        old=closure.copy()
                        for lhs,rhs in fds:
                            if set(lhs)<=closure:closure.update(rhs)
                        if old==closure:break
                    if closure==set(attrs):
                        supers.append(combo)
                        if not any(set(k)<=set(combo) for k in minimum):minimum.append(''.join(combo))
            return len(supers),minimum
        mutual=[('A','B'),('B','A'),('C','D'),('D','C')]
        self.assertEqual(keys('ABCD',mutual)[1],['AC','AD','BC','BD'])
        self.assertEqual(keys('ABCDE',mutual)[0],9)
        self.assertEqual(keys('ABCDE',[('AB','C'),('C','B'),('C','D'),('D','E')])[1],['AB','AC'])
        self.assertEqual(keys('ABCD',[('AB','C'),('C','B'),('A','D')])[1],['AB','AC'])

    def test_storage(self):
        ceil=lambda n,k:(n+k-1)//k
        self.assertEqual(ceil(5000,1000//111),556)
        self.assertEqual(ceil(10001,1024//100),1001)
        self.assertEqual(ceil(1001,1024//16),16)
        self.assertEqual(sum([257,ceil(257,16),ceil(17,16),1]),277)
        self.assertEqual(max(p for p in range(100) if 6*p+(p-1)*10<=504),32)
