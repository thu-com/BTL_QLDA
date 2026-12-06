export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const seg = v => encodeURIComponent(String(v));
export const roles = {CUSTOMER:'Khách hàng', RELATIONSHIP_OFFICER:'Quan hệ khách hàng', APPRAISER:'Thẩm định viên', ADMIN:'Quản trị viên'};
export const types = {HOUSE_CERTIFICATE:'Nhà có giấy chứng nhận', HOUSE_DEVELOPER:'Nhà theo hợp đồng chủ đầu tư'};
export const states = {DRAFT:'Bản nháp',VALIDATION_REQUIRED:'Cần hoàn thiện',PENDING_ASSESSMENT:'Chờ đánh giá sơ bộ',ASSESSING:'Đang đánh giá sơ bộ',PRECHECK_PASSED:'Đạt sơ bộ',PRECHECK_FAILED:'Chưa đạt sơ bộ',PRECHECK_INCOMPLETE:'Thiếu dữ liệu sơ bộ',PENDING_REVIEW:'Chờ tiếp nhận',UNDER_REVIEW:'Đang thẩm định',SUPPLEMENT_REQUIRED:'Cần bổ sung',RESUBMITTED:'Đã nộp bổ sung',PENDING_REPORT:'Chờ phát hành',COMPLETED:'Hoàn tất'};
export const supportStates = {NEW:'Mới',IN_PROGRESS:'Đang xử lý',WAITING_CUSTOMER:'Chờ khách hàng',FORWARDED:'Đã chuyển tiếp',RESOLVED:'Đã giải quyết'};
export const categories = {PROCESS:'Quy trình tạo hồ sơ',DOCUMENT:'Giấy tờ',FINANCE:'Chỉ số tài chính',STATUS:'Tiến độ hồ sơ',RESULT:'Giải thích kết quả',NEXT_STEP:'Các bước tiếp theo',TECHNICAL:'Sự cố kỹ thuật',OTHER:'Khác'};
export const outcomes = {PASSED:'Đạt',FAILED:'Không đạt',INCOMPLETE:'Thiếu dữ liệu',NOT_APPLICABLE:'Không áp dụng',ELIGIBLE:'Đủ điều kiện tiền thẩm định',NOT_ELIGIBLE:'Chưa đủ điều kiện tiền thẩm định',NEED_MORE_INFORMATION:'Cần thêm thông tin'};
const labels = {...states,...supportStates,...outcomes, PENDING:'Chờ phản hồi',RESPONDED:'Đã phản hồi',CANCELLED:'Đã hủy',VALID:'Hợp lệ',INVALID:'Không hợp lệ',PENDING_VERIFICATION:'Chờ xác minh',SUPERSEDED:'Đã thay thế',ISSUED:'Đã phát hành',APPRAISAL:'Chuyên môn thẩm định',NORMAL:'Thông thường',HIGH:'Cao',ACTIVE:'Hoạt động',LOCKED:'Đã khóa',UPLOADED:'Đã tải lên',NOT_CHECKED:'Chưa kiểm tra',CREATED:'Đã tạo',CLAIMED:'Đã tiếp nhận',REPLIED:'Đã trả lời',WAITING:'Đang chờ',REOPENED:'Đã mở lại',FORWARD_REPLIED:'Đã phản hồi chuyển tiếp',FORWARD_CANCELLED:'Đã hủy chuyển tiếp'};
export const label = key => Object.hasOwn(labels,key) ? labels[key] : key;
export function badge(key) {
  const tone = /^(COMPLETED|PRECHECK_PASSED|PASSED|VALID|RESOLVED|ACTIVE|RESPONDED|ISSUED|ELIGIBLE)$/.test(key) ? 'green' : /FAILED|INCOMPLETE|INVALID|SUPPLEMENT_REQUIRED|VALIDATION_REQUIRED|WAITING|HIGH|LOCKED|NOT_ELIGIBLE/.test(key) ? 'amber' : /DRAFT|CANCELLED|SUPERSEDED|NOT_APPLICABLE/.test(key) ? 'gray' : 'blue';
  return `<span class="badge ${tone}">${esc(label(key) || '—')}</span>`;
}
const paths = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 13h8m-8 4h6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8zM8 11h9m-9 4h6"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-8 13c1 1.3 3 1.3 4 0"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  shield:'<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9zM9 12l2 2 4-4"/>',
  users:'<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m0-15a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', back:'<path d="M20 12H5m6-6-6 6 6 6"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  logout:'<path d="M10 17l5-5-5-5m5 5H3m10-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
  house:'<path d="m2 11 10-8 10 8m-3-2v12H5V9m4 12v-7h6v7"/>',
  settings:'<path d="M5 3v18M12 3v18M19 3v18"/><path stroke-width="4" d="M5 8h.01M12 16h.01M19 10h.01"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>', download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.file}</svg>`;
export const arr = v => Array.isArray(v) ? v : [];
export const same = (a,b) => a != null && b != null && String(a) === String(b);
const dateFmt = new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
const timeFmt = new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
export function date(v, time=false) { const d=new Date(v); return v && Number.isFinite(+d) ? (time ? timeFmt : dateFmt).format(d) : '—'; }
const num = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
export const number = (v, suffix='') => v == null || v === '' || !Number.isFinite(Number(v)) ? '—' : `${num.format(Number(v))}${suffix}`;
export const money = v => number(v,' ₫');
export const options = (map, chosen='', placeholder='') => `${placeholder ? `<option value="">${esc(placeholder)}</option>` : ''}${Object.entries(map).map(([key,value])=>`<option value="${esc(key)}"${same(key,chosen) ? ' selected' : ''}>${esc(value)}</option>`).join('')}`;
export const link = (route,text,ico='',kind='secondary') => `<a class="btn ${kind}" href="#/${esc(route)}">${ico ? icon(ico) : ''}${esc(text)}</a>`;
export const button = (text, cls='primary', attrs='', ico='') => `<button class="btn ${cls}" ${attrs}>${ico ? icon(ico) : ''}${esc(text)}</button>`;
export const heading = (title,desc='',actions='',kicker='KHÔNG GIAN LÀM VIỆC') => `<div class="page-heading"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
export const panel = (title,body,extra='',desc='') => `<section class="panel"><header class="panel-head"><div><h2>${esc(title)}</h2>${desc ? `<p>${esc(desc)}</p>` : ''}</div>${extra}</header>${body}</section>`;
export const empty = (title='Chưa có dữ liệu',desc='Dữ liệu sẽ xuất hiện tại đây khi có cập nhật.',ico='file') => `<div class="empty"><span class="tile blue">${icon(ico)}</span><strong>${esc(title)}</strong><p>${esc(desc)}</p></div>`;
export const table = (headers,rows,emptyText) => rows.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty(emptyText);
export const kpis = cards => `<div class="kpis">${cards.map(([title,value,ico,tone,route])=>`<${route?'a':'div'} class="kpi"${route?` href="#/${esc(route)}"`:''}><span class="tile ${tone}">${icon(ico)}</span><div><span>${esc(title)}</span><strong>${esc(value)}</strong></div>${route?icon('arrow'):''}</${route?'a':'div'}>`).join('')}</div>`;
export const details = entries => `<dl class="data-grid">${entries.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v == null || v === '' ? '—' : v)}</dd></div>`).join('')}</dl>`;
export const timeline = entries => entries.length ? `<ol class="timeline">${[...entries].sort((a,b)=>new Date(b.at)-new Date(a.at)).map(it=>`<li><strong>${esc(label(it.status || it.event || it.action) || 'Cập nhật')}</strong><time>${date(it.at,true)}</time></li>`).join('')}</ol>` : empty('Chưa có lịch sử');
export const formValues = form => Object.fromEntries(Array.from(new FormData(form), ([k,v])=>[k,typeof v==='string' && k!=='password' ? v.trim() : v]));
export const input = (name,title,attrs='',value='') => `<label>${esc(title)}<input name="${esc(name)}" ${attrs} value="${esc(value)}"></label>`;
export const select = (name,title,entries,value='',placeholder='Chọn một mục',attrs='') => `<label>${esc(title)}<select name="${esc(name)}" ${attrs}>${options(entries,value,placeholder)}</select></label>`;
export const textarea = (name,title,attrs='',value='') => `<label>${esc(title)}<textarea name="${esc(name)}" rows="3" ${attrs}>${esc(value)}</textarea></label>`;
export function listControl(root, items, filters, render, size=8) {
  const form=root.querySelector('[data-filter]'), list=root.querySelector('[data-list]'), pager=root.querySelector('[data-pager]');
  let page=0;
  function update() {
    const result=filters(items,formValues(form));
    page=Math.max(0,Math.min(page,Math.ceil(result.length/size)-1));
    list.innerHTML=render(result.slice(page*size,(page+1)*size));
    const previouslyFocused=pager.contains(document.activeElement) ? document.activeElement.dataset.page : '';
    pager.innerHTML=`<span>${result.length ? `${page*size+1}–${Math.min((page+1)*size,result.length)} / ${result.length}` : '0 kết quả'}</span>${result.length>size?`<div class="actions"><button class="btn secondary small" data-page="prev" ${page===0?'disabled':''}>Trước</button><button class="btn secondary small" data-page="next" ${(page+1)*size>=result.length?'disabled':''}>Sau</button></div>`:''}`;
    if (previouslyFocused) (pager.querySelector(`[data-page="${previouslyFocused}"]:not(:disabled)`) || pager.querySelector('button:not(:disabled)'))?.focus();
  }
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',()=>{page=0;update();});
  pager.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b){page+=b.dataset.page==='next'?1:-1;update();}});
  update();
}
export const newest = (items,key='createdAt',asc=false) => [...items].sort((a,b)=>(asc?1:-1)*((Date.parse(a[key])||0)-(Date.parse(b[key])||0)));
export const matches = (query,...texts) => {
  const norm = v => String(v ?? '').toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d');
  return texts.some(text=>norm(text).includes(norm(query)));
};
