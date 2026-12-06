import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { assess } from './finance.mjs';
import { sampleForm, samplePng } from './seed.mjs';
import { start } from './test-server.mjs';

const type='HOUSE_CERTIFICATE';
const rules={version:1,annualRate:8,dti:50,ltv:80,equity:20,term:360,cashflow:0,dsrEnabled:true};

test('EMI, DTI, LTV and DSR match independently checked sample values',()=>{
  const result=assess(sampleForm(type),rules);
  assert.equal(result.outcome,'PASSED');
  assert.equal(result.metrics.emi,15055921.24);
  assert.equal(result.metrics.dti,40.1243);
  assert.equal(result.metrics.ltv,60);
  assert.equal(result.metrics.dsr,54.7149);
});

test('zero rate, missing input and zero income remain distinct',()=>{
  const form=sampleForm(type);
  assert.equal(assess(form,{...rules,annualRate:0}).metrics.emi,7500000);
  assert.equal(assess(sampleForm(type,true),rules).outcome,'FAILED');
  form.finance.otherIncome=null;
  assert.equal(assess(form,rules).outcome,'INCOMPLETE');
  const zero=assess(sampleForm(type,false,true),rules);
  assert.equal(zero.metrics.dti,null); assert.equal(zero.outcome,'INCOMPLETE');
});

test('loan flow: validation, ownership, concurrent claim, supplement, review, private report',async t=>{
  const {call,login}=await start(t);
  assert.equal((await call('/api/me')).status,401);
  const customer=await login('customer01'), outsider=await login('customer02');
  const review=await login('appraisal01'), rival=await login('appraisal02');
  const qhkh=await login('qhkh01');
  const created=await customer('/api/applications','POST',{type});
  assert.equal(created.status,201);
  const a=`/api/applications/${created.data.application.id}`;
  assert.equal((await outsider(a)).status,404);
  assert.equal((await qhkh(a)).status,403);
  const invalid=await customer(`${a}/submit`,'POST',{});
  assert.equal(invalid.data.application.status,'VALIDATION_REQUIRED');
  assert.equal(invalid.data.isValid,false);
  assert.equal((await customer(a,'PATCH',{version:1,...sampleForm(type)})).status,409);
  const patched=await customer(a,'PATCH',{version:invalid.data.application.version,...sampleForm(type)});
  assert.equal(patched.status,200,JSON.stringify(patched.data));
  let docId;
  for(const item of patched.data.application.checklist.filter(c=>c.required)){
    const body=new FormData();body.set('code',item.code);body.set('file',new Blob([samplePng],{type:'image/png'}),'chung-tu.png');
    const result=await customer(`${a}/documents`,'POST',body);
    assert.equal(result.status,201,JSON.stringify(result.data));docId=result.data.document.id;
  }
  assert.equal((await outsider(`${a}/documents/${docId}`)).status,404);
  assert.equal((await review(`${a}/documents/${docId}`)).status,404);
  const submitted=await customer(`${a}/submit`,'POST',{});
  assert.equal(submitted.data.application.status,'PRECHECK_PASSED');
  assert.equal((await customer(`${a}/continue`,'POST',{})).data.application.status,'PENDING_REVIEW');
  const claimed=await Promise.all([review(`${a}/claim`,'POST',{}),rival(`${a}/claim`,'POST',{})]);
  assert.deepEqual(claimed.map(r=>r.status).sort(),[200,409]);
  const assignee=claimed[0].status===200?review:rival;
  const request=await assignee(`${a}/supplement`,'POST',{items:[{key:'finance.income',reason:'Đối chiếu mới'}],note:'Cập nhật thu nhập'});
  assert.equal(request.data.application.status,'SUPPLEMENT_REQUIRED');
  assert.equal((await customer(a,'PATCH',{version:request.data.application.version,loan:{amount:12345}})).status,403);
  assert.equal((await customer(a,'PATCH',{version:request.data.application.version,finance:{income:49000000}})).status,200);
  assert.equal((await customer(`${a}/resubmit`,'POST',{})).data.application.status,'RESUBMITTED');
  assert.equal((await assignee(`${a}/finalize`,'POST',{})).status,409);
  const checks=Object.fromEntries(patched.data.application.checklist.filter(c=>c.required).map(c=>[c.code,'PASSED']));
  const reviewed=await assignee(`${a}/review`,'POST',{checks,outcome:'ELIGIBLE',note:'Đã xác minh dữ liệu giả lập.'});
  assert.equal(reviewed.data.application.precheck.metrics.income,49000000);
  assert.equal((await assignee(`${a}/finalize`,'POST',{})).data.application.status,'PENDING_REPORT');
  assert.equal((await customer(`${a}/report`)).status,404);
  assert.equal((await assignee(`${a}/publish`,'POST',{})).data.application.status,'COMPLETED');
  assert.equal((await assignee(`${a}/publish`,'POST',{})).status,200);
  assert.equal((await customer(`${a}/report`)).data.subarray(0,5).toString(),'%PDF-');
  assert.equal((await outsider(`${a}/report`)).status,404);
});

test('support flow: customer isolation, forwarding privacy and session invalidation',async t=>{
  const {login}=await start(t);
  const c=await login('customer01'), other=await login('customer02'), q=await login('qhkh01'), admin=await login('admin01');
  const adminId=(await admin('/api/me')).data.user.id;
  const qId=(await q('/api/me')).data.user.id;
  const payload={subject:'Lỗi tải tài liệu mẫu',category:'TECHNICAL',body:'Tôi cần hướng dẫn thao tác.',requestId:randomUUID()};
  const created=await c('/api/support','POST',payload);
  assert.ok([200,201].includes(created.status),JSON.stringify(created.data));
  const ticket=created.data.ticket;
  const p=`/api/support/${ticket.id}`;
  assert.ok([403,404].includes((await other(p)).status));
  assert.equal((await q(`${p}/claim`,'POST',{version:ticket.version,expectedVersion:ticket.version})).status,200);
  const message={body:'Ghi chú riêng 01',visibility:'INTERNAL',clientMessageId:randomUUID()};
  assert.ok([200,201].includes((await q(`${p}/messages`,'POST',message)).status));
  assert.ok([200,201].includes((await q(`${p}/messages`,'POST',message)).status));
  const detail=await c(p);
  assert.ok(!JSON.stringify(detail.data).includes(message.body));
  const forward=await q(`${p}/forward`,'POST',{receiverId:adminId,category:'TECHNICAL',reason:'Cần hướng dẫn',body:'Kiểm tra chức năng tệp.',requestId:randomUUID()});
  assert.ok([200,201].includes(forward.status),JSON.stringify(forward.data));
  const inbox=await admin('/api/support');
  assert.equal(inbox.data.forwarded.length,1);
  assert.ok([403,404].includes((await admin(p)).status));
  const ref=inbox.data.forwarded[0].id;
  assert.equal((await admin(`/api/support/forwarded/${ref}/respond`,'POST',{body:'Phản hồi chuyên môn riêng.'})).status,200);
  assert.ok(!JSON.stringify((await c(p)).data).includes('Phản hồi chuyên môn riêng.'));
  assert.equal((await admin(`/api/admin/users/${qId}/status`,'POST',{active:false})).status,200);
  assert.equal((await q('/api/me')).status,401);
  assert.equal((await c(p)).data.ticket.status,'NEW');
});

test('seed creates runnable sample applications and UI shell',async t=>{
  const {call,login}=await start(t,'1');
  const page=await call('/');assert.equal(page.status,200);assert.match(page.data.toString(),/HousingLoanChecker/i);
  const admin=await login('admin01');
  const stats=(await admin('/api/admin')).data.counts;
  assert.equal(stats.reduce((n,r)=>n+r.count,0),30);
  assert.equal(stats.find(r=>r.status==='COMPLETED').count,3);
});
