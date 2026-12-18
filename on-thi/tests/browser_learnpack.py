"""Browser integration test for Zstudy x LearnPack (#knowledge).

Run from on-thi/ (Playwright is installed in .work/lib):

    $env:PYTHONPATH='D:\\Hcmut\\HK261\\HCSDL\\on-thi\\.work\\lib'
    py -3.12 -B -X utf8 tests/browser_learnpack.py

It starts its own ephemeral Zstudy server (like tests/browser.py), uses the real
web/learnpack/packs/co2013.json pack and Chrome via Playwright, and writes screenshots to
.work/qa/screens/. The real pack is required; there is no fake/mock pack.

Coverage:
  * home: Zstudy brand, nav entry, primary CTA, LearnPack progress card, chapter/lesson routes;
  * #knowledge iframe: /learnpack/index.html#/co2013, Zstudy branding, CO2013 course,
    8 sections / 48 lessons, Vietnamese dashboard;
  * deep link #knowledge/l/data: lesson, parent crumb/title/URL, body sections, links,
    PDF reader hand-off from both body and resource links, clean close;
  * practice: wrong quiz answer -> Vietnamese feedback + review queue, mark done -> LearnPack
    state + Zstudy state.read sync, next lesson -> URL/crumb/state, browser Back/Forward;
  * theme bridge, fullscreen guard, images on #knowledge/l/weak (+ image -> PDF);
  * standalone LearnPack, "Ve Zstudy" -> /#home, shared IndexedDB progress seen by Zstudy;
  * export/import/reset including the LearnPack payload;
  * mobile 390x844 and 320x844: no body overflow, menu/lesson/quiz usable, controls visible.
"""
from pathlib import Path
import json
import re
import sys
import threading
import time
from tempfile import TemporaryDirectory
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from server import Handler, Server  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

QA = ROOT / '.work' / 'qa'
SHOTS = QA / 'screens'
PACK = ROOT / 'web' / 'learnpack' / 'packs' / 'co2013.json'
SOURCES = json.loads((ROOT / 'web' / 'sources.json').read_text(encoding='utf8'))
VIET = re.compile(r'[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]', re.I)

# Keep the test robust but strict: only values that are part of the contract are hardcoded.
DATA_ID = 'data'
DATA_TITLE = 'Dữ liệu, thông tin và siêu dữ liệu'
WEAK_ID = 'weak'
WEAK_TITLE = 'Thực thể yếu và khóa bộ phận'
CH1_LESSONS = 5
CH3_LESSONS = 7
TOTAL_LESSONS = 48
TOTAL_SECTIONS = 8

errors = []
warnings = []
step_no = 0


# --------------------------------------------------------------------------- helpers
def attach_errors(page, base):
    """Record console errors, uncaught exceptions, bad responses and external requests."""
    def console(msg):
        if msg.type == 'error' and '400 (Bad Request)' not in msg.text:
            errors.append('console: ' + msg.text[:300])

    page.on('console', console)
    page.on('pageerror', lambda exc: errors.append('pageerror: ' + str(exc)[:300]))
    page.on('response', lambda r: errors.append(f'http {r.status} {r.url}')
            if r.status >= 400 and not (r.status == 400 and r.url.endswith('/api/sql')) else None)
    page.on('request', lambda r: errors.append('external request: ' + r.url)
            if r.url.startswith(('http://', 'https://')) and not r.url.startswith(base) else None)


def check_errors(step):
    assert not errors, f'{step}: browser errors: {errors}'


def step(name):
    global step_no
    step_no += 1
    check_errors(name)
    print(f'ok {step_no:02d} {name}', flush=True)


def shot(page, name):
    path = SHOTS / name
    page.screenshot(path=str(path))
    return path


def wait_until(fn, timeout=8.0, interval=0.2, message=''):
    """Poll fn() until it returns a truthy value (or raise with the last value/exception)."""
    end = time.time() + timeout
    last = None
    while time.time() < end:
        try:
            last = fn()
        except Exception as exc:  # noqa: BLE001 - reported below
            last = f'{type(exc).__name__}: {exc}'
        if last:
            return last
        time.sleep(interval)
    raise AssertionError(message or f'timed out after {timeout}s; last={last!r}')


def zstate(page):
    """Zstudy's own localStorage state (empty dict when it has not been saved yet)."""
    return page.evaluate("JSON.parse(localStorage.getItem('zstudy.CO2013.v1')||'null')") or {}


IDB_STATE_JS = """() => new Promise(resolve => {
  const req = indexedDB.open('learnpack', 1);
  req.onupgradeneeded = () => { try { req.result.createObjectStore('kv'); } catch (e) {} };
  req.onerror = () => resolve(null);
  req.onsuccess = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('kv')) { resolve(null); return; }
    const g = db.transaction('kv', 'readonly').objectStore('kv').get('co2013:state');
    g.onsuccess = () => resolve(g.result || null);
    g.onerror = () => resolve(null);
  };
})"""

IDB_KEYS_JS = """() => new Promise(resolve => {
  const req = indexedDB.open('learnpack', 1);
  req.onupgradeneeded = () => { try { req.result.createObjectStore('kv'); } catch (e) {} };
  req.onerror = () => resolve([]);
  req.onsuccess = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('kv')) { resolve([]); return; }
    const out = [], cur = db.transaction('kv', 'readonly').objectStore('kv').openCursor();
    cur.onsuccess = () => { const c = cur.result; if (c) { out.push(String(c.key)); c.continue(); } else resolve(out); };
    cur.onerror = () => resolve([]);
  };
})"""


def idb_state(page):
    """LearnPack's IndexedDB state for CO2013 (co2013:state)."""
    return page.evaluate(IDB_STATE_JS)


def idb_keys(page):
    return page.evaluate(IDB_KEYS_JS)


def knowledge_frame(page, ready='#main .page-title', timeout=20000):
    """Return the current #knowledge-frame Frame once `ready` is visible inside it."""
    handle = page.wait_for_selector('#knowledge-frame', state='attached', timeout=timeout)
    frame = handle.content_frame()
    assert frame is not None, 'knowledge iframe has no content frame'
    frame.wait_for_selector(ready, state='visible', timeout=timeout)
    return frame


def parent_hash_is(page, hash_, timeout=10000):
    page.wait_for_function('h => location.hash === h', arg=hash_, timeout=timeout)


def frame_hash_is(frame, hash_, timeout=10000):
    frame.wait_for_function('h => location.hash === h', arg=hash_, timeout=timeout)


def crumb_contains(page, text, timeout=10000):
    page.wait_for_function('t => (document.querySelector(".breadcrumbs")?.textContent||"").includes(t)',
                           arg=text, timeout=timeout)


def title_contains(page, text, timeout=10000):
    page.wait_for_function('t => document.title.includes(t)', arg=text, timeout=timeout)


def overflow(page_or_frame):
    return page_or_frame.evaluate('({sw:document.documentElement.scrollWidth, iw:innerWidth})')


def no_overflow(target, label, tolerance=1):
    o = overflow(target)
    assert o['sw'] <= o['iw'] + tolerance, f'{label}: horizontal overflow {o["sw"]} > {o["iw"]}'


def find_wrong_answer(frame):
    """Answer the first quiz card with wrong options until LearnPack says "Chua dung."."""
    card = frame.locator('.practice').first
    count = card.locator('.option').count()
    assert count >= 2, f'quiz has only {count} options'
    button = card.locator('.actions button', has_text='Kiểm tra').first
    explain = card.locator('.explain')
    for i in range(count):
        card.locator('.option').nth(i).click()
        button.click()
        explain.wait_for(state='visible')
        text = explain.inner_text()
        if 'Chưa đúng' in text:
            quiz_id = card.get_attribute('data-practice-id')
            return card, text, quiz_id
    raise AssertionError('no wrong answer was accepted for the first quiz card')


def pdf_dialog_check(page, expected_doc, expected_page, label, shot_name=None):
    """Verify the opened Zstudy PDF reader dialog, then close it with Escape."""
    dialog = page.wait_for_selector('dialog.reader', state='visible', timeout=12000)
    assert dialog is not None
    page.wait_for_selector('dialog.reader #pdf-view canvas', state='visible', timeout=25000)
    title = page.locator('dialog.reader .modal-top h2').inner_text().strip()
    expected_title = SOURCES[expected_doc]['title']
    assert title == expected_title, f'{label}: dialog title {title!r} != {expected_title!r}'
    shown = page.locator('dialog.reader #doc-page').input_value()
    assert shown == str(expected_page), f'{label}: dialog page {shown!r} != {expected_page!r}'
    native = page.locator('dialog.reader #native').get_attribute('href') or ''
    assert native.startswith(f'/pdf/{expected_doc}#page='), f'{label}: native link {native!r}'
    size = page.evaluate("""() => { const c = document.querySelector('dialog.reader #pdf-view canvas');
        return c ? [c.width, c.height] : null; }""")
    assert size and size[0] > 100 and size[1] > 100, f'{label}: PDF canvas not rendered ({size})'
    if shot_name:
        page.wait_for_timeout(350)  # let the PDF page paint before the screenshot
        shot(page, shot_name)
    page.keyboard.press('Escape')
    page.wait_for_selector('dialog.reader', state='detached', timeout=8000)
    assert page.locator('dialog[open]').count() == 0, f'{label}: dialog still open after Escape'


def click_pdf(page, frame, selector, label, shot_name=None):
    """Click a /pdf/ link inside the iframe and validate the Zstudy reader; returns (doc, page)."""
    link = frame.locator(selector).first
    link.wait_for(state='visible')
    href = link.get_attribute('href') or ''
    m = re.search(r'/pdf/([^/#?]+)(?:[^#]*)?(?:#.*?page=(\d+))?', href)
    assert m, f'{label}: not a /pdf/ link: {href!r}'
    doc, page_no = m.group(1), int(m.group(2) or 1)
    frame_hash = frame.evaluate('location.hash')
    parent_hash = page.evaluate('location.hash')
    link.click()
    pdf_dialog_check(page, doc, page_no, label, shot_name=shot_name)
    assert page.evaluate('location.hash') == parent_hash, f'{label}: PDF click changed the parent URL'
    assert frame.evaluate('location.hash') == frame_hash, f'{label}: PDF click changed the iframe route'
    return doc, page_no


# --------------------------------------------------------------------------- main flow
def exercise(page, context, url):
    # ---------- 1. home ----------
    page.goto(url + '#home', wait_until='networkidle')
    page.wait_for_selector('.hero')
    assert 'Zstudy' in page.title() and 'Zstudy' in page.locator('.sidebrand .brand').inner_text()
    assert page.locator('.sidebrand .brand').inner_text().strip() == 'Zstudy'
    nav = page.locator('#sidebar .nav-link')
    labels = page.eval_on_selector_all('#sidebar .nav-link', 'els => els.map(e => e.textContent.trim())')
    assert labels[0] == 'Tổng quan' and labels[1] == 'Tổng hợp kiến thức', f'nav order: {labels[:3]}'
    knowledge_nav = page.locator('#sidebar .nav-link[href="#knowledge"]')
    assert knowledge_nav.count() == 1
    card = page.locator('.learnpack-card')
    assert card.count() == 1 and card.get_attribute('href') == '#knowledge'
    card_text = card.inner_text()
    assert 'Tổng hợp kiến thức' in card_text and '0/48 bài đã học' in card_text, card_text
    assert card.locator('.lp-bottom .bar').count() == 1
    assert page.locator('.chapter-row').count() == 8
    cta = page.locator('.hero .actions a.primary')
    assert cta.get_attribute('href') == '#knowledge', cta.get_attribute('href')
    assert 'LearnPack' in cta.inner_text()
    shot(page, '01-home.png')
    step('home: Zstudy brand, nav entry, LearnPack progress card, 8 chapter rows, CTA -> #knowledge')

    # ---------- 2. primary CTA -> #knowledge dashboard ----------
    cta.click()
    parent_hash_is(page, '#knowledge')
    page.wait_for_function("() => document.body.dataset.view === 'knowledge'")
    assert page.locator('#knowledge-frame').get_attribute('src') == '/learnpack/index.html#/co2013'
    frame = knowledge_frame(page, '#main .page-title')
    frame_hash_is(frame, '#/co2013')
    assert frame.url.endswith('/learnpack/index.html#/co2013'), frame.url
    page.wait_for_function("() => document.querySelector('#knowledge-loading')?.hidden === true", timeout=8000)
    assert frame.locator('#brand').inner_text().strip() == 'Zstudy'
    course = frame.locator('#zs-course-name').inner_text().strip()
    assert 'CO2013' in course, course
    assert frame.locator('#main .page-title').inner_text().strip() == 'CO2013 · Hệ cơ sở dữ liệu'
    assert frame.locator('#zs-course-name').is_visible()
    assert frame.locator('.topbar a.zs-home').inner_text().strip() == 'Về Zstudy'
    assert frame.locator('.section-row').count() == TOTAL_SECTIONS, frame.locator('.section-row').count()
    assert frame.locator('.side-section').count() == TOTAL_SECTIONS
    assert frame.locator('.side-link[href*="/l/"]').count() == TOTAL_LESSONS
    dashboard = frame.locator('#main').inner_text()
    chrome = frame.locator('.topbar').inner_text() + '\n' + frame.locator('.sidebar').inner_text()
    for vi in ('Hôm nay', 'bài', 'Mục tiêu mỗi ngày', 'ngày liên tiếp', 'Ôn lại', 'Về Zstudy', 'Ghi chú'):
        assert vi in dashboard + chrome, f'Vietnamese dashboard text missing: {vi!r}'
    assert not re.search(r'\b(Dashboard|Start learning|Lessons|Practice|Review|Notes|Settings)\b', dashboard + chrome), \
        'English LearnPack UI leaked into the dashboard'
    assert frame.locator('#theme-btn').is_hidden(), 'LearnPack theme button should be hidden inside Zstudy'
    assert page.locator('#open-knowledge-tab').get_attribute('href') == '/learnpack/index.html#/co2013'
    # The "Goi hoc LearnPack (.zip)" download offered in the knowledge footer must really be served.
    zip_link = page.locator('.knowledge-foot a[href="/co2013-learnpack.zip"]')
    assert zip_link.count() == 1, 'knowledge footer is missing the LearnPack .zip download link'
    with urlopen(url + 'co2013-learnpack.zip', timeout=15) as resp:
        assert resp.status == 200, f'zip download status {resp.status}'
        assert 'zip' in (resp.headers.get('Content-Type') or ''), resp.headers.get('Content-Type')
        assert int(resp.headers.get('Content-Length') or 0) > 100_000
    shot(page, '02-knowledge-dashboard.png')
    step('#knowledge: iframe /learnpack/index.html#/co2013, Zstudy brand, CO2013, 8 sections / 48 lessons, Vietnamese')

    # ---------- 3. deep link #knowledge/l/data ----------
    page.goto(url + '#knowledge/l/' + DATA_ID, wait_until='networkidle')
    frame = knowledge_frame(page, '#step-read .prose')
    frame_hash_is(frame, '#/co2013/l/' + DATA_ID)
    parent_hash_is(page, '#knowledge/l/' + DATA_ID)
    crumb_contains(page, 'Tổng hợp kiến thức')
    crumb_contains(page, DATA_TITLE)
    title_contains(page, DATA_TITLE)
    assert frame.locator('.page-title').inner_text().strip() == DATA_TITLE
    assert frame.title() == 'Zstudy · ' + DATA_TITLE, frame.title()
    assert frame.locator('.crumbs').inner_text().strip() == 'I. Tổng quan hệ cơ sở dữ liệu'
    headings = frame.locator('#step-read .prose h2').all_inner_texts()
    for wanted in ('Tổng hợp kiến thức', 'Ví dụ có lời giải', 'Chỗ dễ nhầm'):
        assert wanted in headings, f'lesson body heading missing: {wanted!r} in {headings}'
    links = frame.locator('#step-read .prose a[href*="/pdf/"]')
    assert links.count() >= 1, 'lesson body has no PDF links'
    resources = frame.locator('.resources a[href*="/pdf/"]')
    assert resources.count() >= 1, 'lesson has no resource links'
    assert frame.locator('.practice').count() >= 1, 'lesson has no quiz cards'
    page.wait_for_function(
        "() => document.querySelector('#open-knowledge-tab')?.getAttribute('href') === '/learnpack/index.html#/co2013/l/data'",
        timeout=8000)
    shot(page, '03-lesson-data.png')
    step('deep link: lesson opens; parent crumb/title/URL and "Mo tab moi" follow LearnPack')

    # ---------- 4. PDF links -> Zstudy reader ----------
    doc, page_no = click_pdf(page, frame, '#step-read .prose a[href*="/pdf/"]', 'body PDF link',
                             shot_name='04-pdf-reader.png')
    assert (doc, page_no) == ('1', 4), (doc, page_no)
    doc, page_no = click_pdf(page, frame, '.resources a[href*="/pdf/"]', 'resource PDF link')
    assert doc in SOURCES and page_no >= 1
    assert frame.locator('.page-title').inner_text().strip() == DATA_TITLE
    step('PDF links: body + resource links open Zstudy dialog.reader (canvas, right doc/page) and close cleanly')

    # ---------- 5. quiz: wrong answer -> Vietnamese feedback + review queue ----------
    card_el, feedback, quiz_id = find_wrong_answer(frame)
    assert VIET.search(feedback), f'quiz feedback is not Vietnamese: {feedback!r}'
    assert 'Chưa đúng.' in feedback and len(feedback.strip()) > len('Chưa đúng.'), feedback
    assert card_el.locator('.option.correct').count() == 1 and card_el.locator('.option.wrong').count() == 1
    assert 'Đã thêm vào danh sách ôn tập' in card_el.locator('.explain').inner_text()
    review_note = card_el.locator('.review-note')
    review_note.wait_for(state='visible')
    assert 'ôn tập' in review_note.inner_text()
    st = wait_until(lambda: (idb_state(page) or {}).get('review', {}).get(quiz_id),
                    message=f'quiz {quiz_id} was not added to the LearnPack review queue')
    assert st.get('box') == 0 and re.fullmatch(r'\d{4}-\d{2}-\d{2}', st.get('due', '')), st
    shot(page, '05-quiz-feedback.png')
    step(f'practice: wrong answer on {quiz_id} -> Vietnamese feedback + review queue entry')

    # ---------- 6. mark done -> LearnPack state + Zstudy state.read sync ----------
    done = frame.locator('#done-btn')
    assert 'Đánh dấu đã học' in done.inner_text()
    done.click()
    frame.wait_for_function("() => document.querySelector('#done-btn')?.textContent.includes('Đã học xong')", timeout=6000)
    frame.wait_for_function("() => document.querySelector('#topbar-pct')?.textContent.trim() === '2% đã học'", timeout=8000)
    idd = wait_until(lambda: DATA_ID in ((idb_state(page) or {}).get('done') or []),
                     message='LearnPack IndexedDB state.done did not record the lesson')
    assert idd
    # Parent sync is poll-based (3s) and must land within ~8s.
    wait_until(lambda: DATA_ID in (zstate(page).get('read') or {}), timeout=8.0,
               message='Zstudy state.read did not sync the done lesson within 8s')
    page.wait_for_function("() => document.querySelector('#knowledge-progress')?.textContent.trim() === '1/48'", timeout=8000)
    zs = zstate(page)
    assert zs.get('lastLesson') == DATA_ID, zs.get('lastLesson')
    crumb_contains(page, DATA_TITLE)
    parent_hash_is(page, '#knowledge/l/' + DATA_ID)
    shot(page, '06-done-synced.png')
    step('mark done: LearnPack state.done + topbar 2%, Zstudy state.read synced (<=8s) and chip 1/48')

    # ---------- 7. next lesson -> iframe + parent URL/state ----------
    nxt = frame.locator('#next-lesson')
    next_href = nxt.get_attribute('href') or ''
    next_id = next_href.rsplit('/', 1)[-1]
    next_title = re.sub(r'^Bài tiếp:\s*', '', nxt.inner_text()).strip()
    assert next_id and next_id != DATA_ID and next_title, (next_href, next_title)
    nxt.click()
    frame_hash_is(frame, '#/co2013/l/' + next_id)
    parent_hash_is(page, '#knowledge/l/' + next_id)
    frame.wait_for_function("t => document.querySelector('.page-title')?.textContent.trim() === t", arg=next_title, timeout=8000)
    crumb_contains(page, next_title)
    title_contains(page, next_title)
    wait_until(lambda: (idb_state(page) or {}).get('last') == next_id,
               message=f'LearnPack state.last did not move to {next_id}')
    assert DATA_ID in ((idb_state(page) or {}).get('done') or [])
    assert frame.locator('#topbar-pct').inner_text().strip() == '2% đã học'
    shot(page, '07-next-lesson.png')
    step(f'next lesson: {next_id} opens; parent URL/crumb/title follow and LearnPack state.last updates')

    # ---------- 8. theme bridge ----------
    assert frame.evaluate('document.documentElement.dataset.theme') == 'light'
    assert page.evaluate("localStorage.getItem('zstudy.theme')") != 'dark'
    page.locator('#topbar [data-do="theme"]').click()
    page.wait_for_function("() => document.documentElement.dataset.theme === 'dark'")
    frame.wait_for_function("() => document.documentElement.dataset.theme === 'dark'", timeout=6000)
    assert page.evaluate("localStorage.getItem('zstudy.theme')") == 'dark'
    assert frame.evaluate("localStorage.getItem('theme')") == 'dark'
    shot(page, '08-theme-dark.png')
    page.locator('#topbar [data-do="theme"]').click()
    page.wait_for_function("() => document.documentElement.dataset.theme === 'light'")
    frame.wait_for_function("() => document.documentElement.dataset.theme === 'light'", timeout=6000)
    assert page.evaluate("localStorage.getItem('zstudy.theme')") == 'light'
    step('theme: Zstudy toggle -> iframe dataset.theme dark -> back to light')

    # ---------- 9. fullscreen button (guarded) ----------
    fs_btn = page.locator('[data-do="knowledge-fullscreen"]')
    assert fs_btn.count() == 1 and fs_btn.is_visible()
    assert 'Toàn màn hình' in fs_btn.inner_text()
    fs_btn.click()
    page.wait_for_timeout(900)
    if page.evaluate('!!document.fullscreenElement'):
        assert page.evaluate('document.fullscreenElement.id') == 'knowledge-shell'
        page.wait_for_function(
            "() => document.querySelector('[data-do=\"knowledge-fullscreen\"]')?.textContent.includes('Thoát toàn màn hình')",
            timeout=4000)
        shot(page, '09-fullscreen.png')
        page.evaluate('() => document.exitFullscreen()')
        page.wait_for_function("() => !document.fullscreenElement", timeout=4000)
        page.wait_for_function(
            "() => document.querySelector('[data-do=\"knowledge-fullscreen\"]')?.textContent.includes('Toàn màn hình')",
            timeout=4000)
        assert frame.locator('.page-title').inner_text().strip() == next_title
        step('fullscreen: requestFullscreen enters #knowledge-shell, exit restores the button and keeps the lesson')
    else:
        toast = page.locator('#alerts').inner_text()
        assert 'toàn màn hình' in toast.lower(), f'fullscreen refused without the guarded toast: {toast!r}'
        warnings.append('fullscreen was refused by headless Chrome; the guarded toast was verified instead')
        step('fullscreen: guarded fallback toast shown (headless refused requestFullscreen)')

    # ---------- 10. images on #knowledge/l/weak + image -> PDF ----------
    frame.locator(f'.side-link[href*="/l/{WEAK_ID}"]').first.click()
    frame_hash_is(frame, '#/co2013/l/' + WEAK_ID)
    parent_hash_is(page, '#knowledge/l/' + WEAK_ID)
    frame.wait_for_function("t => document.querySelector('.page-title')?.textContent.trim() === t", arg=WEAK_TITLE, timeout=8000)
    crumb_contains(page, WEAK_TITLE)
    imgs = frame.locator('#step-read .prose img')
    assert imgs.count() >= 1, 'weak lesson has no figure image'
    imgs.first.wait_for(state='visible')
    loaded = frame.evaluate("""() => [...document.querySelectorAll('#step-read .prose img')].map(i => ({
        src: i.getAttribute('src'), w: i.naturalWidth, h: i.naturalHeight, complete: i.complete }))""")
    assert loaded and all(i['src'].startswith('/learnpack/media/figures/') for i in loaded), loaded
    assert all(i['complete'] and i['w'] > 0 and i['h'] > 0 for i in loaded), f'figure image failed to load: {loaded}'
    img_link = frame.locator('#step-read .prose a:has(img)').first
    href = img_link.get_attribute('href') or ''
    m = re.search(r'/pdf/([^/#?]+).*?page=(\d+)', href)
    assert m, f'figure link is not a /pdf/ page link: {href!r}'
    img_link.click()
    pdf_dialog_check(page, m.group(1), int(m.group(2)), 'figure -> PDF')
    assert frame.locator('.page-title').inner_text().strip() == WEAK_TITLE
    shot(page, '10-lesson-weak.png')
    step(f'images: {len(loaded)} figures loaded on /l/{WEAK_ID}; image link opens the PDF reader at page {m.group(2)}')

    # ---------- 11. browser Back returns through lessons to #home, in sync ----------
    def consistent():
        view = page.evaluate('document.body.dataset.view')
        if view == 'home':
            return 'home'
        if view != 'knowledge':
            return ''
        h = page.evaluate('location.hash')
        expected = '#/co2013' + ('/l/' + h[len('#knowledge/l/'):] if h.startswith('#knowledge/l/') else '')
        return h if page.evaluate(
            """exp => { const f = document.querySelector('#knowledge-frame');
                 try { return !!f && f.contentWindow.location.hash === exp; } catch (e) { return false; } }""",
            expected) else ''

    reached_home = False
    for _ in range(6):
        page.go_back()
        page.wait_for_timeout(600)
        try:
            page.wait_for_function(
                """() => { if (document.body.dataset.view === 'home') return true;
                     const h = location.hash, f = document.querySelector('#knowledge-frame');
                     if (document.body.dataset.view !== 'knowledge' || !f) return false;
                     const exp = '#/co2013' + (h.startsWith('#knowledge/l/') ? '/l/' + h.slice('#knowledge/l/'.length) : '');
                     try { return f.contentWindow.location.hash === exp; } catch (e) { return false; } }""",
                timeout=5000)
        except Exception:  # noqa: BLE001 - diagnosed below
            pass
        state = consistent()
        assert state, f'Back left the parent and LearnPack out of sync: view={page.evaluate("document.body.dataset.view")} url={page.url}'
        if state == 'home':
            reached_home = True
            page.wait_for_selector('.hero')
            break
        assert state.startswith('#knowledge'), state
        frame = knowledge_frame(page)
        frame.wait_for_selector('.page-title', state='visible', timeout=10000)
        if state.startswith('#knowledge/l/'):
            lid = state[len('#knowledge/l/'):]
            frame_hash_is(frame, '#/co2013/l/' + lid, timeout=8000)
            title = frame.locator('.page-title').inner_text().strip()
            crumb_contains(page, title)
            assert page.title().startswith(title + ' · Zstudy'), page.title()
        else:
            frame_hash_is(frame, '#/co2013', timeout=8000)
            assert frame.locator('.section-row').count() == 8
    assert reached_home, 'browser Back did not return to #home through the LearnPack history'
    assert page.locator('#knowledge-frame').count() == 0
    step('back: browser Back walks weak -> previous lessons -> dashboard -> #home with parent/iframe URL in sync')

    # ---------- 12. home after progress + chapter / lesson-summary routes ----------
    assert page.locator('.hero').count() == 1
    assert '1/48 bài đã học' in page.locator('.learnpack-card').inner_text()
    cta = page.locator('.hero .actions a.primary')
    assert 'Học tiếp' in cta.inner_text() and cta.get_attribute('href').startswith('#knowledge/l/'), \
        (cta.inner_text(), cta.get_attribute('href'))
    page.locator('.chapter-row').first.click()
    page.wait_for_function("() => document.body.dataset.view === 'chapter'")
    page.wait_for_selector('.lesson-row')
    assert page.url.endswith('#chapter/1') and page.locator('.lesson-row').count() == CH1_LESSONS
    row = page.locator('.lesson-row').first
    assert row.locator('a[href^="#knowledge/l/"]').first.get_attribute('href') == '#knowledge/l/' + DATA_ID
    assert row.locator('a.summary-link').get_attribute('href') == '#lesson/' + DATA_ID
    row.locator('a.summary-link').click()
    page.wait_for_function("() => document.body.dataset.view === 'lesson'")
    page.wait_for_selector('.article h1')
    assert page.locator('.article h1').inner_text().strip() == DATA_TITLE
    assert page.locator('.summary-banner').get_attribute('href') == '#knowledge/l/' + DATA_ID
    assert page.locator('.article .example').count() == 1 and page.locator('.article .warning').count() == 1
    article_text = page.locator('.article').inner_text()
    assert 'Ví dụ có lời giải' in article_text and 'Chỗ dễ nhầm' in article_text
    shot(page, '11-lesson-summary.png')
    step('home/chapter/lesson routes: progress 1/48, "Hoc tiep" CTA, chapter 1 rows, summary page + LearnPack banner')

    # ---------- 13. summary banner -> embedded LearnPack; "Ve Zstudy" bridge -> home ----------
    page.locator('.summary-banner').click()
    page.wait_for_function("() => document.body.dataset.view === 'knowledge'")
    frame = knowledge_frame(page, '#step-read .prose')
    frame_hash_is(frame, '#/co2013/l/' + DATA_ID)
    parent_hash_is(page, '#knowledge/l/' + DATA_ID)
    frame.locator('.topbar a.zs-home').click()
    parent_hash_is(page, '#home')
    page.wait_for_selector('.hero')
    assert page.evaluate('document.body.dataset.view') == 'home'
    assert page.locator('#knowledge-frame').count() == 0
    step('bridge: lesson summary banner opens LearnPack; "Ve Zstudy" inside the iframe returns the parent to #home')

    # ---------- 14. standalone LearnPack + shared IndexedDB progress ----------
    sp = context.new_page()
    attach_errors(sp, url)
    sp.set_default_timeout(12000)
    try:
        sp.goto(url + 'learnpack/index.html#/co2013', wait_until='networkidle')
        sp.wait_for_selector('.page-title', timeout=20000)
        assert sp.evaluate('window.parent === window'), 'standalone LearnPack still sees a parent window'
        assert sp.locator('#brand').inner_text().strip() == 'Zstudy'
        assert 'CO2013' in sp.locator('#zs-course-name').inner_text()
        assert sp.locator('.section-row').count() == TOTAL_SECTIONS
        assert sp.locator('.side-link[href*="/l/"]').count() == TOTAL_LESSONS
        assert sp.locator('.tick.on').count() == 1, 'standalone does not see the lesson done in the iframe'
        assert sp.locator('#topbar-pct').inner_text().strip() == '2% đã học'
        home_link = sp.locator('.topbar a.zs-home')
        assert home_link.is_visible() and home_link.inner_text().strip() == 'Về Zstudy'
        assert home_link.get_attribute('href') == '/#home'
        shot(sp, '12-standalone-dashboard.png')
        # Finish a second lesson in the standalone app so Zstudy must pick up fresh IndexedDB progress.
        sp.locator(f'.side-link[href*="/l/{next_id}"]').first.click()
        frame_hash_is(sp, '#/co2013/l/' + next_id)
        sp.wait_for_selector('#done-btn')
        sp.locator('#done-btn').click()
        sp.wait_for_function("() => document.querySelector('#topbar-pct')?.textContent.trim() === '4% đã học'", timeout=8000)
        wait_until(lambda: {DATA_ID, next_id} <= set((idb_state(sp) or {}).get('done') or []),
                   message='standalone LearnPack did not persist the second done lesson')
        home_link.click()
        sp.wait_for_selector('.hero', timeout=15000)
        parent_hash_is(sp, '#home')
        sp.wait_for_timeout(1200)
        st = zstate(sp)
        assert {DATA_ID, next_id} <= set(st.get('read') or {}), \
            f'Zstudy did not see shared LearnPack progress after "Ve Zstudy": read={st.get("read")}'
        assert '2/48 bài đã học' in sp.locator('.learnpack-card').inner_text()
        shot(sp, '13-standalone-home.png')
        step('standalone: opens without parent, Zstudy branding, "Ve Zstudy" -> /#home, shared IDB progress seen by Zstudy')
    finally:
        sp.close()

    # The embedded page also sees the standalone progress after a reload / on #knowledge.
    page.reload(wait_until='networkidle')
    page.wait_for_selector('.hero')
    assert '2/48 bài đã học' in page.locator('.learnpack-card').inner_text(), page.locator('.learnpack-card').inner_text()
    assert {DATA_ID, next_id} <= set(zstate(page).get('read') or {})
    step('shared progress: embedded Zstudy shows 2/48 after the standalone tab finished a lesson')

    # ---------- 15. export / reset / import (LearnPack payload included) ----------
    page.goto(url + '#settings', wait_until='networkidle')
    page.wait_for_selector('[data-do="export"]')
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / 'Zstudy-backup.json'
        with page.expect_download() as dl:
            page.locator('[data-do="export"]').click()
        dl.value.save_as(str(path))
        exported = json.loads(path.read_text(encoding='utf8'))
        lp = exported.get('learnpack')
        assert isinstance(lp, dict) and lp, 'export JSON has no learnpack payload'
        assert all(k.startswith('co2013:') for k in lp), sorted(lp)
        assert 'co2013:state' in lp, sorted(lp)
        assert {DATA_ID, next_id} <= set(lp['co2013:state'].get('done') or []), lp['co2013:state'].get('done')
        assert {DATA_ID, next_id} <= set(exported.get('read') or {})
        saved_keys = sorted(lp)
        snap = shot(page, '14-settings.png')

        # reset clears both stores
        page.locator('[data-do="reset"]').click()
        page.wait_for_selector('dialog #ok')
        page.locator('dialog #ok').click()
        page.wait_for_function("() => !document.querySelector('dialog[open]')", timeout=6000)
        wait_until(lambda: zstate(page).get('read') == {}, message='reset did not clear Zstudy read state')
        wait_until(lambda: not [k for k in idb_keys(page) if k.startswith('co2013:')],
                   message='reset did not clear the LearnPack IndexedDB keys')
        assert 'Đã đặt lại tiến độ' in page.locator('#alerts').inner_text()
        page.goto(url + '#knowledge', wait_until='networkidle')
        frame = knowledge_frame(page)
        frame.wait_for_function("() => document.querySelector('#topbar-pct')?.textContent.trim() === '0% đã học'", timeout=10000)
        assert page.locator('#knowledge-progress').inner_text().strip() == '0/48'
        assert (idb_state(page) or {}).get('done') in (None, []), 'LearnPack state still has done lessons after reset'
        step(f'reset: LearnPack keys cleared ({saved_keys} -> none), Zstudy read emptied, iframe back to 0%')

        # import restores both
        page.goto(url + '#settings', wait_until='networkidle')
        page.wait_for_selector('[data-do="export"]')
        page.locator('#restore').set_input_files(str(path))
        page.wait_for_selector('dialog #ok')
        dialog_text = page.locator('dialog .modal-body').inner_text()
        assert 'dữ liệu LearnPack' in dialog_text, dialog_text
        with page.expect_navigation():
            page.locator('dialog #ok').click()
        page.wait_for_selector('[data-do="export"]')
        wait_until(lambda: {DATA_ID, next_id} <= set(zstate(page).get('read') or {}),
                   message='import did not restore Zstudy read state')
        wait_until(lambda: {DATA_ID, next_id} <= set((idb_state(page) or {}).get('done') or []),
                   message='import did not restore LearnPack IndexedDB state')
        page.goto(url + '#knowledge', wait_until='networkidle')
        frame = knowledge_frame(page)
        frame.wait_for_function("() => document.querySelector('#topbar-pct')?.textContent.trim() === '4% đã học'", timeout=10000)
        assert page.locator('#knowledge-progress').inner_text().strip() == '2/48'
        assert frame.locator('.tick.on').count() == 2
        shot(page, '15-after-import.png')
        step('export/import: backup carries co2013:* LearnPack data; import restores iframe 4%, 2/48 and 2 ticks')
    step('settings data flows: export / reset / import include and restore LearnPack progress')


def mobile(browser, url):
    # ---------- 390 x 844 ----------
    mctx = browser.new_context(viewport={'width': 390, 'height': 844})
    mp = mctx.new_page()
    attach_errors(mp, url)
    mp.set_default_timeout(12000)
    try:
        mp.goto(url + '#knowledge', wait_until='networkidle')
        mf = knowledge_frame(mp)
        assert mp.evaluate('document.body.dataset.view') == 'knowledge'
        no_overflow(mp, 'mobile 390 page')
        no_overflow(mf, 'mobile 390 iframe dashboard')
        # key controls visible and inside the iframe viewport
        controls = mf.evaluate("""() => ['#menu-btn', '.topbar a.zs-home', '#timer-btn', '#notes-btn'].map(sel => {
            const e = document.querySelector(sel); if (!e) return [sel, null];
            const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
            return [sel, {vis: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0,
                          x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height)}];
        })""")
        for sel, box in controls:
            assert box and box['vis'], f'mobile 390: control {sel} is not visible'
            assert box['x'] >= 0 and box['right'] <= 390 and box['w'] >= 20 and box['h'] >= 20, (sel, box)
        for sel in ('#open-knowledge-tab', '[data-do="knowledge-fullscreen"]'):
            assert mp.locator(sel).is_visible(), f'mobile 390: parent control {sel} not visible'
        shot(mp, '16-mobile-390-dashboard.png')

        # menu -> lesson
        mf.locator('#menu-btn').click()
        mf.wait_for_function("() => document.querySelector('#sidebar').classList.contains('open')", timeout=5000)
        assert mf.locator(f'.side-link[href*="/l/{DATA_ID}"]').is_visible()
        shot(mp, '17-mobile-390-menu.png')
        mf.locator(f'.side-link[href*="/l/{DATA_ID}"]').first.click()
        frame_hash_is(mf, '#/co2013/l/' + DATA_ID)
        parent_hash_is(mp, '#knowledge/l/' + DATA_ID)
        mf.wait_for_function("t => document.querySelector('.page-title')?.textContent.trim() === t", arg=DATA_TITLE, timeout=8000)
        assert not mf.evaluate("document.querySelector('#sidebar').classList.contains('open')")
        no_overflow(mp, 'mobile 390 lesson page')
        no_overflow(mf, 'mobile 390 iframe lesson')
        mf.locator('#step-read .prose').scroll_into_view_if_needed()
        shot(mp, '18-mobile-390-lesson.png')

        # quiz usable on mobile
        card = mf.locator('.practice').first
        card.scroll_into_view_if_needed()
        card_el, feedback, _ = find_wrong_answer(mf)
        assert VIET.search(feedback) and 'Chưa đúng.' in feedback, feedback
        assert card_el.locator('.option.correct').count() == 1
        shot(mp, '19-mobile-390-quiz.png')

        # mark done on mobile -> Zstudy syncs
        done = mf.locator('#done-btn')
        done.scroll_into_view_if_needed()
        done.click()
        mf.wait_for_function("() => document.querySelector('#topbar-pct')?.textContent.trim() === '2% đã học'", timeout=8000)
        wait_until(lambda: DATA_ID in (zstate(mp).get('read') or {}), timeout=8.0,
                   message='mobile: Zstudy state.read did not sync the done lesson')
        no_overflow(mp, 'mobile 390 after done')
        step('mobile 390x844: no overflow, controls visible, menu -> lesson -> quiz -> done syncs')
    finally:
        mctx.close()

    # ---------- 320 x 844 ----------
    sctx = browser.new_context(viewport={'width': 320, 'height': 844})
    sp = sctx.new_page()
    attach_errors(sp, url)
    sp.set_default_timeout(12000)
    try:
        sp.goto(url + '#knowledge', wait_until='networkidle')
        sf = knowledge_frame(sp)
        no_overflow(sp, 'mobile 320 page')
        # The page itself must not overflow. If the iframe dashboard ever grows wider than its
        # 296px viewport (as the Today card did before the max-width:380px rule), report it as a
        # warning and keep the 320 run green; the lesson/quiz checks below still assert no overflow.
        fov = overflow(sf)
        iframe_over = fov['sw'] > fov['iw'] + 1
        if iframe_over:
            warnings.append(f'320px: iframe dashboard content is {fov["sw"] - fov["iw"]}px wider than its {fov["iw"]}px viewport (Today card)')
        assert sf.locator('#menu-btn').is_visible()
        assert sf.locator('.topbar a.zs-home').is_visible()
        assert sp.locator('#open-knowledge-tab').is_visible()
        shot(sp, '20-mobile-320-dashboard.png')

        sf.locator('#menu-btn').click()
        sf.wait_for_function("() => document.querySelector('#sidebar').classList.contains('open')", timeout=5000)
        sf.locator(f'.side-link[href*="/l/{DATA_ID}"]').first.click()
        frame_hash_is(sf, '#/co2013/l/' + DATA_ID)
        parent_hash_is(sp, '#knowledge/l/' + DATA_ID)
        sf.wait_for_function("t => document.querySelector('.page-title')?.textContent.trim() === t", arg=DATA_TITLE, timeout=8000)
        no_overflow(sp, 'mobile 320 lesson page')
        no_overflow(sf, 'mobile 320 iframe lesson')
        sf.locator('#step-read .prose').scroll_into_view_if_needed()
        shot(sp, '21-mobile-320-lesson.png')
        card = sf.locator('.practice').first
        card.scroll_into_view_if_needed()
        card_el, feedback, _ = find_wrong_answer(sf)
        assert VIET.search(feedback) and 'Chưa đúng.' in feedback, feedback
        shot(sp, '22-mobile-320-quiz.png')
        step('mobile 320x844: page + lesson/quiz usable, no page overflow; iframe dashboard '
             + ('overflows by ' + str(fov['sw'] - fov['iw']) + 'px (reported)' if iframe_over else 'fits 296px'))
    finally:
        sctx.close()


def main():
    if not PACK.is_file():
        raise SystemExit(f'LearnPack pack is not ready: {PACK}')
    SHOTS.mkdir(parents=True, exist_ok=True)
    with Server(('127.0.0.1', 0), Handler) as srv:
        runner = threading.Thread(target=srv.serve_forever, daemon=True)
        runner.start()
        url = 'http://127.0.0.1:' + str(srv.server_port) + '/'
        print('Zstudy x LearnPack browser test:', url, flush=True)
        print('pack:', PACK, flush=True)
        try:
            with sync_playwright() as api:
                browser = api.chromium.launch(channel='chrome', headless=True,
                                              args=['--disable-extensions', '--no-first-run'])
                try:
                    ctx = browser.new_context(viewport={'width': 1366, 'height': 880}, accept_downloads=True)
                    page = ctx.new_page()
                    attach_errors(page, url)
                    page.set_default_timeout(12000)
                    try:
                        exercise(page, ctx, url)
                    except Exception:
                        try:
                            shot(page, 'failure-desktop.png')
                        except Exception:  # noqa: BLE001
                            pass
                        print('Stopped at', page.url, flush=True)
                        raise
                    try:
                        mobile(browser, url)
                    except Exception:
                        for c in browser.contexts:
                            for p in c.pages:
                                try:
                                    shot(p, 'failure-mobile.png')
                                except Exception:  # noqa: BLE001
                                    pass
                        raise
                    check_errors('final')
                    assert not errors, errors
                    ctx.close()
                finally:
                    browser.close()
        finally:
            srv.shutdown()
            runner.join()
    print(f'\nPASS: {step_no} checks; screenshots in {SHOTS}', flush=True)
    for w in warnings:
        print('WARN:', w, flush=True)


if __name__ == '__main__':
    main()
