import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { start } from './test-server.mjs';

test('Chromium: four role dashboards, mobile navigation and draft persistence', {timeout:45000}, async t=>{
  const {origin}=await start(t,'1');
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const roles=[['customer01','Tổng quan'],['qhkh01','Tổng quan QHKH'],['appraisal01','Tổng quan'],['admin01','Tổng quan quản trị']];
  for(const [account,heading] of roles){
    const mobile=account==='customer01';
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900}});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',res=>{if(/\.(css|js|svg)$/.test(new URL(res.url()).pathname)&&res.status()>=400)errors.push(`${res.status()}: ${res.url()}`);});
    await page.goto(origin);
    await page.locator(`[data-demo="${account}"]`).click();
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
    await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    if(mobile){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      await page.getByRole('button',{name:'Mở hoặc thu gọn menu'}).click();
      await page.getByRole('navigation').getByRole('link',{name:'Tạo hồ sơ vay'}).click();
      await page.locator('input[value="HOUSE_DEVELOPER"]').check();
      await page.getByRole('button',{name:'Tạo bản nháp'}).click();
      const record=page.getByRole('heading',{name:/^HLC-\d{6}-\d+$/});
      await record.waitFor();
      const code=await record.textContent();
      await page.reload();
      await page.getByRole('heading',{name:code,exact:true}).waitFor();
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
});
