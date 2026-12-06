import {esc,seg,types,states,outcomes,label,badge,icon,arr,same,date,number,money,link,button,heading,panel,empty,table,kpis,details,timeline,formValues,input,select,textarea,listControl,newest,matches} from './ui.js';

const drafts=['DRAFT','VALIDATION_REQUIRED'];
const groups={personal:'Thông tin cá nhân',loan:'Khoản vay',finance:'Tài chính',property:'Tài sản'};
const schemas={
  personal:[['name','Họ và tên'],['dob','Ngày sinh','date'],['cccd','Số CCCD','text','inputmode="numeric" maxlength="12"'],['issued','Ngày cấp CCCD','date'],['expires','Ngày hết hạn CCCD','date'],['issuer','Nơi cấp'],['phone','Số điện thoại','tel'],['email','Email','email'],['address','Địa chỉ thường trú'],['currentAddress','Địa chỉ hiện tại'],['marital','Tình trạng hôn nhân',{SINGLE:'Độc thân',MARRIED:'Đã kết hôn'}],['job','Nghề nghiệp'],['employer','Đơn vị công tác']],
  loan:[['amount','Số tiền đề nghị vay (₫)','money'],['price','Giá mua nhà (₫)','money'],['equity','Vốn tự có (₫)','money'],['months','Thời hạn vay (tháng)','integer','min="1"'],['purpose','Mục đích vay'],['method','Phương thức trả nợ',{EMI:'Trả góp đều (EMI)'}]],
  finance:[['source','Nguồn thu nhập',{SALARY:'Lương',BUSINESS_OWNER:'Chủ doanh nghiệp',HOUSEHOLD_BUSINESS:'Hộ kinh doanh',RENTAL:'Cho thuê',MIXED:'Hỗn hợp',OTHER:'Khác'}],['income','Thu nhập chính mỗi tháng (₫)','money'],['otherIncome','Thu nhập khác mỗi tháng (₫)','money'],['expenses','Chi phí sinh hoạt mỗi tháng (₫)','money'],['balance','Dư nợ còn lại (₫)','money'],['debt','Khoản trả nợ mỗi tháng (₫)','money'],['obligations','Nghĩa vụ khác mỗi tháng (₫)','money'],['tenure','Thời gian công tác (tháng)','integer'],['equitySource','Nguồn vốn tự có']],
  property:[['kind','Loại tài sản',{LAND_HOUSE:'Nhà đất',APARTMENT:'Căn hộ',TOWNHOUSE:'Nhà phố',VILLA:'Biệt thự',OTHER:'Khác'}],['name','Tên tài sản'],['address','Địa chỉ tài sản'],['area','Diện tích (m²)','decimal'],['value','Giá trị ước tính (₫)','money'],['ownership','Tình trạng sở hữu'],['legal','Tình trạng pháp lý']],
  HOUSE_CERTIFICATE:[['certificate','Số giấy chứng nhận'],['parcel','Thông tin thửa đất'],['transferContract','Số hợp đồng chuyển nhượng']],
  HOUSE_DEVELOPER:[['project','Tên dự án'],['developer','Chủ đầu tư'],['unit','Mã căn'],['saleContract','Số hợp đồng mua bán'],['contractValue','Giá trị hợp đồng (₫)','money'],['paid','Số tiền đã thanh toán (₫)','money'],['paymentProgress','Tiến độ thanh toán']]
};
const rowsFor=(group,type)=>[...schemas[group],...(group==='property'?schemas[type]||[]:[])];
const numeric=['money','decimal','integer'];
const endpoint=id=>`/applications/${seg(id)}`;
const path=id=>`applications/${seg(id)}`;
const claimable=(app,user)=>app.status==='PENDING_REVIEW' && (app.assignedTo==null || same(app.assignedTo?.id??app.assignedTo,user.id));
const inline='<p class="form-error" role="alert" hidden></p>';
const updater= (ctx,id,action,body) => ctx.api(`${endpoint(id)}/${action}`,'POST',body);

function appRows(items,ctx) {
  const staff=ctx.user.role==='APPRAISER';
  return table(['Hồ sơ vay',...(staff?['Khách hàng']:[]),'Số tiền đề nghị','Thời hạn','Trạng thái','Cập nhật','Thao tác'],items.map(a=>[
    `<div class="table-name"><span class="tile blue">${icon('file')}</span><div><strong>${esc(a.code)}</strong><small>${esc(types[a.type]||a.type)}</small></div></div>`,...(staff?[esc(a.customerName||'—')]:[]),`<strong class="nowrap">${money(a.loanAmount)}</strong>`,number(a.months,' tháng'),badge(a.status),date(a.updatedAt||a.createdAt),staff&&claimable(a,ctx.user)?button('Tiếp nhận','secondary small',`data-claim="${esc(a.id)}"`):link(path(a.id),'Chi tiết','arrow','quiet small')]),'Không tìm thấy hồ sơ');
}
function bindClaim(ctx) {
  ctx.root.addEventListener('click',e=>{
    const b=e.target.closest('[data-claim]');
    if(b&&confirm('Tiếp nhận hồ sơ này để thẩm định?'))ctx.run(b,()=>updater(ctx,b.dataset.claim,'claim'),'Đã tiếp nhận hồ sơ.',()=>ctx.go(path(b.dataset.claim)));
  });
}
export function applicationList(items,ctx) {
  const staff=ctx.user.role==='APPRAISER', status=ctx.query.get('status');
  return {html:heading(staff?(states[status]||'Hồ sơ thẩm định'):'Hồ sơ của tôi',staff?'Theo dõi hàng đợi, hồ sơ đang xử lý và báo cáo đã phát hành.':'Tìm kiếm và theo dõi tiến độ hồ sơ vay mua nhà.',staff?'':link('new','Tạo hồ sơ vay','plus','primary'))+
    panel('Danh sách hồ sơ',`<form data-filter class="filters">${input('q','Tìm kiếm','type="search" placeholder="Mã hồ sơ, tên khách hàng…"')}${select('status','Trạng thái',states,status,'Tất cả trạng thái')}${select('type','Loại nhà',types,'','Tất cả loại nhà')}${input('from','Cập nhật từ ngày','type="date"')}${select('sort','Sắp xếp',{new:'Mới nhất',old:'Cũ nhất'},'new','')}</form><div data-list></div><div class="pager" data-pager></div>`),bind(){
      listControl(ctx.root,items,(list,f)=>newest(list.filter(a=>matches(f.q,a.code,a.customerName)&&(!f.status||a.status===f.status)&&(!f.type||a.type===f.type)&&(!f.from||(a.updatedAt||a.createdAt||'').slice(0,10)>=f.from)),'updatedAt',f.sort==='old'),list=>appRows(list,ctx));
      if(staff)bindClaim(ctx);
    }};
}
export function loanDashboard(items,ctx) {
  const staff=ctx.user.role==='APPRAISER', count=(...s)=>items.filter(a=>s.includes(a.status)).length;
  const cards=staff?[['Chờ tiếp nhận',count('PENDING_REVIEW'),'clock','blue','applications?status=PENDING_REVIEW'],['Đang xử lý',count('UNDER_REVIEW','RESUBMITTED'),'file','indigo','applications?status=UNDER_REVIEW'],['Chờ bổ sung',count('SUPPLEMENT_REQUIRED'),'plus','amber','applications?status=SUPPLEMENT_REQUIRED'],['Chờ phát hành',count('PENDING_REPORT'),'download','blue','applications?status=PENDING_REPORT'],['Hoàn tất',count('COMPLETED'),'check','green','applications?status=COMPLETED']]:[['Tổng hồ sơ',items.length,'file','blue','applications'],['Bản nháp',count(...drafts),'clock','indigo','applications?status=DRAFT'],['Cần bổ sung',count('SUPPLEMENT_REQUIRED'),'plus','amber','applications?status=SUPPLEMENT_REQUIRED'],['Hoàn tất',count('COMPLETED'),'check','green','applications?status=COMPLETED']];
  const summary=Object.keys(states).map(s=>[s,count(s)]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
  return {html:heading('Tổng quan',staff?'Không gian tiếp nhận và thẩm định hồ sơ vay mua nhà.':'Quản lý hồ sơ vay mua nhà và theo dõi những việc cần làm.',`<span class="date-chip">${icon('clock')}${date(Date.now())}</span>`)+
    `<section class="hero"><div class="hero-copy"><div class="overline"><i></i> ${staff?'TRUNG TÂM THẨM ĐỊNH':'HÀNH TRÌNH VỀ NHÀ MỚI'}</div><h2>Xin chào, ${esc(ctx.user.name||ctx.user.username)}</h2><p>${staff?'Tiếp nhận hồ sơ đã đạt sơ bộ, đối chiếu tài liệu và ghi nhận kết quả tiền thẩm định.':'Bắt đầu từ một hồ sơ, theo dõi từng bước và nắm rõ kết quả tiền thẩm định của bạn.'}</p>${staff?link('applications?status=PENDING_REVIEW','Mở hàng đợi','arrow','hero-btn'):link('new','Tạo hồ sơ vay','plus','hero-btn')}</div><img src="/blueprint.svg" alt=""></section>`+
    kpis(cards)+panel(staff?'Hồ sơ gần đây':'Hồ sơ của bạn',appRows(newest(items,'updatedAt').slice(0,5),ctx),link('applications','Xem tất cả','arrow','quiet'),'Các hồ sơ có cập nhật mới nhất.')+
    panel('Phân bố trạng thái',summary.length?`<div class="bars">${summary.map(([s,n])=>`<div><a href="#/applications?status=${s}">${esc(states[s])}</a><meter min="0" max="${items.length}" value="${n}" aria-label="${esc(states[s])}"></meter><strong>${number(n)}</strong></div>`).join('')}</div>`:empty('Chưa có hồ sơ để thống kê')),bind(){if(staff)bindClaim(ctx);}};
}
export function newApplication(ctx) {
  return {html:heading('Tạo hồ sơ vay','Bắt đầu bằng cách chọn loại nhà bạn dự định mua.',link('applications','Về danh sách','back'),'BƯỚC 1 / 6')+panel('Chọn loại hồ sơ',`<form id="new-loan" class="stack padded">${inline}<div class="type-grid">${Object.entries(types).map(([key,title],i)=>`<label class="type-card"><input type="radio" name="type" value="${key}" required><span class="tile blue">${icon(i?'file':'house')}</span><strong>${title}</strong><small>${i?'Dành cho giao dịch trực tiếp theo hợp đồng mua bán với chủ đầu tư.':'Dành cho nhà đất hoặc căn hộ đã được cấp giấy chứng nhận.'}</small></label>`).join('')}</div><div class="actions">${button('Tạo bản nháp','primary','type="submit"','arrow')}</div></form>`),bind(){
    ctx.root.querySelector('form').onsubmit=e=>{e.preventDefault();const data=formValues(e.currentTarget);ctx.run(e.submitter,()=>ctx.api('/applications','POST',data),'Đã tạo hồ sơ nháp.',result=>{const id=result.application?.id??result.id;return ctx.go(id!=null?`${path(id)}/personal`:'applications');});};
  }};
}
function field(name,title,kind,extra,value,disabled) {
  const attrs=`${disabled?'disabled':''} ${extra||''}`;
  if(typeof kind==='object')return select(name,title,kind,value,'Chọn một mục',attrs);
  if(numeric.includes(kind))return input(name,title,`type="number" min="0" step="${kind==='integer'?'1':'0.01'}" ${attrs.replace(/min="1"/,'').trim()}`.replace('min="0"',extra?.includes('min="1"')?'min="1"':'min="0"'),value);
  return input(name,title,`type="${kind||'text'}" ${attrs}`,kind==='date'?String(value??'').slice(0,10):value);
}
function displayValue(value,kind) {
  if(typeof kind==='object')return Object.hasOwn(kind,value)?kind[value]:value;
  if(kind==='money')return money(value);
  if(kind==='date')return date(value);
  if(kind==='decimal'||kind==='integer')return number(value);
  return value;
}
function validationView(result,names) {
  const v=result.validation??result;
  const problems=[...arr(v.missingFields??v.missing_fields),...arr(v.missingDocuments??v.missing_documents).map(x=>typeof x==='string'?`document.${x}`:x),...arr(v.validationErrors??v.validation_errors??v.errors??v.issues)];
  const warnings=arr(v.warnings);
  const valid=v.valid??v.isValid??v.is_valid??v.ok;
  const text=(item)=>typeof item==='object'&&item?`${names[item.key||item.field]||item.key||item.field||''} ${item.message||item.reason||item.error||item.code||''}`.trim():names[item]||item;
  return `<div class="callout ${valid===false||problems.length?'warning':''}"><strong>${valid===false||problems.length?'Hồ sơ cần hoàn thiện':valid===true?'Hồ sơ đã qua kiểm tra':'Đã thực hiện kiểm tra. Xem trạng thái hồ sơ và danh mục giấy tờ.'}</strong>${problems.length||warnings.length?`<ul>${[...problems,...warnings].map(p=>`<li>${esc(text(p))}</li>`).join('')}</ul>`:''}</div>`;
}
function precheckView(p) {
  if(!p)return empty('Chưa có kết quả sơ bộ','Kết quả sẽ hiển thị sau khi hệ thống đánh giá hồ sơ đã nộp.');
  const metrics={income:'Tổng thu nhập / tháng',available:'Thu nhập khả dụng / tháng',emi:'Trả góp dự kiến (EMI) / tháng',dti:'Tỷ lệ nợ / thu nhập (DTI)',ltv:'Tỷ lệ vay / tài sản (LTV)',equity:'Tỷ lệ vốn tự có',cashflow:'Dòng tiền còn lại / tháng'};
  const criteria={DTI_MAX:['DTI tối đa','%'],LTV_MAX:['LTV tối đa','%'],EQUITY_MIN:['Vốn tự có tối thiểu','%'],TERM_MAX:['Thời hạn tối đa',' tháng'],CASHFLOW_MIN:['Dòng tiền tối thiểu',' ₫']};
  const ops={LTE:'≤',GTE:'≥',LT:'<',GT:'>',EQ:'=',NEQ:'≠'};
  return `<div class="padded stack"><div class="actions"><strong>Kết quả hệ thống</strong>${badge(p.outcome)}</div>${details(Object.entries(metrics).map(([k,title])=>[title,['dti','ltv','equity'].includes(k)?number(p.metrics?.[k],'%'):money(p.metrics?.[k])]))}</div>`+table(['Tiêu chí','Giá trị ghi nhận','Ngưỡng','Kết quả'],arr(p.criteria).map(c=>{const [title,unit]=criteria[c.code]||[c.code,''];return [esc(title),number(c.value,unit),`${esc(ops[c.operator]||c.operator)} ${number(c.threshold,unit)}`,badge(c.outcome)];}),'Chưa có đối chiếu tiêu chí');
}
export function applicationDetail(a,ctx) {
  if(!a)return {html:heading('Không tìm thấy hồ sơ')};
  const staff=ctx.user.role==='APPRAISER', own=!staff, base=path(a.id), apiBase=endpoint(a.id);
  const draft=own&&drafts.includes(a.status), adding=own&&a.status==='SUPPLEMENT_REQUIRED';
  const assigned=same(a.assignedTo?.id??a.assignedTo,ctx.user.id);
  const queued=staff&&a.status==='PENDING_REVIEW'&&!assigned;
  const reviewing=staff&&assigned&&['UNDER_REVIEW','RESUBMITTED'].includes(a.status);
  const checklist=arr(a.checklist), docs=arr(a.documents), requests=arr(a.supplement?.items);
  const requiredKeys=new Set(requests.map(i=>i.key));
  const allowed=key=>draft||(adding&&requiredKeys.has(key));
  const editable=draft||adding;
  const uploadItems=[...checklist,...requests.filter(r=>r.key?.startsWith('document.')&&!checklist.some(c=>`document.${c.code}`===r.key)).map(r=>({code:r.key.slice(9),label:r.key.slice(9),required:true}))];
  const names=Object.fromEntries([...Object.keys(groups).flatMap(g=>rowsFor(g,a.type).map(([key,title])=>[`${g}.${key}`,`${groups[g]} · ${title}`])),...uploadItems.map(c=>[`document.${c.code}`,`Giấy tờ · ${c.label||c.code}`])]);
  const tabs=queued?{overview:'Tổng quan'}:{overview:editable?'Kiểm tra và nộp':'Tổng quan',...groups,documents:'Giấy tờ',precheck:'Kết quả sơ bộ',history:'Lịch sử',...(staff&&assigned?{review:'Thẩm định'}:{}),...(a.status==='COMPLETED'?{report:'Báo cáo'}:{})};
  const steps=['personal','loan','finance','property','documents','overview'];
  const stepNumber={personal:2,loan:2,finance:3,property:4,documents:5,overview:6};
  const current=Object.hasOwn(tabs,ctx.tab)?ctx.tab:draft?'personal':'overview';
  const act=(action,text,kind='primary',msg='')=>button(text,kind,`type="button" data-action="${action}" data-confirm="${esc(msg)}"`);
  let body='';
  if(Object.hasOwn(groups,current)) {
    const rows=rowsFor(current,a.type);
    const values=a[current]||{};
    const canEdit=rows.some(([k])=>allowed(`${current}.${k}`));
    const next=steps[steps.indexOf(current)+1];
    body=panel(groups[current],canEdit?`<form id="loan-fields" class="padded stack">${inline}<div class="form-grid">${rows.map(([k,title,kind,extra])=>field(k,title,kind,extra,values[k]??(k==='method'&&draft?'EMI':''),!allowed(`${current}.${k}`))).join('')}</div><div class="actions">${button('Lưu thay đổi','secondary','type="submit" value="save"')}${draft?button('Lưu và tiếp tục','primary','type="submit" value="next"','arrow'):''}</div></form>`:details(rows.map(([k,title,kind])=>[title,displayValue(values[k],kind)])));
    if(next&&draft)body+=`<p class="muted">Hãy lưu thay đổi trước khi chuyển sang bước khác.</p>`;
  } else if(current==='documents') {
    const docFor=c=>docs.find(d=>same(d.id,c.documentId))||docs.find(d=>d.code===c.code&&d.status!=='SUPERSEDED');
    const download=d=>button('Tải xuống','quiet small',`type="button" data-document="${esc(d.id)}" data-name="${esc(d.name||d.code)}"`,'download');
    body=panel('Danh mục giấy tờ',uploadItems.length?`<div class="doc-list">${uploadItems.map(c=>{const d=docFor(c);return `<article class="doc"><span class="tile blue">${icon('file')}</span><div><strong>${esc(c.label||c.code)}</strong><small>${c.required?'Bắt buộc':'Tùy chọn'}${d?` · ${esc(d.name)}`:''}</small></div><div>${d?badge(d.status):'<span class="badge gray">Chưa tải lên</span>'}</div><div class="actions">${d?download(d):''}${allowed(`document.${c.code}`)?`<form data-upload="${esc(c.code)}" class="upload">${input('file','Chọn tệp',`required type="file" accept=".pdf,.jpg,.jpeg,.png"`)}${button(d?'Thay thế':'Tải lên','secondary small','type="submit"')}</form>`:''}</div></article>`;}).join('')}</div>`:empty('Chưa có giấy tờ áp dụng'),draft?link(`${base}/overview`,'Kiểm tra và nộp','arrow','quiet'):'','PDF, JPG, JPEG hoặc PNG, tối đa 10 MB mỗi tệp.');
    const other=docs.filter(d=>!uploadItems.some(c=>same(docFor(c)?.id,d.id)));
    if(other.length)body+=panel('Tệp khác và phiên bản trước',table(['Tên tệp','Mã','Trạng thái','Tải xuống'],other.map(d=>[esc(d.name),esc(d.code),badge(d.status),download(d)])));
  } else if(current==='precheck')body=panel('Đánh giá tài chính sơ bộ',precheckView(a.precheck));
  else if(current==='history')body=panel('Lịch sử trạng thái',timeline(arr(a.history)));
  else if(current==='report')body=panel('Báo cáo tiền thẩm định',`<div class="padded stack">${details([['Mã báo cáo',a.report?.code||a.report?.number],['Kết quả',label(a.report?.outcome||a.review?.outcome)],['Phát hành',date(a.report?.publishedAt??a.report?.issuedAt??a.report?.at,true)],['Nhận xét',a.report?.note||a.review?.note]])}<p class="callout">Báo cáo không phải là quyết định cấp tín dụng hoặc giải ngân.</p><div class="actions">${button('Tải báo cáo PDF','primary','type="button" id="report-download"','download')}</div></div>`);
  else if(current==='review') {
    const review=a.review||{};
    const checkOptions={PASSED:outcomes.PASSED,FAILED:outcomes.FAILED,NOT_APPLICABLE:outcomes.NOT_APPLICABLE};
    const finalOptions={ELIGIBLE:outcomes.ELIGIBLE,NOT_ELIGIBLE:outcomes.NOT_ELIGIBLE,NEED_MORE_INFORMATION:outcomes.NEED_MORE_INFORMATION};
    const summary=details([['Kết quả',label(review.outcome)],['Nhận xét',review.note],['Căn cứ khác biệt',review.overrideReason]]);
    body=panel('Đánh giá của thẩm định viên',reviewing?`<form id="review-form" class="padded stack">${inline}<div class="form-grid">${checklist.map(c=>select(`check.${c.code}`,`${c.label||c.code}${c.required?' *':''}`,checkOptions,review.checks?.[c.code],'Chưa kiểm tra',c.required?'required':'')).join('')}</div>${select('outcome','Kết luận tiền thẩm định',finalOptions,review.outcome,'Chọn kết luận','required')}${textarea('note','Nhận xét','required',review.note)}${textarea('overrideReason','Căn cứ nếu kết luận khác kết quả sơ bộ','',review.overrideReason)}<div class="actions">${button('Lưu đánh giá','primary','type="submit"')}</div></form>`:summary,
      reviewing&&review.outcome?act('finalize','Xác nhận kết quả','secondary','Xác nhận kết quả đã lưu và khóa đánh giá?'):staff&&assigned&&a.status==='PENDING_REPORT'?act('publish','Phát hành báo cáo','primary','Phát hành báo cáo tiền thẩm định cho khách hàng?'):'');
    if(reviewing)body+=panel('Yêu cầu khách hàng bổ sung',`<form id="supplement-form" class="padded stack">${inline}<div id="supplement-items" class="stack"></div>${textarea('note','Hướng dẫn chung')}<div class="actions">${button('Thêm mục','secondary','type="button" id="add-item"','plus')}${button('Gửi yêu cầu bổ sung','primary','type="submit"')}</div></form>`,'','Chỉ chọn những trường hoặc giấy tờ cần sửa; ghi rõ lý do cho từng mục.');
  } else {
    const stepsSummary=queued?[]:[['personal','Khách hàng',a.personal?.name],['loan','Số tiền vay',money(a.loan?.amount)],['finance','Nguồn thu nhập',displayValue(a.finance?.source,schemas.finance[0][2])],['property','Tài sản',a.property?.name],['documents','Giấy tờ bắt buộc',`${checklist.filter(c=>c.required&&(c.documentId!=null||docs.some(d=>d.code===c.code&&d.status!=='SUPERSEDED'))).length} / ${checklist.filter(c=>c.required).length}`]];
    let actions='';
    if(draft)actions=act('validate','Kiểm tra hồ sơ','secondary')+act('submit','Nộp hồ sơ','primary','Nộp hồ sơ để hệ thống đánh giá sơ bộ?');
    if(adding)actions=act('resubmit','Nộp bổ sung','primary','Nộp các thông tin và giấy tờ đã lưu để thẩm định viên kiểm tra lại?');
    if(own&&a.status==='PRECHECK_PASSED')actions=act('continue','Xác nhận tiếp tục','primary','Chuyển hồ sơ sang hàng đợi thẩm định?');
    if(own&&['PRECHECK_FAILED','PRECHECK_INCOMPLETE'].includes(a.status))actions=act('revise','Điều chỉnh hồ sơ');
    if(staff&&claimable(a,ctx.user))actions=act('claim','Tiếp nhận hồ sơ','primary','Tiếp nhận hồ sơ này để thẩm định?');
    if(reviewing)actions=link(`${base}/review`,'Mở phiếu đánh giá','arrow','primary');
    if(staff&&assigned&&a.status==='PENDING_REPORT')actions=act('publish','Phát hành báo cáo','primary','Phát hành báo cáo tiền thẩm định cho khách hàng?');
    if(a.status==='COMPLETED')actions=link(`${base}/report`,'Xem báo cáo','download','primary');
    body=panel('Tóm tắt hồ sơ',`<div class="padded stack">${details([['Loại hồ sơ',types[a.type]||a.type],['Mã hồ sơ',a.code],['Phiên bản',a.version]])}${stepsSummary.length?`<div class="summary-list">${stepsSummary.map(([s,k,v])=>`<div><span>${esc(k)}</span><strong>${esc(v||'—')}</strong>${link(`${base}/${s}`,'Xem','arrow','quiet small')}</div>`).join('')}</div>`:''}<div id="validation-result" role="status"></div>${actions?`<div class="actions">${actions}</div>`:''}</div>`);
    if(a.precheck&&!queued)body+=panel('Kết quả tiền thẩm định sơ bộ',precheckView(a.precheck));
  }
  if(requests.length&&!queued)body=`<section class="callout warning stack"><strong>${adding?'Nội dung cần bổ sung':'Yêu cầu bổ sung'}</strong>${a.supplement.note?`<p class="preline">${esc(a.supplement.note)}</p>`:''}<ul>${requests.map(i=>{const target=i.key?.startsWith('document.')?'documents':i.key?.split('.')[0];return `<li>${esc(names[i.key]||i.key)}: ${esc(i.reason)} ${adding&&(target==='documents'||Object.hasOwn(groups,target))?link(`${base}/${target}`,'Bổ sung','arrow','quiet small'):''}</li>`;}).join('')}</ul></section>`+body;
  return {html:link('applications','Danh sách hồ sơ','back','quiet')+heading(a.code||'Chi tiết hồ sơ',types[a.type]||a.type,`<span id="loan-status">${badge(a.status)}</span>`,draft&&stepNumber[current]?`BƯỚC ${stepNumber[current]} / 6`:'CHI TIẾT HỒ SƠ')+
    `<nav class="tabs" aria-label="Các mục hồ sơ">${Object.entries(draft?Object.fromEntries([...steps,...Object.keys(tabs).filter(k=>!steps.includes(k))].map(k=>[k,tabs[k]])):tabs).map(([key,text])=>`<a href="#/${base}/${key}" ${key===current?'aria-current="page"':''}>${draft&&stepNumber[key]?`<span class="step">${stepNumber[key]}</span>`:''}${esc(text)}</a>`).join('')}</nav>${body}`,bind(){
      const root=ctx.root;
      const form=root.querySelector('#loan-fields');
      if(form) {
        let dirty=false;
        form.addEventListener('input',()=>{dirty=true;});
        root.querySelector('.tabs').addEventListener('click',e=>{const target=e.target.closest('a');if(dirty&&target&&target.getAttribute('aria-current')!=='page'&&!confirm('Rời bước này mà chưa lưu thay đổi?'))e.preventDefault();});
        form.onsubmit=e=>{
          e.preventDefault();const values=formValues(form), patch={};
          for(const [k,,kind] of rowsFor(current,a.type))if(Object.hasOwn(values,k)) {
            const previous=a[current]?.[k]; const raw=values[k];
            if(raw===String(previous??''))continue;
            patch[k]=raw===''?null:numeric.includes(kind)?Number(raw):raw;
          }
          ctx.run(e.submitter,()=>Object.keys(patch).length?ctx.api(apiBase,'PATCH',{version:a.version,[current]:patch}):Promise.resolve(),'Đã lưu thay đổi.',()=>{dirty=false;return e.submitter?.value==='next'?ctx.go(`${base}/${steps[steps.indexOf(current)+1]}`):ctx.refresh();});
        };
      }
      root.querySelectorAll('[data-upload]').forEach(form=>form.onsubmit=e=>{e.preventDefault();const f=new FormData(form), file=f.get('file');if(!file?.size||file.size>10*1024*1024||!/\.(pdf|jpe?g|png)$/i.test(file.name)){ctx.announce('Chọn tệp PDF, JPG hoặc PNG từ 1 byte đến 10 MB.',true);return;}f.append('code',form.dataset.upload);ctx.run(e.submitter,()=>ctx.api(`${apiBase}/documents`,'POST',f),'Đã tải giấy tờ lên.');});
      root.querySelectorAll('[data-document]').forEach(b=>b.onclick=()=>ctx.run(b,()=>ctx.download(`${apiBase}/documents/${seg(b.dataset.document)}`,b.dataset.name),'',()=>{}));
      const download=root.querySelector('#report-download');if(download)download.onclick=()=>ctx.run(download,()=>ctx.download(`${apiBase}/report`,`${a.code||'bao-cao'}.pdf`),'',()=>{});
      let activeVersion=a.version;
      root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
        const {action,confirm:prompt}=b.dataset;if(prompt&&!confirm(prompt))return;
        const validation=root.querySelector('#validation-result');
        const work=()=>updater(ctx,a.id,action,['validate','submit'].includes(action)?{version:activeVersion}:undefined);
        if(['validate','submit','resubmit'].includes(action))ctx.run(b,async()=>{
          try{return await work();}catch(err){if(err.data&&[400,422].includes(err.status))validation.innerHTML=validationView({...err.data,valid:false,issues:err.data.issues??[err.message]},names);throw err;}
        },'',result=>{
          const v=result.validation??result;
          if(result.application?.status)root.querySelector('#loan-status').innerHTML=badge(result.application.status);
          activeVersion=result.application?.version??activeVersion;
          if(action==='validate'||(v.valid??v.isValid??v.is_valid)===false){validation.innerHTML=validationView(result,names);return;}
          ctx.announce(action==='resubmit'?'Đã nộp bổ sung.':'Đã nộp hồ sơ.');
          return ctx.go(`${base}/overview`);
        });
        else ctx.run(b,work,'Đã cập nhật hồ sơ.',()=>ctx.go(`${base}/${action==='revise'?'personal':action==='publish'?'report':'overview'}`));
      });
      const reviewForm=root.querySelector('#review-form');
      if(reviewForm){
        reviewForm.querySelector('[name="outcome"]').onchange=()=>{const suggested={PASSED:'ELIGIBLE',FAILED:'NOT_ELIGIBLE',INCOMPLETE:'NEED_MORE_INFORMATION'}[a.precheck?.outcome];reviewForm.elements.overrideReason.required=Boolean(suggested&&reviewForm.elements.outcome.value&&reviewForm.elements.outcome.value!==suggested);};
        reviewForm.querySelector('[name="outcome"]').onchange();
        reviewForm.onsubmit=e=>{e.preventDefault();const f=formValues(reviewForm), checks=Object.fromEntries(Object.entries(f).filter(([k,v])=>k.startsWith('check.')&&v).map(([k,v])=>[k.slice(6),v]));ctx.run(e.submitter,()=>updater(ctx,a.id,'review',{checks,outcome:f.outcome,note:f.note,overrideReason:f.overrideReason}),'Đã lưu đánh giá.');};
      }
      const supplement=root.querySelector('#supplement-form');
      if(supplement) {
        const list=supplement.querySelector('#supplement-items');
        function add() { const row=document.createElement('div');row.className='supp-row';row.innerHTML=select('key','Mục cần bổ sung',names,'','Chọn trường hoặc giấy tờ','required')+input('reason','Lý do','required maxlength="500"')+button('Bỏ mục','quiet small','type="button"');row.querySelector('button').onclick=()=>{if(list.children.length>1)row.remove();else row.querySelector('select').focus();};list.append(row);return row; }
        add();supplement.querySelector('#add-item').onclick=()=>add().querySelector('select').focus();
        supplement.onsubmit=e=>{e.preventDefault();const items=[...list.children].map(r=>({key:r.querySelector('select').value,reason:r.querySelector('input').value.trim()}));if(items.some(i=>!i.reason)||new Set(items.map(i=>i.key)).size!==items.length){ctx.announce('Mỗi mục phải khác nhau và có lý do bổ sung.',true);return;}if(confirm('Gửi các mục bổ sung này cho khách hàng?'))ctx.run(e.submitter,()=>updater(ctx,a.id,'supplement',{items,note:supplement.elements.note.value.trim()}),'Đã gửi yêu cầu bổ sung.',()=>ctx.go(`${base}/overview`));};
      }
    }};
}
