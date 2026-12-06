import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import PDFDocument from 'pdfkit';
import { assess } from './finance.mjs';

const require = createRequire(import.meta.url);
const font = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
export const now = () => new Date().toISOString();
export const sha = b => createHash('sha256').update(b).digest('hex');
export const defaultCriteria = { annualRate: 8, dti: 50, ltv: 80, equity: 20, term: 360, cashflow: 0 };
const draft = ['DRAFT','VALIDATION_REQUIRED'];
const types = ['HOUSE_CERTIFICATE','HOUSE_DEVELOPER'];
const personal = ['name','dob','cccd','issued','expires','issuer','phone','email','address','currentAddress','marital','job','employer'];
const loan = ['amount','price','equity','months','purpose','method'];
const finance = ['source','income','otherIncome','expenses','balance','debt','obligations','tenure','equitySource'];
const generalProperty = ['kind','name','address','area','value','ownership','legal'];
const certified = ['certificate','parcel','transferContract'];
const developer = ['project','developer','unit','saleContract','contractValue','paid','paymentProgress'];
const fields = { personal,loan,finance,property:[...generalProperty,...certified,...developer] };
const numeric = new Set(['amount','price','equity','months','income','otherIncome','expenses','balance','debt','obligations','tenure','area','value','contractValue','paid']);
const positive = new Set(['amount','price','months','area','value','contractValue']);
const documents = {
  CCCD_FRONT:'CCCD mặt trước',CCCD_BACK:'CCCD mặt sau',MARRIAGE_CERTIFICATE:'Giấy đăng ký kết hôn',SINGLE_STATUS_CERTIFICATE:'Giấy xác nhận độc thân',
  EMPLOYMENT_CONTRACT:'Hợp đồng lao động',SALARY_STATEMENT:'Sao kê lương',BANK_STATEMENT:'Sao kê ngân hàng',FINANCIAL_STATEMENT:'Báo cáo tài chính',
  TAX_DOCUMENT:'Chứng từ thuế',BUSINESS_REGISTRATION:'Đăng ký kinh doanh',OTHER_INCOME_PROOF:'Chứng minh nguồn thu khác',
  LAND_CERTIFICATE:'Giấy chứng nhận quyền sử dụng đất',TRANSFER_CONTRACT:'Hợp đồng chuyển nhượng',SALE_CONTRACT:'Hợp đồng mua bán',
  PAYMENT_NOTICE:'Thông báo đóng tiền',PAYMENT_RECEIPT:'Chứng từ thanh toán',EQUITY_PROOF:'Chứng từ vốn tự có',
};
const scopes = a => ({personal:JSON.parse(a.personal),loan:JSON.parse(a.loan),finance:JSON.parse(a.finance),property:JSON.parse(a.property)});
const json = JSON.stringify;
const typedProperty = (type, key) => generalProperty.includes(key) || (type === types[0] ? certified : developer).includes(key);
const sources = ['SALARY','BUSINESS_OWNER','HOUSEHOLD_BUSINESS','RENTAL','MIXED','OTHER'];

function sanitize(field, value, fail) {
  if (value === null || value === '') return null;
  if (numeric.has(field)) {
    if (!['number','string'].includes(typeof value) || !/^\d{1,13}(\.\d{1,2})?$/.test(String(value)) || (positive.has(field) && +value <= 0) ||
        (['months','tenure'].includes(field) && (!Number.isInteger(+value) || +value > 1200))) fail(400, `Giá trị không hợp lệ: ${field}.`);
    return String(value);
  }
  if (typeof value !== 'string' || value.trim().length > 500) fail(400, `Nội dung không hợp lệ: ${field}.`);
  const v = value.trim();
  if (!v) return null;
  const choices = {marital:['SINGLE','MARRIED'],source:sources,method:['EMI']};
  if (choices[field] && !choices[field].includes(v)) fail(400, `Lựa chọn không hợp lệ: ${field}.`);
  return v;
}

function checklist(a, form, docs) {
  const codes = ['CCCD_FRONT','CCCD_BACK'];
  if (form.personal.marital) codes.push(form.personal.marital === 'MARRIED' ? 'MARRIAGE_CERTIFICATE' : 'SINGLE_STATUS_CERTIFICATE');
  const source = form.finance.source;
  if (source === 'SALARY') codes.push('EMPLOYMENT_CONTRACT','SALARY_STATEMENT');
  else if (source === 'BUSINESS_OWNER') codes.push('BUSINESS_REGISTRATION','FINANCIAL_STATEMENT','TAX_DOCUMENT');
  else if (source === 'HOUSEHOLD_BUSINESS') codes.push('BUSINESS_REGISTRATION','TAX_DOCUMENT');
  else if (source) codes.push('OTHER_INCOME_PROOF');
  codes.push(...(a.type === types[0] ? ['LAND_CERTIFICATE','TRANSFER_CONTRACT'] : ['SALE_CONTRACT','PAYMENT_NOTICE','PAYMENT_RECEIPT']));
  return [...codes,'EQUITY_PROOF'].map(code => ({ code,label:documents[code],required:code !== 'EQUITY_PROOF',documentId:docs.find(d=>d.code===code)?.id ?? null }));
}

function validate(a, form, docs) {
  const needed = { personal:['name','dob','cccd','issued','expires','phone','address','marital'], loan, finance:['source','income','otherIncome','expenses','balance','debt','obligations'],
    property:['kind','address','area','value',...(a.type===types[0] ? ['certificate','parcel','transferContract'] : ['project','developer','unit','saleContract','contractValue','paid'])] };
  const missingFields = Object.entries(needed).flatMap(([scope, keys]) => keys.filter(k => form[scope][k] == null).map(k => `${scope}.${k}`));
  const missingDocuments = checklist(a,form,docs).filter(d=>d.required&&!d.documentId).map(d=>d.code);
  const errors = [];
  const p = form.personal;
  const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
  const realDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
  if (p.cccd && !/^\d{12}$/.test(p.cccd)) errors.push('CCCD phải có 12 chữ số.');
  if ([p.dob,p.issued,p.expires].some(d=>d&&!realDate(d)) || (p.dob && p.dob>=day) || (p.issued && (p.issued>day || p.issued<=p.dob)) ||
      (p.expires && (p.expires<=day || p.expires<=p.issued))) errors.push('Kiểm tra ngày sinh, ngày cấp và ngày hết hạn CCCD.');
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) errors.push('Email không hợp lệ.');
  if (p.phone && !/^\+?[0-9 ()-]{8,20}$/.test(p.phone)) errors.push('Số điện thoại không hợp lệ.');
  if (form.loan.price != null && (+form.loan.amount > +form.loan.price || +form.loan.equity > +form.loan.price)) errors.push('Khoản vay và vốn tự có không được vượt giá nhà.');
  if (form.property.paid != null && form.property.contractValue != null && +form.property.paid > +form.property.contractValue) errors.push('Số tiền đã trả vượt giá trị hợp đồng.');
  return {isValid:!missingFields.length&&!missingDocuments.length&&!errors.length,missingFields,missingDocuments,errors};
}

function renderPdf(data) {
  return new Promise((resolve,reject) => {
    const doc = new PDFDocument({size:'A4',margin:48,info:{Title:'HousingLoanChecker'}});
    const chunks = [];
    doc.on('data', chunk=>chunks.push(chunk)); doc.on('error', reject); doc.on('end',()=>resolve(Buffer.concat(chunks)));
    const vnd = v => v == null ? 'Chưa tính' : `${new Intl.NumberFormat('vi-VN').format(v)} VND`;
    const result = {ELIGIBLE:'Đủ điều kiện tiền thẩm định',NOT_ELIGIBLE:'Chưa đủ điều kiện',NEED_MORE_INFORMATION:'Cần thêm thông tin'};
    const status = {PASSED:'Đạt',FAILED:'Không đạt',NOT_APPLICABLE:'Không áp dụng',INCOMPLETE:'Thiếu dữ liệu'};
    doc.font(font).fillColor('#0b2545').fontSize(20).text('Báo cáo tiền thẩm định');
    doc.fontSize(10).text(`${data.reportCode} | ${data.code}`).moveDown();
    doc.fontSize(13).text(result[data.review.outcome]).moveDown();
    doc.fontSize(10).text(`Khách hàng: ${data.name}\nNhân viên thẩm định: ${data.appraiser}\nNgày lập: ${new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(data.at))}\nTài sản: ${data.property}\nKhoản vay: ${vnd(data.amount)} | ${data.months} tháng`).moveDown();
    doc.text(`EMI: ${vnd(data.metrics.emi)}\nDTI: ${data.metrics.dti ?? 'Chưa tính'} %\nLTV: ${data.metrics.ltv ?? 'Chưa tính'} %\nDòng tiền còn lại: ${vnd(data.metrics.cashflow)}`).moveDown();
    for (const item of data.checklist) doc.text(`${item.label}: ${status[data.review.checks[item.code]] ?? 'Chưa kiểm tra'}`);
    doc.moveDown().text(`Nhận xét: ${data.review.note || 'Không có'}`);
    if (data.review.overrideReason) doc.text(`Căn cứ khác biệt: ${data.review.overrideReason}`);
    doc.moveDown().text('Bước tiếp theo: Liên hệ ngân hàng để được hướng dẫn chuẩn bị hồ sơ.');
    doc.moveDown().text('Bản mô phỏng. Kết quả không phải quyết định cấp tín dụng hoặc cam kết giải ngân.');
    doc.end();
  });
}

export async function applicationRoute(ctx) {
  const {db,user,path,method,body,json:send,fail,tx,notify,audit,binary,multipart,reconcile} = ctx;
  const m = /^\/api\/applications(?:\/(\d+)(?:\/([a-z-]+)(?:\/(\d+))?)?)?$/.exec(path);
  if (!m) return false;
  const [,rawId,action,docId] = m, id = +rawId;
  const actor = user.id, customer = user.role==='CUSTOMER', appraiser = user.role==='APPRAISER';
  if (!customer&&!appraiser) fail(403,'Bạn không có quyền truy cập hồ sơ vay.');
  const get = () => db.prepare('SELECT * FROM applications WHERE id=?').get(id);
  const docs = () => db.prepare('SELECT id,code,name,status,mime,sha256,at FROM documents WHERE application_id=? AND current=1 ORDER BY id').all(id);
  const latest = () => db.prepare('SELECT * FROM snapshots WHERE application_id=? ORDER BY number DESC LIMIT 1').get(id);
  const precheck = snap => snap && db.prepare('SELECT payload FROM prechecks WHERE snapshot_id=?').get(snap.id);
  const supp = () => db.prepare('SELECT * FROM supplements WHERE application_id=? ORDER BY id DESC LIMIT 1').get(id);
  const review = () => db.prepare('SELECT * FROM reviews WHERE application_id=?').get(id);
  const activeCriteria = () => db.prepare('SELECT * FROM criteria_sets WHERE active=1').get();
  const history = () => db.prepare('SELECT status,at FROM application_history WHERE application_id=? ORDER BY id').all(id);
  const owned = a => customer && a?.customer_id===actor;
  const assigned = a => appraiser && a?.assigned_to===actor;
  const authorize = a => { if (!owned(a)&&!assigned(a)) fail(404,'Không tìm thấy hồ sơ.'); };
  const summary = a => ({id:a.id,code:a.code,type:a.type,status:a.status,loanAmount:a.loanAmount,months:a.months,createdAt:a.created_at,updatedAt:a.updated_at,customerName:a.customerName});
  const change = (a, next, who=actor) => {
    if (a.status===next) return;
    const at=now();
    db.prepare('UPDATE applications SET status=?, version=version+1, updated_at=? WHERE id=?').run(next,at,a.id);
    db.prepare('INSERT INTO application_history(application_id,status,actor,at) VALUES(?,?,?,?)').run(a.id,next,who,at);
    audit(who, next, a.code);
    a.status=next;
  };
  const detail = a => {
    const form=scopes(a), files=docs(), p=precheck(latest()), s=supp(), r=review();
    return {...summary(a),version:a.version,...form,documents:files,checklist:checklist(a,form,files),precheck:p?JSON.parse(p.payload):null,history:history(),
      supplement:s?{items:JSON.parse(s.items),note:s.note,status:s.status}:null,
      review:r&&(appraiser||a.status==='COMPLETED')?{...JSON.parse(r.payload),confirmed:!!r.confirmed}:null,
      report:db.prepare('SELECT code,at FROM reports WHERE application_id=?').get(id)??null,assignedTo:a.assigned_to};
  };
  const snapshot = (a,form,files,criteria=activeCriteria()) => {
    if (!criteria) fail(503,'Chưa có bộ tiêu chí hoạt động.');
    const payload=json({...form,documents:files,checklist:checklist(a,form,files)});
    const n=(latest()?.number??0)+1;
    const snapId=db.prepare('INSERT INTO snapshots(application_id,number,criteria_version,payload,hash,at) VALUES(?,?,?,?,?,?)').run(id,n,criteria.version,payload,sha(payload),now()).lastInsertRowid;
    const result=assess(form,{...JSON.parse(criteria.payload),version:criteria.version});
    db.prepare('INSERT INTO prechecks(snapshot_id,payload,at) VALUES(?,?,?)').run(snapId,json(result),now());
    return {snapId,result};
  };
  if (!rawId && method==='GET') {
    const where=customer?'a.customer_id=?':'(a.assigned_to=? OR (a.status=\'PENDING_REVIEW\' AND a.assigned_to IS NULL))';
    const rows=db.prepare(`SELECT a.id,a.code,a.type,a.status,a.created_at,a.updated_at,json_extract(a.loan,'$.amount') AS loanAmount,json_extract(a.loan,'$.months') AS months,u.name AS customerName FROM applications a JOIN users u ON u.id=a.customer_id WHERE ${where} ORDER BY a.updated_at DESC`).all(actor);
    return send({applications:rows.map(summary)});
  }
  if (!rawId && method==='POST') {
    if (!customer) fail(403,'Chỉ khách hàng được tạo hồ sơ.');
    const {type}=await body();
    if (!types.includes(type)) fail(400,'Loại hồ sơ không hợp lệ.');
    const created=tx(()=>{
      const at=now();
      const newId=db.prepare('INSERT INTO applications(code,customer_id,type,created_at,updated_at,personal) VALUES(?,?,?,?,?,?)').run(`draft-${actor}`,actor,type,at,at,json({name:user.name})).lastInsertRowid;
      const code=`HLC-${at.slice(0,7).replace('-','')}-${String(newId).padStart(6,'0')}`;
      db.prepare('UPDATE applications SET code=? WHERE id=?').run(code,newId);
      db.prepare('INSERT INTO application_history(application_id,status,actor,at) VALUES(?,?,?,?)').run(newId,'DRAFT',actor,at);
      audit(actor,'CREATE_APPLICATION',code);
      return {id:newId,code,type,status:'DRAFT',version:1};
    });
    return send({application:created},201);
  }
  if (!id) return false;
  if (method==='GET') {
    const a=get(); authorize(a);
    if (!action) return send({application:detail(a)});
    if (action==='history') return send({history:history()});
    if (action==='documents' && !docId) return send({documents:docs()});
    if (action==='documents' && docId) {
      const d=db.prepare('SELECT name,mime,data FROM documents WHERE application_id=? AND id=?').get(id,+docId);
      if (!d) fail(404,'Không tìm thấy tài liệu.');
      return binary(d.data,d.mime,d.name);
    }
    if (action==='report') {
      const r=db.prepare('SELECT code,pdf FROM reports WHERE application_id=?').get(id);
      if (!r) fail(404,'Báo cáo chưa phát hành.');
      return binary(r.pdf,'application/pdf',`${r.code}.pdf`);
    }
    return false;
  }
  const want = (condition,msg='Không thể thực hiện ở trạng thái hiện tại.')=>{if(!condition)fail(409,msg);};
  const tell = (a,title,content,to=a.customer_id)=>notify(to,title,content,`/applications/${id}`);
  if (method==='POST'&&action==='documents'&&!docId) {
    authorize(get());
    if (!customer) fail(403,'Chỉ khách hàng được tải giấy tờ.');
    const form=await multipart(), code=form.get('code'), file=form.get('file');
    if (!Object.hasOwn(documents,String(code)) || !(file instanceof File) || !file.size || file.size>10*1024*1024) fail(400,'Tệp hoặc loại tài liệu không hợp lệ (tối đa 10 MB).');
    const bytes=Buffer.from(await file.arrayBuffer());
    const mime=bytes.subarray(0,5).toString()==='%PDF-'&&bytes.subarray(-1024).includes(Buffer.from('%%EOF'))?'application/pdf':
      bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&bytes.subarray(-8,-4).toString()==='IEND'?'image/png':
      bytes.subarray(0,3).toString('hex')==='ffd8ff'&&bytes.subarray(-2).toString('hex')==='ffd9'?'image/jpeg':null;
    if (!mime || mime!==file.type) fail(400,'Nội dung tệp không đúng định dạng PDF, PNG hoặc JPEG.');
    return send(tx(()=>{
      const a=get();authorize(a);
      const allowed=draft.includes(a.status)?checklist(a,scopes(a),docs()).some(d=>d.code===code):
        a.status==='SUPPLEMENT_REQUIRED'&&JSON.parse(supp()?.items??'[]').some(i=>i.key===`document.${code}`);
      if (!allowed) fail(403,'Không được tải loại tài liệu này ở bước hiện tại.');
      const previous=db.prepare('SELECT id FROM documents WHERE application_id=? AND code=? AND current=1').get(id,code);
      if (previous) db.prepare("UPDATE documents SET current=0,status='SUPERSEDED' WHERE id=?").run(previous.id);
      const name=file.name.replace(/[\u0000-\u001f\u007f/\\]/g,'_').slice(0,200)||'tai-lieu';
      const result=db.prepare('INSERT INTO documents(application_id,code,name,mime,sha256,data,at,previous_id) VALUES(?,?,?,?,?,?,?,?)').run(id,code,name,mime,sha(bytes),bytes,now(),previous?.id??null);
      db.prepare('UPDATE applications SET version=version+1,updated_at=? WHERE id=?').run(now(),id);
      audit(actor,'UPLOAD_DOCUMENT',a.code);
      return {document:{id:result.lastInsertRowid,code,name,status:'PENDING_VERIFICATION'},application:detail(get())};
    }),201);
  }
  if (method==='POST'&&action==='publish'&&!docId) {
    const a=get();authorize(a);
    if (!assigned(a)) fail(403,'Chỉ nhân viên phụ trách được phát hành.');
    if (a.status==='COMPLETED') return send({application:detail(a)});
    const r=review(); want(a.status==='PENDING_REPORT'&&r?.confirmed);
    const snap=latest(), form=JSON.parse(snap.payload), result=JSON.parse(precheck(snap).payload), at=now();
    const reportCode=`HLC-RPT-${at.slice(0,7).replace('-','')}-${String(id).padStart(6,'0')}`;
    const data={reportCode,code:a.code,at,name:form.personal.name,appraiser:user.name,property:form.property.name||form.property.address,amount:+form.loan.amount,
      months:form.loan.months,metrics:result.metrics,checklist:form.checklist,review:JSON.parse(r.payload)};
    const pdf=await renderPdf(data);
    return send(tx(()=>{
      const fresh=get();authorize(fresh);
      if (!db.prepare('SELECT active FROM users WHERE id=?').get(actor)?.active) fail(403,'Tài khoản đã bị khóa.');
      if(fresh.status==='COMPLETED')return {application:detail(fresh)};
      want(fresh.status==='PENDING_REPORT'&&review()?.confirmed);
      db.prepare('INSERT INTO reports(application_id,code,payload,pdf,hash,at) VALUES(?,?,?,?,?,?)').run(id,reportCode,json(data),pdf,sha(pdf),at);
      change(fresh,'COMPLETED',null);reconcile?.(db,id);
      tell(fresh,'Đã phát hành báo cáo',`Kết quả tiền thẩm định ${fresh.code} đã sẵn sàng.`);
      return {application:detail(get())};
    }));
  }
  if (docId || (method!=='POST' && !(method==='PATCH'&&!action))) return false;
  const input=await body();
  return send(tx(()=>{
    const a=get();
    if(action==='claim') {
      if(!appraiser)fail(403,'Chỉ nhân viên thẩm định được tiếp nhận.');
      if(!a)fail(404,'Không tìm thấy hồ sơ.');
      want(a.status==='PENDING_REVIEW'&&!a.assigned_to,'Hồ sơ không còn trong hàng đợi.');
      db.prepare('UPDATE applications SET assigned_to=? WHERE id=?').run(actor,id);
      change(a,'UNDER_REVIEW');tell(a,'Đã tiếp nhận hồ sơ',a.code);
      return {application:detail(get())};
    }
    authorize(a);
    const form=scopes(a);
    if (method==='PATCH') {
      if (!owned(a)) fail(403,'Không được sửa dữ liệu khách hàng.');
      want(draft.includes(a.status)||a.status==='SUPPLEMENT_REQUIRED');
      want(input.version===a.version,'Hồ sơ đã thay đổi. Hãy tải lại trước khi lưu.');
      const requested=a.status==='SUPPLEMENT_REQUIRED'?new Set(JSON.parse(supp()?.items??'[]').map(i=>i.key)):null;
      for (const [scope, keys] of Object.entries(fields)) {
        if (input[scope]===undefined) continue;
        if (!input[scope]||typeof input[scope]!=='object'||Array.isArray(input[scope])) fail(400,'Dữ liệu bước không hợp lệ.');
        for (const [key,value] of Object.entries(input[scope])) {
          if (!keys.includes(key)||(scope==='property'&&!typedProperty(a.type,key))||(requested&&!requested.has(`${scope}.${key}`))) fail(403,'Trường này không được phép thay đổi.');
          form[scope][key]=sanitize(key,value,fail);
        }
      }
      db.prepare('UPDATE applications SET personal=?,loan=?,finance=?,property=?,version=version+1,updated_at=? WHERE id=?').run(...Object.keys(fields).map(k=>json(form[k])),now(),id);
      audit(actor,'UPDATE_APPLICATION',a.code);
    } else if (['validate','submit','continue','revise','resubmit'].includes(action)) {
      if(!owned(a)) fail(403,'Thao tác chỉ dành cho chủ hồ sơ.');
      if (action==='continue') {
        want(a.status==='PRECHECK_PASSED');change(a,'PENDING_REVIEW');
      } else if (action==='revise') {
        want(['PRECHECK_FAILED','PRECHECK_INCOMPLETE'].includes(a.status));change(a,'DRAFT');
      } else if (action==='resubmit') {
        if (a.status==='RESUBMITTED') return {application:detail(a)};
        const s=supp();want(a.status==='SUPPLEMENT_REQUIRED'&&s?.status==='OPEN');
        const validation=validate(a,form,docs());
        const prior=JSON.parse(db.prepare('SELECT payload FROM snapshots WHERE id=?').get(s.base_snapshot).payload);
        for(const item of JSON.parse(s.items)){
          const [scope,key]=item.key.split('.');
          if(scope==='document') {
            const old=prior.documents.find(d=>d.code===key),current=docs().find(d=>d.code===key);
            if(!current||current.id===old?.id)validation.errors.push(`Chưa bổ sung ${documents[key]}.`);
          }else if(form[scope][key]==null||form[scope][key]===prior[scope][key])validation.errors.push(`Chưa sửa ${item.key}.`);
        }
        if (!validation.isValid||validation.errors.length) return {...validation,isValid:false,application:detail(a)};
        const {snapId}=snapshot(a,form,docs());
        db.prepare("UPDATE supplements SET status='SUBMITTED',submitted_snapshot=? WHERE id=?").run(snapId,s.id);
        change(a,'RESUBMITTED');tell(a,'Khách hàng đã nộp bổ sung',a.code,a.assigned_to);
      } else {
        if (action==='submit'&&['PRECHECK_PASSED','PRECHECK_FAILED','PRECHECK_INCOMPLETE'].includes(a.status)) return {application:detail(a),isValid:true};
        want(draft.includes(a.status));
        if(input.version!==undefined)want(input.version===a.version,'Hồ sơ đã thay đổi. Hãy tải lại trước khi nộp.');
        const files=docs(), validation=validate(a,form,files);
        if(!validation.isValid){change(a,'VALIDATION_REQUIRED',null);return {...validation,application:detail(get())};}
        if(action==='validate')return {...validation,application:detail(get())};
        change(a,'PENDING_ASSESSMENT');change(a,'ASSESSING',null);
        const {result}=snapshot(a,form,files);
        change(a,`PRECHECK_${result.outcome}`,null);tell(a,'Đã có kết quả sơ bộ',a.code);
        return {...validation,application:detail(get())};
      }
    } else if (['supplement','review','finalize'].includes(action)) {
      if(!assigned(a))fail(403,'Thao tác chỉ dành cho nhân viên phụ trách.');
      const s=supp(), snap=latest(), r=review();
      if(action==='supplement'){
        want(['UNDER_REVIEW','RESUBMITTED'].includes(a.status));
        if(!Array.isArray(input.items)||!input.items.length||input.items.length>20)fail(400,'Cần ít nhất một mục bổ sung.');
        const allowed=new Set([...Object.entries(fields).flatMap(([scope,keys])=>keys.filter(k=>scope!=='property'||typedProperty(a.type,k)).map(k=>`${scope}.${k}`)),...checklist(a,form,docs()).map(d=>`document.${d.code}`)]);
        const seen=new Set();
        const items=input.items.map(i=>{
          if(!i||!allowed.has(i.key)||seen.has(i.key)||typeof i.reason!=='string'||!i.reason.trim()||i.reason.length>500)fail(400,'Mục bổ sung hoặc lý do không hợp lệ.');
          seen.add(i.key); return {key:i.key,reason:i.reason.trim()};
        });
        if(a.status==='RESUBMITTED'&&s?.status==='SUBMITTED')db.prepare("UPDATE supplements SET status='REJECTED' WHERE id=?").run(s.id);
        db.prepare("INSERT INTO supplements(application_id,base_snapshot,status,items,note,at) VALUES(?,?,'OPEN',?,?,?)").run(id,snap.id,json(items),String(input.note??'').slice(0,1000),now());
        if(a.status==='RESUBMITTED')change(a,'UNDER_REVIEW');
        change(a,'SUPPLEMENT_REQUIRED');tell(a,'Hồ sơ cần bổ sung',a.code);
      }else if(action==='review'){
        want(['UNDER_REVIEW','RESUBMITTED'].includes(a.status));
        const applicable=JSON.parse(snap.payload).checklist;
        const checks=input.checks;
        if(!checks||typeof checks!=='object'||Array.isArray(checks)||Object.keys(checks).some(k=>!applicable.some(c=>c.code===k)||!['PASSED','FAILED','NOT_APPLICABLE'].includes(checks[k]))) fail(400,'Checklist thẩm định không hợp lệ.');
        if(applicable.some(c=>c.required&&!['PASSED','FAILED'].includes(checks[c.code])))fail(400,'Cần kiểm tra tất cả tài liệu bắt buộc.');
        if(!['ELIGIBLE','NOT_ELIGIBLE','NEED_MORE_INFORMATION'].includes(input.outcome))fail(400,'Kết quả thẩm định không hợp lệ.');
        const p=JSON.parse(precheck(snap).payload), expected={PASSED:'ELIGIBLE',FAILED:'NOT_ELIGIBLE',INCOMPLETE:'NEED_MORE_INFORMATION'}[p.outcome];
        if(input.outcome!==expected && (typeof input.overrideReason!=='string'||!input.overrideReason.trim()))fail(400,'Cần căn cứ nếu khác kết quả hệ thống.');
        if(input.outcome==='ELIGIBLE'&&applicable.some(c=>c.required&&checks[c.code]==='FAILED'))fail(400,'Không thể kết luận đạt khi giấy tờ bắt buộc không đạt.');
        const payload=json({checks,outcome:input.outcome,note:String(input.note??'').slice(0,1500),overrideReason:String(input.overrideReason??'').slice(0,1500)});
        db.prepare('INSERT INTO reviews(application_id,snapshot_id,appraiser_id,payload,at) VALUES(?,?,?,?,?) ON CONFLICT(application_id) DO UPDATE SET snapshot_id=excluded.snapshot_id,appraiser_id=excluded.appraiser_id,payload=excluded.payload,at=excluded.at').run(id,snap.id,actor,payload,now());
        for(const [key,value] of Object.entries(checks)) if(value!=='NOT_APPLICABLE') db.prepare('UPDATE documents SET status=? WHERE application_id=? AND code=? AND current=1').run(value==='PASSED'?'VALID':'INVALID',id,key);
        if(a.status==='RESUBMITTED'){
          want(!JSON.parse(s.items).some(i=>i.key.startsWith('document.')&&checks[i.key.split('.')[1]]!=='PASSED'),'Giấy tờ bổ sung chưa đạt; hãy gửi yêu cầu bổ sung mới.');
          db.prepare("UPDATE supplements SET status='ACCEPTED' WHERE id=?").run(s.id);change(a,'UNDER_REVIEW');
        }
        audit(actor,'SAVE_REVIEW',a.code);
      }else{
        if (a.status==='PENDING_REPORT'&&r?.confirmed) return {application:detail(a)};
        want(a.status==='UNDER_REVIEW'&&r&&r.snapshot_id===snap?.id&&!['OPEN','SUBMITTED'].includes(s?.status),'Cần hoàn tất checklist và xử lý mọi yêu cầu bổ sung.');
        db.prepare('UPDATE reviews SET confirmed=1 WHERE application_id=?').run(id);change(a,'PENDING_REPORT');
      }
    } else fail(404,'Không tìm thấy thao tác.');
    return {application:detail(get())};
  }));
}
