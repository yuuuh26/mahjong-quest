"""Isolated regression suite. Serve only a copy of dist at a project subpath."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from tempfile import TemporaryDirectory
from threading import Thread
from functools import partial
import os, shutil, json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def test(browser,root,url):
    ctx=browser.new_context(viewport={'width':412,'height':915},has_touch=True)
    page=ctx.new_page()
    errors=[];external=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: external.append(r.url) if not r.url.startswith(url) else None)
    page.set_default_timeout(4500)
    def click(act):
        page.locator(f'[data-a="{act}"]').first.tap()
    def snap(k):
        if os.getenv('CAPTURE'):page.screenshot(path=os.getenv('CAPTURE')+'/'+k+'.png',full_page=True)
    def width(w,h):
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
    page.goto(url)
    page.get_by_text('オフライン準備完了',exact=False).wait_for()
    snap('home')
    click('learn');snap('learn')
    for i,act in enumerate(['pick:1','pick:2','pick:1','pick:2','pick:0','pick:13','pick:0','answer:ツモ','answer:リーチ','answer:見送り','answer:ポン','answer:準備完了']):
        if i==5:click(act)
        click(act)
        if i<11:click('next')
    click('home');click('book')
    for j in range(4):
        click('stage:'+str(j));click('train:13');click('dropPractice');click('complete')
        assert 'ツモ！' in page.locator('main').inner_text()
        click('book')
    click('settings');click('toggle:motion')
    page.reload();click('settings')
    assert 'OFF' in page.locator('[data-a="toggle:motion"]').inner_text()
    click('home');ctx.set_offline(True);page.reload();click('game')
    initial=page.locator('.hand').inner_html()
    for w,h in [(320,640),(360,740),(390,844),(412,915),(915,412),(1366,768)]:
        width(w,h)
        tiles=page.locator('.hand .tile')
        assert tiles.count()==14
        for tile in tiles.all():
            box=tile.bounding_box()
            assert box['width']>=20 and box['x']>=0 and box['x']+box['width']<=w
        snap('game'+str(w))
    width(412,915)
    click('select:0');assert page.locator('.hand .selected').count()==1
    assert page.locator('.s0 .river .tile').count()==0
    page.reload();click('game');assert page.locator('.hand').inner_html()==initial
    click('select:0');click('select:0')
    page.wait_for_selector('.s0 .river .tile')
    page.reload();click('game');assert page.locator('.s0 .river .tile').count()==1
    for turn in range(22):
        page.wait_for_selector('.summary, [data-a="win"], .hand .good')
        if page.locator('.summary').count():break
        if page.locator('[data-a="win"]').count():click('win');continue
        page.locator('.hand .good').first.tap()
        click('discard')
        if turn==6:snap('midgame')
    assert page.locator('.summary').count()
    snap('end');click('home');click('settings')
    with page.expect_download() as dl:click('export')
    data=json.loads(Path(dl.value.path()).read_text())
    assert len(data['done'])==12 and len(data['practice'])==4 and data['games']==1
    ctx.set_offline(False)
    ctx.close()
    ctx=browser.new_context(has_touch=True)
    page=ctx.new_page()
    page.set_default_timeout(6000)
    page.goto(url);page.get_by_text('オフライン準備完了',exact=False).wait_for()
    click('settings')
    page.on('dialog',lambda d:d.accept())
    page.locator('#file').set_input_files({'name':'save.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.wait_for_selector('.hero');click('stats')
    assert '対戦 1局' in page.locator('main').inner_text()
    # Simulate a new cache generation and a rollback in the test copy.
    orig=(root/'sw.js').read_text()
    index=(root/'index.html').read_text()
    for prefix in ['update','']:
        (root/'index.html').write_text(index.replace('<title>','<title>'+prefix))
        (root/'sw.js').write_text(orig.replace('mahjong-quest-','mahjong-quest-'+prefix))
        page.evaluate('''async()=>{let r=await navigator.serviceWorker.ready;await r.update()}''')
        page.wait_for_function('''async()=>!!(await navigator.serviceWorker.getRegistration()).waiting''')
        page.close()
        page=ctx.new_page();page.goto(url);page.wait_for_function('''async()=>{let r=await navigator.serviceWorker.ready;return !r.waiting&&r.active?.state==='activated'}''');page.reload()
        assert page.title().startswith(prefix+'麻雀'),(prefix,page.title(),page.evaluate('caches.keys()'))
        click('stats');assert '対戦 1局' in page.locator('main').inner_text()
    assert not errors and not external,(errors,external)
    ctx.close()
    print('PASS: tutorial 12, drills 4, six sizes, double tap, resume, offline game, settings, transfer, update and rollback')
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root=Path(tmp)/'mahjong-quest'
    shutil.copytree('dist',root)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp))
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'] if getattr(os,'getuid',lambda:1)()==0 else [])
    try:test(browser,root,f'http://127.0.0.1:{server.server_port}/mahjong-quest/')
    finally:browser.close();server.shutdown()
