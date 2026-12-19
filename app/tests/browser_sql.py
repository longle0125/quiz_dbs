"""Optional Chromium check for coding drills, drafts, grading and timeout recovery."""
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright, expect

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from server import Handler, Server
from sql_tasks import SQL_EXAMS, TASKS


def check(p,url):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(6000)
    find=p.locator
    def code(v):
        p.evaluate("v=>document.querySelector('.CodeMirror').CodeMirror.setValue(v)",v)
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
    p.goto(url+'#knowledge/l/group')
    p.frame_locator('#knowledge-frame').locator('#lp-sql').click()
    expect(find('#sql-filter [name=topic]')).to_have_value('group')
    p.goto(url+'#sql?status=extended')
    expect(find('.sql-row')).to_have_count(76)
    find('#sql-filter [name=q]').fill('s21')
    find('.sql-row').click()
    find('.CodeMirror').wait_for()
    wrong=TASKS['s21']['solution'].replace('WHERE NOT EXISTS (',
            'WHERE EXISTS (SELECT 1 FROM DangKy WHERE MaSV=a.MaSV) AND NOT EXISTS (',1)
    code(wrong)
    find('[data-do=grade]').click()
    find('[data-do=test-case]').click()
    expect(find('#sql-case')).to_have_value('4')
    expect(find('#sql-out')).to_contain_text('bộ 5')
    fits()
    p.goto(url+'#sql?status=wrong')
    expect(find('.sql-row')).to_have_count(1)
    p.goto(url+'#sql/exams')
    for i,f in enumerate(SQL_EXAMS):
        p.set_viewport_size({'width':[320,360,390,768,1024,1366][i],'height':844})
        find('[data-do=sql-start][data-id='+f['id']+']').click()
        find('#ok').click()
        for n,key in enumerate(f['ids']):
            expect(find('.task-box h2')).to_have_text(TASKS[key]['title'])
            expect(find('[data-do=hint],[data-do=solution],[data-do=grade]')).to_have_count(0)
            code(TASKS[key]['solution'])
            if not n:
                p.reload()
                find('.CodeMirror').wait_for()
                assert p.evaluate("document.querySelector('.CodeMirror').CodeMirror.getValue()")==TASKS[key]['solution']
                fits()
            if n<4:find('.run-actions [data-do=sql-jump]').click()
        find('.sql-test-head [data-do=sql-submit]').click()
        find('#ok').click()
        expect(find('.sql-review h2')).to_have_text('10/10 điểm')
        fits()
        find('main a[href="#sql/exams"]').click()
        expect(find('.sql-attempt')).to_have_count(i+1)
        print('ok',f['id'],flush=True)
    find('[data-do=sql-start]').first.click()
    find('#ok').click()
    find('.CodeMirror').wait_for()
    code(TASKS['s04']['solution'])
    p.evaluate("""()=>{const k='zstudy.CO2013.v1',s=JSON.parse(localStorage.getItem(k));
       s.prefs.sqlRun.deadline=Date.now()-1;localStorage.setItem(k,JSON.stringify(s))}""")
    p.reload()
    expect(find('.sql-review h2')).to_have_text('2/10 điểm')
    expect(find('main')).to_contain_text('Tự nộp khi hết giờ')
    assert not errors,errors
    print('ok timed submission, counterexample, bank, LearnPack and reload')


if __name__=='__main__':
    with Server(('127.0.0.1',0),Handler) as srv, sync_playwright() as pw:
        thread=threading.Thread(target=srv.serve_forever,daemon=True)
        thread.start()
        browser=pw.chromium.launch(channel='chrome',headless=True)
        try:
            check(browser.new_page(viewport={'width':390,'height':844}),f'http://127.0.0.1:{srv.server_port}/')
        finally:
            browser.close()
            srv.shutdown()
            thread.join()
