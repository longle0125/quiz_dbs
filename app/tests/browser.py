"""Optional browser integration test. Requires Playwright for Python and Chrome."""
from pathlib import Path
import json
import os
import sys
import threading
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from server import Handler, Server

def exercise(page,url):
    errors=[]
    def capture(m):
        if m.type=='error' and '400 (Bad Request)' not in m.text:errors.append(m.text[:280])
    page.on('console',capture)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 and not (r.status==400 and r.url.endswith('/api/sql')) else None)
    page.on('request',lambda r:errors.append('External '+r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)
    page.set_default_timeout(7000)
    loc=page.locator
    wait=lambda selector:loc(selector).first.wait_for(state='visible')
    click=lambda selector:loc(selector).first.click()
    press=page.keyboard.press
    def route(hash,selector=None):
        before=page.evaluate("Number(document.body.dataset.render||0)")
        page.evaluate("hash=>location.hash=hash",hash)
        page.wait_for_function('({h,v,n})=>location.hash.split("?")[0]===h && document.body.dataset.view===v && Number(document.body.dataset.render||0)>n',
            arg={'h':'#'+hash.split('?')[0],'v':hash.split('/')[0].split('?')[0],'n':before})
        if selector:wait(selector)
    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('zstudy.CO2013.v1'))")
    def assert_no_errors():
        assert not errors,errors
    def step(name):
        assert_no_errors()
        print('ok',name,flush=True)
    page.goto(url+'#home',wait_until='networkidle')
    print('checks',page.evaluate((ROOT/'tests/checks.js').read_text(encoding='utf8')),flush=True)
    wait('.hero')
    expect(loc('.chapter-row')).to_have_count(8)
    click('[data-do=theme]')
    expect(loc('html')).to_have_attribute('data-theme','dark')
    click('[data-do=collapse]')
    click('[data-do=collapse]')
    click('[data-do=theme]')
    press('Control+k')
    loc('#lookup').fill('bao dong')
    wait('.hit')
    assert loc('.hit').count()>1
    press('Escape')
    route('lesson/weak','.lesson-actions')
    click('[data-do=toggle-lesson]')
    assert state()['read']['weak']
    click('.starbtn[data-id=weak]')
    assert 'weak' in state()['saved']
    click('[data-do=note][data-id=weak]')
    loc('textarea.note-input').fill('Khóa <b>tạm</b> & "ghi chú"')
    click('#write-note')
    route('notes/mine','.saved-note')
    assert '<b>tạm</b>' in loc('.saved-note').first.inner_text()
    route('cards/2','.flash')
    click('.flash')
    wait('.flash.flipped')
    click('[data-do=known]')
    route('lesson/data','[data-do=start-lesson]')
    click('[data-do=start-lesson]')
    wait('.choice')
    assert state()['sessions']['practice']['ids'][0]=='data-1'
    press('1')
    click('#check-q')
    wait('.explain.failed')
    assert state()['track']['data-1']['last']==0
    click('#next-q')
    expect(loc('.question')).to_have_attribute('data-q','data-2')
    click('#mark')
    page.reload()
    wait('.flag-btn.on')
    assert state()['sessions']['practice']['pos']==1
    route('single/data-1','#check-q')
    press('4')
    press('Enter')
    wait('.explain.right')
    assert state()['track']['data-1']['right']==1
    assert state()['sessions']['practice']['pos']==1
    route('single/closure-2','input#answer')
    loc('#answer').fill('{e, B,C, d, A}')
    press('Enter')
    wait('.explain.right')
    route('single/select-2','input#answer')
    loc('#answer').fill('0')
    click('#check-q')
    wait('.explain.right')
    route('run/practice','.flag-btn.on')
    click('[data-do=submit-set]')
    click('#ok')
    wait('.score-block')
    assert not state()['history']
    route('practice?type=diagram&ch=2','#create-set')
    expect(loc('#choose-chapter')).to_have_value('2')
    assert int(loc('#bank-size').inner_text())>8
    loc('#find-question').fill('TAKES')
    assert int(loc('#bank-size').inner_text())>1
    click('#create-set')
    wait('.figure canvas')
    click('.figure-body')
    wait('dialog .figure canvas')
    click('[data-do=zoom-in]')
    press('Escape')
    step('lessons, notes, cards, keyboard, single questions, persistence, filters and figures')

    route('exam','[data-id=test1]')
    click('[data-id=test1]')
    click('#ok')
    wait('[data-clock]')
    assert state()['sessions']['exam']['deadline']-state()['sessions']['exam']['start']==5400000
    press('2')
    click('#mark')
    expect(loc('.explain')).to_have_count(0)
    click('[data-jump="35"]')
    wait('.draw-area')
    loc('textarea#answer').fill('SV(MaSV), CLB(MaCLB)')
    click('[data-tool=rect]')
    area=loc('.draw-area')
    area.scroll_into_view_if_needed()
    box=area.bounding_box()
    x,y=box['x']+15,box['y']+24
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+115,y+57,steps=6)
    page.mouse.up()
    click('[data-tool=text]')
    loc('.draw-label').fill('SINH VIÊN')
    area.click(position={'x':70,'y':50})
    expect(loc('.draw-area rect')).to_have_count(1)
    expect(loc('.draw-area text')).to_have_count(1)
    page.reload()
    wait('.draw-area rect')
    expect(loc('textarea#answer')).to_have_value('SV(MaSV), CLB(MaCLB)')
    expect(loc('.draw-area text')).to_have_text('SINH VIÊN')
    click('[data-jump="36"]')
    loc('#answer').fill('SELECT MaSV FROM SinhVien')
    click('[data-do=submit-set]')
    click('#ok')
    wait('.review-area')
    assert len(state()['history'])==1
    assert 'exam' not in state()['sessions']
    assert '2 câu' in loc('[data-do=pending-essay]').inner_text()
    click('[data-crit="0"]')
    expect(loc('#essay-score')).to_contain_text('0,5 / 2')
    click('[data-crit="1"]')
    click('[data-do=pending-essay]')
    click('[data-score-zero]')
    expect(loc('.score-display')).to_have_text('1,2 / 10')
    expect(loc('[data-do=pending-essay]')).to_have_count(0)
    route('history','.history-item')
    click('.history-item')
    wait('.score-block')
    expect(loc('.score-display')).to_have_text('1,2 / 10')
    click('[data-jump="35"]')
    click('[data-crit="2"]')
    expect(loc('.score-display')).to_have_text('1,7 / 10')
    assert state()['track']['erd-club']['n']==1
    click('[data-do=repeat-missed]')
    click('#ok')
    wait('.run-body')
    assert len(state()['sessions']['practice']['ids'])==36
    step('timed exam, flag, drawing, reload, submission, partial credit, history and repeat')

    route('exam','[data-id=mix1]')
    click('[data-id=mix1]')
    click('#ok')
    wait('[data-clock]')
    click('[data-jump="30"]')
    loc('#answer').fill('20')
    page.evaluate("""() => {
       const k='zstudy.CO2013.v1',v=JSON.parse(localStorage.getItem(k));
       v.sessions.exam.deadline=Date.now()-50;
       v.sessions.exam.start=v.sessions.exam.deadline-5400000;
       localStorage.setItem(k,JSON.stringify(v));
    }""")
    page.reload()
    wait('.review-area')
    expect(loc('.score-display')).to_have_text('0,4 / 10')
    assert state()['history'][0]['timeout']
    route('exam','[data-id=f22]')
    click('[data-id=f22]')
    click('#ok')
    wait('.paper-snippet canvas')
    click('[data-jump="21"]')
    wait('.paper-snippet canvas')
    assert page.evaluate("""() => {
      const cv=document.querySelector('.paper-snippet canvas');
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let count=0;
      for (let i=0;i<data.length;i+=4){
        if(data[i]!=data[i+1]||data[i]!=data[i+2])return false;
        count+=data[i]<100;
      }
      return count>1000;
    }""")
    click('.paper-snippet')
    wait('dialog .paper-snippet canvas')
    click('[data-do=more]')
    press('Escape')
    press('4')
    click('[data-jump="32"]')
    press('2')
    click('[data-do=submit-set]')
    click('#ok')
    wait('.review-area')
    expect(loc('.score-display')).to_have_text('0,4 / 10')
    assert state()['track']['f22-22']['last']==1
    assert state()['track']['f22-33']['last']==1
    route('single/hk191-25','.shared-data canvas')
    expect(loc('.choices .choice')).to_have_count(4)
    click('.choice[data-value="2"]')
    click('#check-q')
    wait('.explain.right')
    step('expired exam, archived paper, zoom, hidden ink and disputed key')

    route('sql/s01','.CodeMirror')
    def editor(value):
        page.evaluate("value=>{const cm=document.querySelector('.CodeMirror').CodeMirror;cm.setValue(value);cm.focus()}",value)
    editor("SELECT MaSV, Ten FROM SinhVien WHERE Khoa='CSE' ORDER BY MaSV DESC")
    press('Shift+Enter')
    wait('.test-summary.bad')
    sql="SELECT MaSV, Ten FROM SinhVien WHERE Khoa='CSE' ORDER BY MaSV"
    editor(sql)
    press('Control+Enter')
    wait('#sql-out tbody')
    expect(loc('#sql-out tbody tr')).to_have_count(4)
    press('Shift+Enter')
    wait('.test-summary.ok')
    assert state()['passed']['s01']
    page.reload()
    wait('.CodeMirror')
    assert page.evaluate("document.querySelector('.CodeMirror').CodeMirror.getValue()")==sql
    click('[data-do=choose-task]')
    click('[href="#sql/c08"]')
    wait('[data-do=solution][data-id=c08]')
    click('[data-do=solution]')
    text=loc('dialog pre').inner_text()
    press('Escape')
    editor(text)
    click('[data-do=grade]')
    wait('.test-summary.ok')
    route('sql/free-school','#free-db')
    editor('UPDATE DangKy SET Diem=8; SELECT COUNT(*) FROM DangKy WHERE Diem=8;')
    click('[data-do=run]')
    wait('#sql-out tbody')
    expect(loc('#sql-out tbody')).to_contain_text('13')
    route('tools/fd','#rel')
    loc('#rel').fill('ABC')
    loc('#fds').fill('AB -> C, C -> B')
    loc('#start-set').fill('C')
    loc('#parts').fill('AC,BC')
    click('form button[type=submit]')
    expect(loc('#computed')).to_contain_text('3NF')
    expect(loc('#computed')).to_contain_text('AB → C')
    loc('#fds').fill('X -> A')
    click('form button[type=submit]')
    wait('#computed .red')
    route('tools/blocks','#B')
    loc('#idx-type').select_option('secondary')
    click('form button[type=submit]')
    expect(loc('#computed')).to_contain_text('B+')
    step('CodeMirror, shortcuts, grading, free mode, FD and index tools')

    route('library/book','#source-list [data-id=book]')
    click('#source-list [data-id=book]')
    wait('#pdf-view canvas')
    click('[data-do=next-doc]')
    expect(loc('#doc-page')).to_have_value('2')
    if loc('[data-do=toc]').count():
        click('[data-do=toc]')
        click('.tocrow')
    press('Control+f')
    loc('#doc-query').fill('normalization')
    wait('.doc-hits .tocrow')
    click('.doc-hits .tocrow')
    wait('#pdf-view canvas')
    click('[data-do=close]')
    route('library/official','#source-list [data-id=sy]')
    click('#source-list [data-id=sy]')
    wait('#pdf-view canvas')
    press('Control+f')
    loc('#doc-query').fill('cuoi ky')
    wait('.doc-hits .tocrow')
    click('.doc-hits .tocrow')
    wait('#pdf-view canvas')
    click('[data-do=close]')
    step('textbook, page navigation and Vietnamese full text search')

    route('settings','[data-do=import]')
    with TemporaryDirectory() as tmp:
        path=Path(tmp)/'progress.json'
        with page.expect_download() as event:
            click('[data-do=export]')
        event.value.save_as(path)
        exported=json.loads(path.read_text(encoding='utf8'))
        assert exported['notes']['weak']==state()['notes']['weak']
        click('[data-do=reset]')
        click('#ok')
        page.wait_for_function("()=>JSON.parse(localStorage['zstudy.CO2013.v1']).history.length===0")
        assert not state()['history']
        loc('#restore').set_input_files(path)
        with page.expect_navigation():
            click('#ok')
        wait('[data-do=import]')
        assert state()['history']==exported['history']
        assert state()['passed']==exported['passed']
    step('export, reset and restore in test profile')

    for width in [320,390,768,1024,1366]:
        page.set_viewport_size(dict(width=width,height=844))
        for path in ('home','chapters','chapter/3','lesson/weak','library','library/book','practice','run/practice','exam','history','result/'+state()['history'][0]['id'],'notes','settings','sql/s01','sql/free-company','tools/fd','tools/blocks','single/erd-club','single/f22-35','single/keys-4'):
            route(path)
            page.evaluate('document.fonts.ready')
            info=page.evaluate("""() => ({w:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('#main *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2 && el.clientWidth>1).slice(0,6).map(e=>e.tagName+'.'+e.className)})""")
            if info['w']>width+1:errors.append((path,width,info))
    step('100 responsive views')
    if os.environ.get('ZSTUDY_ALL') or os.environ.get('DBSTUDY_ALL'):
        ids=page.evaluate("async()=>[...(await import('/core.js')).qs.values()].filter(q=>q.paper||q.fig).map(q=>q.id)")
        for id in ids:
            route('single/'+id,'[data-q="'+id+'"]')
            wait('.question canvas,.question svg.diagram')
            expect(page.locator('.question .loading, .question .fail')).to_have_count(0,timeout=10000)
            expect(page.locator('.question canvas,.question svg.diagram').first).to_be_visible()
        step(str(len(ids))+' diagram and paper questions')
    assert_no_errors()

def main():
    with Server(('127.0.0.1',0),Handler) as srv:
        runner=threading.Thread(target=srv.serve_forever,daemon=True)
        runner.start()
        try:
            with sync_playwright() as api:
                browser=api.chromium.launch(channel='chrome',headless=True,args=['--disable-extensions','--no-first-run'])
                try:
                    tab=browser.new_page(viewport={'width':1366,'height':880},accept_downloads=True)
                    exercise(tab,'http://127.0.0.1:'+str(srv.server_port)+'/')
                except Exception:
                    if (ROOT/'.work').exists():
                        tab.screenshot(path=str(ROOT/'.work/browser-error.png'))
                    print('Stopped at',tab.url)
                    raise
                finally:browser.close()
        finally:
            srv.shutdown()
            runner.join()

if __name__=='__main__':main()
