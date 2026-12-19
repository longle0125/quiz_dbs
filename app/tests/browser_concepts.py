"""Real Chrome tests for shared definitions, deep links, quiz sync and mobile layout."""
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from server import Server,Handler
from catalog import COURSES,CONCEPTS

COURSE=COURSES['co2013']
TERMS=CONCEPTS['co2013']['terms']


def run(browser,url):
    page=browser.new_page(viewport={'width':1366,'height':900})
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
    page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    page.on('request',lambda r:errors.append('External '+r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)

    def step(title):
        assert not errors,errors
        print('ok',title,flush=True)

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('zstudy.CO2013.v1'))")

    def fit(target):
        extra=target.evaluate('document.documentElement.scrollWidth-innerWidth')
        assert extra<=1,(target.url,extra, target.evaluate("""Array.from(document.querySelectorAll('body *'))
          .filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,4).map(e=>e.outerHTML.slice(0,86))"""))

    def visit(key):
        page.goto(url+'#'+key)
        page.locator('body[data-view="'+key.split('/')[0].split('?')[0]+'"]').wait_for()

    def frame():
        return page.locator('#knowledge-frame').element_handle().content_frame()

    page.goto(url+'#s/co2013/lesson/normal')
    page.locator('#lesson-concepts').wait_for()
    assert '/s/co2013/#lesson/normal' in page.url,page.url
    origin=page.locator('button.concept-word[data-word=BCNF]').first
    origin.click()
    modal=page.locator('#lesson-glossary[open]')
    expect(modal.locator('.cd-entry').first).to_contain_text('Boyce')
    modal.locator('button[data-locate=BCNF]').click()
    expect(modal).to_have_count(0)
    expect(origin).to_be_focused()
    step('subject shortcut, docked glossary, jump back and focus the same word')

    visit('concepts')
    page.locator('#term-next').click()
    expect(page.locator('#term-page')).to_have_text('2 / 20')
    page.locator('#term-prev').click()
    page.locator('#term-chapter').select_option('5')
    page.locator('#term-search').fill('bao dong')
    expect(page.locator('.term-name h2').first).to_have_text('Bao đóng')
    page.locator('#term-chapter').select_option('1')
    expect(page.locator('.term-item')).to_have_count(0)
    page.locator('#term-chapter').select_option('')
    page.locator('#term-search').fill('attribute closure')
    page.locator('.term-def a').first.click()
    f=frame()
    expect(f.locator('#lesson-glossary[open] .cd-entry').first).to_contain_text('Bao đóng')
    page.keyboard.press('Escape')
    expect(f.locator('#lesson-glossary[open]')).to_have_count(0)
    expect(f.locator('#lp-concepts')).to_be_visible()
    step('chapter filter, English aliases, Vietnamese search without accents and a direct LearnPack link')

    visit('home')
    page.keyboard.press('Control+k')
    page.locator('#lookup').fill('DBMS')
    expect(page.locator('#hits .hit').first).to_contain_text('Khái niệm')
    page.locator('#lookup').press('Enter')
    f=frame()
    expect(f.locator('.cd-entry[data-active]')).to_contain_text('Database Management System')
    f.locator('.concept-dict [data-close]').click()
    step('Ctrl+K searches definitions and opens the corresponding lesson')

    visit('home')
    visit('knowledge/l/data')
    f=frame()
    f.locator('#lp-concepts').wait_for()
    card=f.locator('[data-practice-id="data-1"]')
    answer=next(q['answer'] for q in COURSE['questions'] if q['id']=='data-1')
    wrong=(answer+1)%4
    card.locator('.option').nth(wrong).click()
    word=card.locator('button.concept-word').first
    word.click()
    f.locator('#lesson-glossary[open] [data-scope=all]').click()
    field=f.locator('.concept-dict input')
    field.fill('khoa ngoai')
    first=f.locator('.cd-entry').first
    expect(first).to_contain_text('Foreign key')
    expect(first.locator('a')).to_have_attribute('href','#/co2013/l/integrity')
    page.evaluate('history.back()')
    expect(f.locator('#lesson-glossary[open]')).to_have_count(0)
    expect(card.locator('input').nth(wrong)).to_be_checked()
    expect(word).to_be_focused()
    card.locator('.actions button').click()
    card.locator('.actions button').click()
    page.wait_for_function("()=>JSON.parse(localStorage['zstudy.CO2013.v1']).track['data-1']?.n===1")
    assert state()['track']['data-1']['last']==0
    card.locator('.option').nth(answer).click()
    card.locator('.actions button').click()
    visit('notes')
    record=state()['track']['data-1']
    assert (record['n'],record['right'],record['last'])==(2,1,1),record
    page.reload()
    page.locator('#main').wait_for()
    assert state()['track']['data-1']==record
    step('history Back preserves radio and focus, wrong/correct attempts sync only once, immediate departure persists')

    for width in [390,320]:
        page.set_viewport_size({'width':width,'height':825})
        for path,selector in [('concepts','#term-search'),('lesson/normal','#lesson-concepts'),('knowledge','#knowledge-frame')]:
            visit(path)
            page.locator(selector).wait_for()
            fit(page)
            if path=='lesson/normal':
                page.locator(selector).click()
                page.locator('#lesson-glossary[open]').wait_for()
                fit(page)
                page.keyboard.press('Escape')
                expect(page.locator('#lesson-glossary[open]')).to_have_count(0)
        f=frame()
        f.locator('#lp-concepts').click()
        expect(f.locator('#lesson-glossary[open] .cd-entry')).to_have_count(len(TERMS))
        fit(f)
        f.locator('.concept-dict [data-close]').click()
        visit('home')
    step('mobile summary and dashboard glossary, 232 definitions at 320 and 390 pixels')

    page.goto(url+'learnpack/index.html#/co2013')
    page.locator('#lp-concepts').wait_for()
    unlinked=[]
    for l in COURSE['lessons']:
        page.evaluate("id=>location.hash='/co2013/l/'+id",l['id'])
        expect(page.locator('h1.page-title')).to_have_text(l['title'])
        page.locator('#lp-concepts').wait_for()
        fit(page)
        if not page.locator('#step-read .concept-word').count():
            unlinked.append(l['id'])
        assert not page.locator('pre .concept-word,code .concept-word,label .concept-word,a .concept-word').count()
        assert page.locator('#lesson-glossary').count()==1
    assert not unlinked,unlinked
    step('48 lessons have inline definitions, code and options remain intact on narrow screens')

    page.set_viewport_size({'width':1200,'height':780})
    page.goto(url+'#lesson/normal?term=BCNF')
    expect(page.locator('.cd-entry[data-active]')).to_contain_text('BCNF')
    page.keyboard.press('Escape')
    expect(page.locator('#lesson-glossary[open]')).to_have_count(0)
    visit('single/data-1')
    expect(page.locator('.question .cd-tab')).to_have_count(0)
    page.locator('.choice').first.click()
    page.locator('#check-q').click()
    page.locator('.question .cd-tab').click()
    page.locator('.concept-dict[open] [data-close]').click()
    expect(page.locator('.question.is-locked')).to_be_visible()
    step('deep link to a summary, glossary after answering, original result preserved')
    page.close()


if __name__=='__main__':
    with Server(('127.0.0.1',0),Handler) as server:
        worker=Thread(target=server.serve_forever,daemon=True)
        worker.start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel='chrome',headless=True)
                try:run(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
                finally:browser.close()
        finally:
            server.shutdown()
            worker.join(timeout=3)
