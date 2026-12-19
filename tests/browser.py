from playwright.sync_api import sync_playwright
from pathlib import Path
import os,subprocess,re,tempfile,json
root=Path(__file__).resolve().parents[1]
i=json.loads((root/'application.json').read_text('utf-8-sig'))['id']
output=root/'screenshots'
output.mkdir(exist_ok=True)
errors=[]
def shot(name):
 page.evaluate('window.scrollTo(0,0)')
 page.wait_for_timeout(160)
 assert not page.evaluate("document.documentElement.scrollWidth>innerWidth"),name
 page.screenshot(path=output/(name+'.png'))
def saved():
 for _ in range(100):
  if page.evaluate('saving===0 && !dirty'):return
  page.wait_for_timeout(50)
 raise RuntimeError(page.inner_text('#state'))
def click(t):
 page.get_by_role('button',name=t,exact=True).click()
def mobile():
 page.set_viewport_size({'width':390,'height':844})
def desktop():
 page.set_viewport_size({'width':1440,'height':980})
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as run:
 proc=subprocess.Popen(['node','backend/server.cjs'],cwd=root,stdout=subprocess.PIPE,env={**os.environ,'BIND_HOST':'127.0.0.1','PORT':'0','DB_PATH':str(Path(tmp)/'test.sqlite')})
 try:
  url=re.search(r'http:.+',proc.stdout.readline().decode()).group().strip()
  browser=run.chromium.launch(channel='chrome',headless=True)
  page=browser.new_page(locale='zh-CN',color_scheme='light',timezone_id='Asia/Shanghai')
  page.set_default_timeout(5000)
  page.on('pageerror',lambda error: (errors.append(str(error)),print(error)))
  page.on('dialog',lambda dialog:dialog.accept())
  desktop()
  page.goto(url)
  page.wait_for_selector('main:not([inert])')

  if i==19:
   assert page.evaluate("maskReview('联系 13800000000').includes('[号码已隐藏]')")
   score=page.evaluate('data.filter(x=>classify(x.t)===x.c).length')
   print('classification',score)
   assert score>=45
   shot('01-评价收件箱')
   mobile()
   page.fill('#text','5星 鱼籽很香\n3星 希望酱汁单独装\n1星 餐里有异物')
   click('读入并分类')
   saved()
   shot('02-手机差评提醒')
   page.click('#themeToggle')
   page.click('#priority')
   page.locator('#edit').scroll_into_view_if_needed()
   page.wait_for_timeout(200)
   page.screenshot(path=output/'03-手机食安复核.png')
   desktop()
   page.uncheck('#pending')
   page.select_option('#filter','好评')
   shot('04-分类与草稿')
   page.click('#themeToggle')
   click('店主审核并模拟发送')
   saved()
   click('标为已解决')
   saved()
   page.select_option('#stageFilter',index=2)
   shot('05-已解决')
   page.reload()
   page.wait_for_selector('main:not([inert])')
   assert page.evaluate('data.filter(x=>x.closed).length')==1

  for width in [320,375,428,768,1024]:
   page.set_viewport_size({'width':width,'height':850})
   assert not page.evaluate("document.documentElement.scrollWidth>innerWidth"),width
  assert not errors,errors
  print('PASS',i)
  browser.close()
 finally:
  proc.terminate()
  proc.wait()

