import {esc,seg,icon,arr,same,date,number,link,button,heading,panel,empty,table,kpis,details,timeline,formValues,input,select,textarea,listControl,newest,matches,categories,supportStates,label,badge} from './ui.js';

const path=id=>`support/${seg(id)}`;
const apiPath=id=>`/${path(id)}`;
const forwardPath=id=>`/support/forwarded/${seg(id)}`;
const inline='<p class="form-error" role="alert" hidden></p>';
const warning='Không gửi số CCCD, mật khẩu, OTP hay tài liệu cá nhân qua tin nhắn.';
const group=k=>categories[k]||label(k);
const idValue=v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&String(Number(v))===v?Number(v):v;
const requestKey=()=>{
  let previous,id;
  return data=>{const key=JSON.stringify(data);if(key!==previous){previous=key;id=crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),(x,i)=>`${[4,6,8,10].includes(i)?'-':''}${(i===6?(x&15)|64:i===8?(x&63)|128:x).toString(16).padStart(2,'0')}`).join('');}return id;};
};

function bindClaims(ctx) {
  ctx.root.addEventListener('click',e=>{
    const b=e.target.closest('[data-support-claim]');
    if(b&&confirm('Nhận xử lý yêu cầu hỗ trợ này?'))ctx.run(b,()=>ctx.api(`${apiPath(b.dataset.supportClaim)}/claim`,'POST'),'Đã tiếp nhận yêu cầu.',()=>ctx.go(path(b.dataset.supportClaim)));
  });
}
function ticketRows(items,ctx) {
  const staff=ctx.user.role==='RELATIONSHIP_OFFICER';
  return table(['Yêu cầu',...(staff?['Khách hàng']:[]),'Hồ sơ liên quan','Ưu tiên','Trạng thái','Ngày tạo','Thao tác'],items.map(t=>[
    `<div class="table-name"><span class="tile blue">${icon('chat')}</span><div><strong>${esc(t.subject)}</strong><small>${esc(t.code)} · ${esc(group(t.category)||'—')}</small></div></div>`,...(staff?[esc(t.customerName||'—')]:[]),esc(t.applicationCode||'—'),badge(t.priority),badge(t.status),date(t.createdAt),staff&&t.status==='NEW'&&!t.assigneeId?button('Tiếp nhận','secondary small',`data-support-claim="${esc(t.id)}"`):link(path(t.id),'Chi tiết','arrow','quiet small')]),'Không tìm thấy yêu cầu hỗ trợ');
}
export function supportDashboard(items,ctx) {
  const count=s=>items.filter(t=>t.status===s).length;
  const waiting=items.filter(t=>!t.firstReplyAt&&t.status!=='RESOLVED').length;
  const elapsed=items.filter(t=>t.firstReplyAt&&t.createdAt).map(t=>(Date.parse(t.firstReplyAt)-Date.parse(t.createdAt))/60000).filter(v=>Number.isFinite(v)&&v>=0);
  return {html:heading('Tổng quan QHKH','Tiếp nhận yêu cầu, tư vấn và theo dõi tiến độ hỗ trợ khách hàng.',`<span class="date-chip">${icon('clock')}${date(Date.now())}</span>`)+
    `<section class="hero officer"><div class="hero-copy"><div class="overline"><i></i> TRUNG TÂM QUAN HỆ KHÁCH HÀNG</div><h2>Giải đáp đúng lúc</h2><p>Theo dõi các câu hỏi mới, phối hợp với đồng nghiệp và phản hồi khách hàng trong một luồng trao đổi.</p>${link('support?status=NEW','Mở hàng đợi hỗ trợ','arrow','hero-btn')}</div><span class="hero-symbol">${icon('chat')}</span></section>`+
    kpis([['Yêu cầu mới',count('NEW'),'chat','blue','support?status=NEW'],['Chờ khách hàng',count('WAITING_CUSTOMER'),'clock','amber','support?status=WAITING_CUSTOMER'],['Đã chuyển tiếp',count('FORWARDED'),'arrow','indigo','support?status=FORWARDED'],['Đã giải quyết',count('RESOLVED'),'check','green','support?status=RESOLVED']])+
    panel('Yêu cầu gần đây',ticketRows(newest(items).slice(0,5),ctx),link('support','Xem tất cả','arrow','quiet'))+
    panel('Phản hồi đầu tiên',details([['Yêu cầu mở chưa có phản hồi',waiting],['Thời gian phản hồi đầu tiên trung bình',elapsed.length?number(elapsed.reduce((a,b)=>a+b,0)/elapsed.length,' phút'):'—']])),bind(){bindClaims(ctx);}};
}
export function supportList(items,ctx,create=false) {
  const customer=ctx.user.role==='CUSTOMER';
  if(create) {
    const applications=Object.fromEntries(items.map(a=>[a.id,a.code]));
    return {html:heading('Gửi yêu cầu hỗ trợ','Mô tả điều bạn cần giải đáp để nhân viên có thể hỗ trợ.',link('support','Về danh sách','back'))+panel('Nội dung yêu cầu',`<form id="new-ticket" class="padded stack">${inline}${input('subject','Chủ đề','required maxlength="255"')}${select('category','Nhóm câu hỏi',categories,'','Chọn nhóm câu hỏi','required')}${select('applicationId','Hồ sơ liên quan (không bắt buộc)',applications,'','Không liên kết hồ sơ')}${textarea('body','Nội dung','required maxlength="4000"')}<p class="callout">${warning}</p><div class="actions">${button('Gửi yêu cầu','primary','type="submit"','arrow')}</div></form>`),bind(){
      const form=ctx.root.querySelector('form'), key=requestKey();
      form.onsubmit=e=>{e.preventDefault();const {subject,category,body,applicationId}=formValues(form);if(!subject||!body){ctx.announce('Vui lòng nhập chủ đề và nội dung.',true);return;}const payload={subject,category,body,...(applicationId?{applicationId:idValue(applicationId)}:{})};ctx.run(e.submitter,()=>ctx.api('/support','POST',{...payload,requestId:key(payload)}),'Đã gửi yêu cầu hỗ trợ.',res=>{const id=res.ticket?.id??res.id;return ctx.go(id==null?'support':path(id));});};
    }};
  }
  const status=ctx.query.get('status');
  return {html:heading(customer?'Hỗ trợ khách hàng':status==='mine'?'Yêu cầu của tôi':supportStates[status]||'Yêu cầu hỗ trợ',customer?'Gửi câu hỏi và xem lại các trao đổi với nhân viên quan hệ khách hàng.':'Quản lý yêu cầu mới và các cuộc trao đổi thuộc phạm vi xử lý.',customer?link('support/new','Gửi yêu cầu','plus','primary'):'')+
      panel('Danh sách yêu cầu',`<form data-filter class="filters">${input('q','Tìm kiếm','type="search" placeholder="Mã, chủ đề, khách hàng…"')}${select('status','Trạng thái',{...supportStates,...(customer?{}:{mine:'Của tôi'})},status,'Tất cả trạng thái')}${select('category','Nhóm câu hỏi',categories,'','Tất cả nhóm')}${select('priority','Ưu tiên',{NORMAL:'Thông thường',HIGH:'Cao'},'','Tất cả mức')}</form><div data-list></div><div class="pager" data-pager></div>`),bind(){
        listControl(ctx.root,items,(list,f)=>newest(list.filter(t=>matches(f.q,t.code,t.subject,t.applicationCode,t.customerName)&&(!f.status||(f.status==='mine'?same(t.assigneeId,ctx.user.id):t.status===f.status))&&(!f.category||t.category===f.category)&&(!f.priority||t.priority===f.priority))),list=>ticketRows(list,ctx));
        if(!customer)bindClaims(ctx);
      }};
}
function forwardedCards(items,mode) {
  if(!items.length)return empty('Chưa có yêu cầu chuyển tiếp','Các yêu cầu phù hợp sẽ xuất hiện tại đây.','chat');
  return `<div class="forward-list">${items.map(f=>`<article class="forward-card stack"><div class="split"><div><strong>${esc(group(f.category)||'Yêu cầu chuyển tiếp')}</strong><small>${date(f.at,true)}</small></div>${badge(f.status)}</div><div><span class="muted">Lý do chuyển</span><p class="preline">${esc(f.reason)}</p></div><div><span class="muted">Nội dung chia sẻ nội bộ</span><p class="preline">${esc(f.body)}</p></div>${f.response?`<div class="callout"><strong>Phản hồi nội bộ</strong><p class="preline">${esc(f.response)}</p></div>`:''}${f.status==='PENDING'&&mode?`<form data-forward-action="${mode}" data-forward-id="${esc(f.id)}" class="stack">${inline}${textarea(mode==='respond'?'body':'reason',mode==='respond'?'Phản hồi dành cho QHKH':'Lý do hủy','required maxlength="4000"')}<div class="actions">${button(mode==='respond'?'Gửi phản hồi nội bộ':'Hủy chuyển tiếp',mode==='respond'?'primary':'secondary','type="submit"')}</div></form>`:''}</article>`).join('')}</div>`;
}
function bindForwards(ctx) {
  ctx.root.querySelectorAll('[data-forward-action]').forEach(form=>form.onsubmit=e=>{
    e.preventDefault();const {forwardAction:action,forwardId:id}=form.dataset, values=formValues(form);
    if(!values.body&&!values.reason){ctx.announce('Vui lòng nhập nội dung.',true);return;}
    if(action==='cancel'&&!confirm('Hủy lượt chuyển tiếp này?'))return;
    ctx.run(e.submitter,()=>ctx.api(`${forwardPath(id)}/${action}`,'POST',values),action==='respond'?'Đã gửi phản hồi nội bộ.':'Đã hủy chuyển tiếp.');
  });
}
export function forwardedPage(items,ctx,id,byTicket=false) {
  const list=id?items.filter(f=>same(byTicket?f.ticketId:f.id,id)):items;
  return {html:heading('Yêu cầu chuyển tiếp đến tôi','Chỉ hiển thị nội dung được chia sẻ với bạn. Phản hồi gửi nội bộ cho nhân viên QHKH.',id?link('forwarded','Tất cả yêu cầu chuyển tiếp','back'):'')+panel('Trao đổi nội bộ',forwardedCards(newest(list,'at'),'respond')),bind(){bindForwards(ctx);}};
}
export function supportDetail(data,ctx) {
  const {ticket:t}=data;
  if(!t)return {html:heading('Không tìm thấy yêu cầu')};
  const customer=ctx.user.role==='CUSTOMER', owns=!customer&&same(t.assigneeId,ctx.user.id), queued=!customer&&t.status==='NEW'&&!t.assigneeId;
  const messages=arr(data.messages).filter(m=>customer?m.visibility==='PUBLIC':owns);
  const history=arr(data.history).filter(h=>customer?h.visibility!=='INTERNAL':owns);
  const forwarded=owns?arr(data.forwarded):[], receivers=arr(data.receivers);
  const canReply=(customer||owns)&&t.status!=='RESOLVED';
  const openForward=forwarded.some(f=>f.status==='PENDING');
  const controls=queued?button('Tiếp nhận yêu cầu','primary',`data-support-claim="${esc(t.id)}"`):owns&&t.status==='IN_PROGRESS'&&t.firstReplyAt?button('Chờ khách phản hồi','secondary','id="wait-ticket"'):'';
  const reason=owns&&!openForward&&['IN_PROGRESS','WAITING_CUSTOMER'].includes(t.status)?'resolve':customer&&t.status==='RESOLVED'?'reopen':'';
  const linked=t.applicationCode&&customer&&t.applicationId!=null?link(`applications/${seg(t.applicationId)}`,t.applicationCode,'file','quiet small'):'';
  return {html:link('support','Danh sách yêu cầu','back','quiet')+heading(t.subject||'Chi tiết yêu cầu',t.code,badge(t.status),'TRUNG TÂM HỖ TRỢ')+panel('Thông tin yêu cầu',details([['Nhóm câu hỏi',group(t.category)],['Mức ưu tiên',label(t.priority)],['Ngày tạo',date(t.createdAt,true)],['Phản hồi đầu tiên',date(t.firstReplyAt,true)],['Hồ sơ liên quan',t.applicationCode],...(!customer?[['Khách hàng',t.customerName]]:[])]),controls+linked)+
    (customer||owns?panel('Trao đổi',`<div class="messages">${messages.length?newest(messages,'at',true).map(m=>`<article class="message ${m.visibility==='INTERNAL'?'internal':''}"><div class="split"><strong>${esc(m.sender?.name??m.sender??'Người gửi')}</strong><time>${date(m.at,true)}</time></div>${m.visibility==='INTERNAL'?'<span class="badge amber">Ghi chú nội bộ</span>':''}<p class="preline">${esc(m.body)}</p></article>`).join(''):empty('Chưa có tin nhắn','','chat')}</div>${canReply?`<form id="message-form" class="padded stack composer">${inline}${customer?'':select('visibility','Ai có thể xem?',{PUBLIC:'Công khai cho khách hàng',INTERNAL:'Chỉ nội bộ'},'PUBLIC','')}${textarea('body','Nội dung tin nhắn','required maxlength="4000"')}<p class="muted">${warning}</p><div class="actions">${button('Gửi tin nhắn','primary','type="submit"','arrow')}</div></form>`:''}`):'')+
    (owns?panel('Chuyển tiếp nội bộ',forwardedCards(forwarded,'cancel')+(t.status==='IN_PROGRESS'&&!openForward?(receivers.length?`<form id="forward-form" class="padded stack composer">${inline}${select('receiver','Người nhận',Object.fromEntries(receivers.map((r,i)=>[i,`${r.name} · ${group(r.category)}`])),'','Chọn người nhận','required')}${input('reason','Lý do chuyển','required maxlength="500"')}${textarea('body','Nội dung tối thiểu được chia sẻ','required maxlength="4000"')}<div class="actions">${button('Chuyển tiếp','primary','type="submit"','arrow')}</div></form>`:'<p class="padded muted">Hiện không có người nhận phù hợp.</p>'):'') ): '')+
    (reason?panel(reason==='resolve'?'Đánh dấu đã giải quyết':'Mở lại yêu cầu',`<form id="reason-form" class="padded stack">${inline}${textarea('reason','Lý do','required maxlength="1000"')}<div class="actions">${button(reason==='resolve'?'Giải quyết yêu cầu':'Mở lại yêu cầu','secondary','type="submit"')}</div></form>`):'')+
    (customer||owns?panel('Lịch sử xử lý',timeline(history)):'') , bind(){
      const root=ctx.root, post=(action,payload)=>ctx.api(`${apiPath(t.id)}/${action}`,'POST',payload);
      if(queued)bindClaims(ctx);
      const wait=root.querySelector('#wait-ticket');if(wait)wait.onclick=()=>{if(confirm('Chuyển yêu cầu sang trạng thái chờ khách hàng?'))ctx.run(wait,()=>post('wait'),'Đang chờ khách hàng phản hồi.');};
      const msg=root.querySelector('#message-form'), msgKey=requestKey();
      if(msg)msg.onsubmit=e=>{e.preventDefault();const f=formValues(msg), payload={body:f.body,visibility:customer?'PUBLIC':f.visibility};if(!f.body){ctx.announce('Vui lòng nhập nội dung tin nhắn.',true);return;}ctx.run(e.submitter,()=>post('messages',{...payload,clientMessageId:msgKey(payload)}),'Đã gửi tin nhắn.');};
      const forward=root.querySelector('#forward-form'), forwardKey=requestKey();
      if(forward)forward.onsubmit=e=>{e.preventDefault();const f=formValues(forward), receiver=receivers[Number(f.receiver)];if(!receiver||!f.reason||!f.body){ctx.announce('Chọn người nhận và nhập đủ nội dung chuyển tiếp.',true);return;}const payload={receiverId:receiver.id,category:receiver.category,reason:f.reason,body:f.body};if(confirm('Chia sẻ nội dung này với người nhận nội bộ?'))ctx.run(e.submitter,()=>post('forward',{...payload,requestId:forwardKey(payload)}),'Đã chuyển tiếp yêu cầu.');};
      const reasonForm=root.querySelector('#reason-form');
      if(reasonForm)reasonForm.onsubmit=e=>{e.preventDefault();const f=formValues(reasonForm);if(!f.reason){ctx.announce('Vui lòng nhập lý do.',true);return;}if(confirm(reason==='resolve'?'Đánh dấu yêu cầu đã giải quyết?':'Mở lại yêu cầu này?'))ctx.run(e.submitter,()=>post(reason,f),'Đã cập nhật yêu cầu.');};
      if(owns)bindForwards(ctx);
    }};
}
