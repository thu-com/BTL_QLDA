import {esc,seg,roles,icon,arr,heading,link,button,panel,empty,details,date,formValues,input} from './ui.js';
import {applicationList,applicationDetail,newApplication,loanDashboard} from './loans.js';
import {supportList,supportDetail,supportDashboard,forwardedPage} from './support.js';
import {adminPage} from './admin.js';

const app=document.querySelector('#app'), toast=document.querySelector('#toast');
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const profileRoutes={CUSTOMER:[['applications','Hồ sơ của tôi','file'],['new','Tạo hồ sơ vay','plus'],['support','Hỗ trợ khách hàng','chat'],['guide','Hướng dẫn','shield']], APPRAISER:[['applications','Hồ sơ thẩm định','file'],['applications?status=PENDING_REVIEW','Hàng đợi tiếp nhận','clock'],['applications?status=COMPLETED','Báo cáo đã phát hành','check'],['forwarded','Chuyển tiếp đến tôi','chat']], RELATIONSHIP_OFFICER:[['support','Yêu cầu hỗ trợ','chat'],['support?status=NEW','Yêu cầu mới','plus'],['support?status=mine','Yêu cầu của tôi','users'],['support?status=WAITING_CUSTOMER','Chờ khách hàng','clock'],['support?status=FORWARDED','Đã chuyển tiếp','arrow'],['support?status=RESOLVED','Đã giải quyết','check']], ADMIN:[['users','Tài khoản','users'],['criteria','Bộ tiêu chí','settings'],['audit','Nhật ký hệ thống','file'],['forwarded','Hỗ trợ kỹ thuật','chat']]};
let user, revision=0, toastTimer, saving=false;
const brand=`<div class="brand"><img src="/home.svg" alt="" width="43" height="43"><div><strong>HousingLoan<span>Checker</span></strong><small>CỔNG TIỀN THẨM ĐỊNH</small></div></div>`;
const disclaimer='Kết quả tiền thẩm định không phải cam kết cấp tín dụng hoặc giải ngân.';
function announce(message,error=false) {
  clearTimeout(toastTimer); toast.textContent=message; toast.className=error?'error':'visible';
  toastTimer=setTimeout(()=>{toast.className='';toast.textContent='';},6500);
}
function expire() { user=null; revision++; signIn('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'); }
async function api(path,method='GET',body,binary=false) {
  let response;
  try { response=await fetch(`/api${path}`,{method,credentials:'same-origin',cache:'no-store',...(body instanceof FormData ? {body} : body!==undefined ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {})}); }
  catch { throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.'); }
  if (binary && response.ok) return response;
  const text=await response.text();
  let data;
  try { data=text ? JSON.parse(text) : {}; } catch { data=null; }
  if (!response.ok || data===null) {
    const error=new Error(typeof data?.error==='string' ? data.error : ({401:'Tên đăng nhập, mật khẩu hoặc phiên đăng nhập không hợp lệ.',403:'Bạn không có quyền thực hiện thao tác này.',404:'Không tìm thấy dữ liệu yêu cầu.',409:'Dữ liệu đã thay đổi. Hãy tải lại trước khi thử lại.'}[response.status] || 'Máy chủ không trả về dữ liệu hợp lệ.'));
    error.status=response.status; error.data=data;
    if (response.status===401 && user && path!=='/login') expire();
    throw error;
  }
  return data;
}
function route() { const [path,query]=location.hash.replace(/^#\/?/,'').split('?'); return {path:path||'home',query:new URLSearchParams(query)}; }
function go(path) { const hash=`#/${path}`; if(location.hash===hash) return render(false); location.hash=hash; }
function signIn(message='') {
  toast.className=''; toast.textContent='';
  app.innerHTML=`<main class="login"><section class="login-story">${brand}<div class="story-content"><div class="overline"><i></i> HỆ THỐNG TIỀN THẨM ĐỊNH</div><h1>Vững bước<br>về nhà mới<span>.</span></h1><p>Chuẩn bị hồ sơ vay mua nhà, đánh giá khả năng tài chính và theo dõi tiến độ trên cùng một nền tảng.</p><img src="/blueprint.svg" class="blueprint" alt=""></div><footer>${icon('shield')} Nền tảng mô phỏng · Không sử dụng dữ liệu thật</footer></section><section class="login-side"><div class="login-form"><div class="eyebrow">CỔNG DỊCH VỤ TRỰC TUYẾN</div><h2>Đăng nhập</h2><p>Sử dụng tài khoản được cấp để vào hệ thống.</p><form id="login-form"><div class="form-error" role="alert" ${message?'':'hidden'}>${esc(message)}</div>${input('username','Tên đăng nhập','required autocomplete="username" placeholder="Nhập tên đăng nhập"') }<div class="password">${input('password','Mật khẩu','required type="password" autocomplete="current-password" placeholder="Nhập mật khẩu"')}<button type="button" class="text-button" id="toggle-password" aria-pressed="false">Hiện</button></div>${button('Đăng nhập','primary','type="submit"','arrow')}</form>${local?`<aside class="demo"><strong>Tài khoản thử nghiệm · Chỉ trên máy cục bộ</strong><div class="demo-options">${[['customer01','Khách hàng'],['qhkh01','QHKH'],['appraisal01','Thẩm định'],['admin01','Quản trị']].map(([u,n])=>button(n,'secondary small',`type="button" data-demo="${u}"`)).join('')}</div><small>Chọn vai trò mẫu để điền thông tin đăng nhập.</small></aside>`:''}<div class="login-note">${icon('shield')}${disclaimer}</div></div></section></main>`;
  const form=app.querySelector('#login-form'), pass=form.elements.password, toggle=app.querySelector('#toggle-password');
  toggle.onclick=()=>{const show=pass.type==='password';pass.type=show?'text':'password';toggle.textContent=show?'Ẩn':'Hiện';toggle.setAttribute('aria-pressed',String(show));};
  app.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{form.elements.username.value=b.dataset.demo;pass.value='HousingDemo!2026';form.querySelector('[type=submit]').focus();});
  form.onsubmit=async e=>{
    e.preventDefault(); const submit=form.querySelector('[type=submit]'), error=form.querySelector('.form-error');
    if(submit.disabled)return;
    submit.disabled=true;error.hidden=true;
    try { await api('/login','POST',formValues(form)); user=(await api('/me')).user; await render(); }
    catch(err){error.textContent=err.message;error.hidden=false;}
    finally{submit.disabled=false;}
  };
}
function noticeRoute(value) {
  const raw=String(value??'').replace(/^\/#?\/?|^#\/?/,'');
  const match=raw.match(/^(applications|support|forwarded|app|ticket)\/([A-Za-z0-9_.~-]+)$/);
  if(match) return `${({app:'applications',ticket:'support'}[match[1]]||match[1])}/${match[2]}`;
  return ['applications','support','forwarded','notifications'].includes(raw) ? raw : '';
}
function notifications(items,compact=false) {
  const body=items.length?`<div class="notice-list">${items.map(n=>`<article class="notice ${n.read?'':'unread'}"><span class="tile blue">${icon('bell')}</span><div><strong>${esc(n.title)}</strong><p>${esc(n.body)}</p><time>${date(n.at,true)}</time></div><div class="actions">${noticeRoute(n.link)?button('Mở','secondary small',`data-notice="${esc(n.id)}" data-open="${esc(noticeRoute(n.link))}"`):''}${n.read?'':button('Đánh dấu đã đọc','secondary small',`data-notice="${esc(n.id)}"`)}</div></article>`).join('')}</div>`:empty('Chưa có thông báo','Các cập nhật mới sẽ xuất hiện ở đây.','bell');
  return panel(compact?'Thông báo gần đây':'Hộp thông báo',body,compact?link('notifications','Xem tất cả','arrow','quiet'):'');
}
function shell(path,active) {
  const nav=[['home','Tổng quan','grid'],...(profileRoutes[user.role]||[]),['notifications','Thông báo','bell']];
  function navLink([url,text,ico]) { const current=active===url; return `<a href="#/${url}"${current?' aria-current="page"':''}>${icon(ico)}<span>${text}</span></a>`; }
  const name=user.name||user.username||'', initials=name.trim().split(/\s+/).slice(-2).map(s=>s.slice(0,1)).join('').toUpperCase();
  app.innerHTML=`<a href="#main-content" class="skip" id="skip">Đến nội dung chính</a><div class="shell"><aside class="sidebar" id="sidebar"><a class="brand-link" href="#/home">${brand}</a><div class="nav-label">ĐIỀU HƯỚNG</div><nav aria-label="Điều hướng chính">${nav.map(navLink).join('')}</nav><div class="sidebar-foot"><div class="env"><i></i> Môi trường mô phỏng</div>${button('Đăng xuất','quiet','id="logout" type="button"','logout')}</div></aside><button class="scrim" aria-label="Đóng menu" tabindex="-1"></button><div class="workspace"><header class="topbar"><div class="crumb"><button class="icon-btn menu" type="button" aria-label="Mở hoặc thu gọn menu" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button><a href="#/home">Không gian làm việc</a><span aria-hidden="true">/</span><strong>${nav.find(([url])=>url===active)?.[1] || (path==='profile'?'Tài khoản':'Chi tiết')}</strong></div><div class="top-actions"><a class="icon-btn bell" href="#/notifications" aria-label="Thông báo">${icon('bell')}<span id="unread" hidden></span></a><a class="account" href="#/profile"><span class="avatar">${esc(initials)}</span><span class="account-text"><strong>${esc(name)}</strong><small>${esc(roles[user.role]||user.role)}</small></span></a></div></header><main class="content" id="main-content" tabindex="-1"><div class="loading" role="status">Đang tải dữ liệu…</div></main><footer class="footer"><span>HousingLoanChecker</span><span>${disclaimer}</span></footer></div></div>`;
  const wrapper=app.querySelector('.shell'), menu=app.querySelector('.menu'), mobile=matchMedia('(max-width: 820px)');
  app.querySelector('.account').setAttribute('aria-label',`Thông tin tài khoản: ${name}`);
  menu.setAttribute('aria-expanded',String(!mobile.matches));
  const close=()=>{wrapper.classList.remove('drawer');menu.setAttribute('aria-expanded','false');menu.focus();};
  menu.onclick=()=>{const cls=mobile.matches?'drawer':'collapsed';const toggled=wrapper.classList.toggle(cls);menu.setAttribute('aria-expanded',String(mobile.matches?toggled:!toggled));if(mobile.matches&&toggled)wrapper.querySelector('.sidebar nav a').focus();};
  wrapper.onkeydown=e=>{if(e.key==='Escape'&&wrapper.classList.contains('drawer'))close();};
  app.querySelector('.scrim').onclick=close;
  app.querySelector('#skip').onclick=e=>{e.preventDefault();app.querySelector('main').focus();};
  app.querySelector('#logout').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await api('/logout','POST');user=null;revision++;history.replaceState(null,'',location.pathname);signIn();}catch(err){if(user)announce(err.message,true);}finally{b.disabled=false;}};
}
async function render(scroll=true) {
  if(!user)return;
  const token=++revision, {path,query}=route(), [page,id,tab]=path.split('/');
  const active=!id && query.has('status') && (profileRoutes[user.role]||[]).some(([url])=>url===`${page}?status=${query.get('status')}`) ? `${page}?status=${query.get('status')}` : page;
  shell(path,active);
  const main=app.querySelector('main'), role=user.role, customer=role==='CUSTOMER', appraisal=role==='APPRAISER', officer=role==='RELATIONSHIP_OFFICER', admin=role==='ADMIN';
  if(scroll){window.scrollTo(0,0);main.focus({preventScroll:true});}
  const data=async(path,key)=>arr((await api(path))[key]);
  const fetchNotifications=data('/notifications','notifications');
  fetchNotifications.then(items=>{if(token!==revision)return;const n=items.filter(x=>!x.read).length, el=app.querySelector('#unread');el.hidden=!n;el.textContent=n>99?'99+':String(n);}).catch(()=>{});
  const ctx={root:main,user,query,tab,api,go,refresh:()=>render(false),announce,
    async run(control,work,success='Đã cập nhật.',after=()=>render(false)) {
      if(saving || token!==revision)return;
      saving=true; if(control)control.disabled=true;
      const form=control?.form, inline=form?.querySelector('.form-error');
      if(inline)inline.hidden=true;
      main.setAttribute('aria-busy','true');
      try { const result=await work(); if(token!==revision)return; if(success)announce(success);await after(result); }
      catch(err){if(token===revision){if(inline){inline.textContent=err.message;inline.hidden=false;}announce(err.message,true);}}
      finally{saving=false;if(control)control.disabled=false;main.removeAttribute('aria-busy');}
    },
    async download(path,name) {
      const response=await api(path,'GET',undefined,true);
      const blob=URL.createObjectURL(await response.blob());
      const a=document.createElement('a');a.href=blob;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blob),30000);
    }
  };
  try {
    let view;
    if(page==='home') {
      if(customer||appraisal) view=loanDashboard(await data('/applications','applications'),ctx);
      else if(officer) view=supportDashboard(await data('/support','tickets'),ctx);
      else if(admin) view=adminPage(await api('/admin'),ctx,'home');
      const recent=await fetchNotifications.catch(()=>null);
      if(view&&recent) view.html+=notifications([...recent].sort((a,b)=>new Date(b.at)-new Date(a.at)).slice(0,3),true);
    } else if(page==='applications'&&(customer||appraisal)) view=id?applicationDetail((await api(`/applications/${seg(decodeURIComponent(id))}`)).application,ctx):applicationList(await data('/applications','applications'),ctx);
    else if(page==='new'&&customer) view=newApplication(ctx);
    else if(page==='support'&&(customer||officer)) view=id==='new'&&customer?supportList(await data('/applications','applications'),ctx,true):id?supportDetail(await api(`/support/${seg(decodeURIComponent(id))}`),ctx):supportList(await data('/support','tickets'),ctx);
    else if((page==='forwarded'||page==='support')&&(admin||appraisal)) view=forwardedPage(await data('/support','forwarded'),ctx,id ? decodeURIComponent(id) : '',page==='support');
    else if(['users','criteria','audit'].includes(page)&&admin) view=adminPage(await api('/admin'),ctx,page);
    else if(page==='notifications') view={html:heading('Thông báo','Theo dõi các cập nhật liên quan đến tài khoản của bạn.')+notifications(await fetchNotifications)};
    else if(page==='profile') view={html:heading('Thông tin tài khoản','Thông tin được cung cấp bởi hệ thống xác thực.')+panel('Hồ sơ tài khoản',details([['Họ và tên',user.name],['Tên đăng nhập',user.username],['Vai trò',roles[role]||role]]))};
    else if(page==='guide'&&customer) view={html:heading('Hướng dẫn vay mua nhà','Chuẩn bị thông tin và biết điều gì sẽ xảy ra sau khi nộp hồ sơ.')+`<div class="guide-grid">${[['01','Chọn loại nhà','Chọn nhà có giấy chứng nhận hoặc nhà theo hợp đồng chủ đầu tư.'],['02','Khai báo và tải giấy tờ','Điền thông tin cá nhân, tài chính và tài sản. Tải từng tài liệu theo danh mục trong hồ sơ.'],['03','Kiểm tra kết quả sơ bộ','Đối chiếu các chỉ số với ngưỡng mô phỏng. Nếu đạt, xác nhận để chuyển hồ sơ tới thẩm định viên.'],['04','Theo dõi thẩm định','Bổ sung đúng mục nếu được yêu cầu. Báo cáo tải được sau khi phát hành.']].map(([step,title,text])=>`<article class="panel guide"><span class="tile blue">${step}</span><h2>${title}</h2><p>${text}</p></article>`).join('')}</div><div class="callout">${disclaimer} ${link('support','Liên hệ hỗ trợ','arrow','quiet')}</div>`};
    if(token!==revision)return;
    main.innerHTML=view?.html || heading('Không tìm thấy trang')+empty('Trang không khả dụng cho tài khoản này.')+link('home','Về tổng quan','back');
    view?.bind?.();
    main.querySelectorAll('[data-notice]').forEach(b=>b.onclick=()=>ctx.run(b,()=>api(`/notifications/${seg(b.dataset.notice)}/read`,'POST'),'',()=>b.dataset.open?go(b.dataset.open):ctx.refresh()));
  } catch(err) {
    if(token!==revision)return;
    main.innerHTML=heading('Không thể tải trang')+`<p class="callout warning" role="alert">${esc(err.message)}</p>`+button('Thử lại','primary','id="retry"');
    main.querySelector('#retry').onclick=()=>render(false);
  }
}
window.addEventListener('hashchange',()=>render());
try { user=(await api('/me')).user; if(user)await render();else signIn(); }
catch(err){signIn(err.status===401?'':err.message);}
