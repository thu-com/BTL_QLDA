import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationRoute, defaultCriteria, now, sha } from './applications.mjs';
import * as support from './support.mjs';
import { seedApplications } from './seed.mjs';

const directory = fileURLToPath(new URL('.', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const data = resolve(process.env.HLC_DATA_DIR || join(directory,'data'));
mkdirSync(data,{recursive:true,mode:0o700});
const db = new DatabaseSync(join(data,'housing.sqlite'));
chmodSync(join(data,'housing.sqlite'),0o600);
db.exec(readFileSync(join(directory,'schema.sql'),'utf8'));
support.initSupport(db);
const roles = ['CUSTOMER','RELATIONSHIP_OFFICER','APPRAISER','ADMIN'];
const projection = 'id, username, name, role, active';
const byUsername = db.prepare('SELECT * FROM users WHERE username=?');
const addUser = db.prepare('INSERT INTO users(username,name,role,password_hash) VALUES(?,?,?,?) RETURNING id,username,name,role,active');
const loginAttempts = new Map();
const dummy = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
const passwordHash = (password,salt=randomBytes(16).toString('hex')) => `${salt}:${scryptSync(password,salt,64).toString('hex')}`;
const checkPassword = (password,hash) => timingSafeEqual(Buffer.from(passwordHash(password,hash.split(':')[0])),Buffer.from(hash));
const ttl=8*60*60;
const session = db.prepare(`SELECT ${projection.split(', ').map(c=>`u.${c}`).join(', ')} FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>? AND u.active=1`);
const cookie = (token,age) => `hlc_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;
const notify = (userId,title,body,link) => db.prepare('INSERT INTO notifications(user_id,title,body,link,at) VALUES(?,?,?,?,?)').run(userId,title,body,link,now());
const audit = (actor,action,target) => db.prepare('INSERT INTO audit_log(actor_id,action,target,at) VALUES(?,?,?,?)').run(actor??null,action,String(target??''),now());
function tx(run) {
  db.exec('BEGIN IMMEDIATE');
  try { const out=run();db.exec('COMMIT');return out; }
  catch (e) {db.exec('ROLLBACK');throw e;}
}
function fail(status,message) {throw Object.assign(new Error(message),{status});}
const object = value => value && typeof value==='object' && !Array.isArray(value);

if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  const password=process.env.HLC_DEMO_PASSWORD||'HousingDemo!2026';
  if(password.length<12||password.length>128)throw new Error('HLC_DEMO_PASSWORD must be 12–128 characters.');
  tx(()=>{
    const accounts = [
      ['admin01','Quản trị hệ thống','ADMIN'],['appraisal01','Nguyễn Minh Anh','APPRAISER'],['appraisal02','Trần Gia Huy','APPRAISER'],['appraisal03','Lê Kim Ngân','APPRAISER'],
      ['qhkh01','Phạm Thanh An','RELATIONSHIP_OFFICER'],['qhkh02','Võ Hải Yến','RELATIONSHIP_OFFICER'],
      ...['Hà Minh Châu','Đỗ Nhật Minh','Ngô Thảo Vy','Lý Bảo Long','Dương Hoài An','Trịnh Mai Anh'].map((name,i)=>[`customer0${i+1}`,name,'CUSTOMER']),
    ];
    for (const [username,name,role] of accounts) addUser.get(username,name,role,passwordHash(password));
    db.prepare('INSERT INTO criteria_sets VALUES(?,?,?)').run(1,0,JSON.stringify({...defaultCriteria,annualRate:9}));
    db.prepare('INSERT INTO criteria_sets VALUES(?,?,?)').run(2,1,JSON.stringify(defaultCriteria));
  });
}

function adminRoute({user,path,method,body,json}) {
  if(path!=='/api/admin'&&!path.startsWith('/api/admin/'))return false;
  if(user.role!=='ADMIN')fail(403,'Chỉ quản trị viên được truy cập.');
  return (async()=>{
    if (path==='/api/admin'&&method==='GET') {
      const current=db.prepare('SELECT version,payload FROM criteria_sets WHERE active=1').get();
      return json({users:db.prepare(`SELECT ${projection} FROM users ORDER BY id DESC`).all(),
        counts:db.prepare('SELECT status,COUNT(*) AS count FROM applications GROUP BY status').all(),criteria:{version:current.version,...JSON.parse(current.payload)},
        audit:db.prepare("SELECT a.action,COALESCE(u.name,'Hệ thống') AS actor,a.at,a.target FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 100").all()});
    }
    if (method!=='POST')return false;
    const input=await body();
    if (path==='/api/admin/users'){
      const username=typeof input.username==='string'?input.username.trim().toLowerCase():'';
      const name=typeof input.name==='string'?input.name.trim():'';
      if(!/^[a-z0-9_.-]{3,40}$/.test(username)||!name||name.length>150||!roles.slice(1).includes(input.role)||typeof input.password!=='string'||input.password.length<12||input.password.length>128)
        fail(400,'Kiểm tra tên đăng nhập, tên nhân viên, vai trò và mật khẩu từ 12 đến 128 ký tự.');
      if(byUsername.get(username))fail(409,'Tên đăng nhập đã được sử dụng.');
      return json(tx(()=>{
        const created=addUser.get(username,name,input.role,passwordHash(input.password));audit(user.id,'CREATE_USER',username);return {user:created};
      }),201);
    }
    const status=/^\/api\/admin\/users\/(\d+)\/status$/.exec(path);
    if (status) {
      if(typeof input.active!=='boolean')fail(400,'Trạng thái tài khoản không hợp lệ.');
      return json(tx(()=>{
        const target=db.prepare(`SELECT ${projection} FROM users WHERE id=?`).get(+status[1]);
        if(!target)fail(404,'Không tìm thấy tài khoản.');
        if(!!target.active===input.active)return {ok:true};
        if(!input.active && (target.id===user.id||(target.role==='ADMIN'&&db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='ADMIN' AND active=1").get().n<=1)))fail(409,'Không thể tự khóa hoặc khóa quản trị viên cuối cùng.');
        db.prepare('UPDATE users SET active=? WHERE id=?').run(+input.active,target.id);
        if(!input.active){db.prepare('DELETE FROM sessions WHERE user_id=?').run(target.id);support.requeueSupport(db,target.id);}
        audit(user.id,input.active?'UNLOCK_USER':'LOCK_USER',target.username);return {ok:true};
      }));
    }
    if (path==='/api/admin/criteria'){
      const ranges={annualRate:[0,100],dti:[0,1000],ltv:[0,1000],equity:[0,100],term:[1,1200],cashflow:[-1e12,1e12]};
      const rules={};
      for(const [field,[min,max]] of Object.entries(ranges)){
        const raw=input[field]; const number=['number','string'].includes(typeof raw)&&String(raw).trim()?Number(raw):NaN;
        if(!Number.isFinite(number)||number<min||number>max||(field==='term'&&!Number.isInteger(number)))fail(400,`Ngưỡng không hợp lệ: ${field}.`);
        rules[field]=number;
      }
      rules.dsrEnabled=input.dsrEnabled===true;
      return json(tx(()=>{
        const version=db.prepare('SELECT MAX(version)+1 AS n FROM criteria_sets').get().n;
        db.prepare('UPDATE criteria_sets SET active=0 WHERE active=1').run();
        db.prepare('INSERT INTO criteria_sets VALUES(?,1,?)').run(version,JSON.stringify(rules));
        audit(user.id,'ACTIVATE_CRITERIA',version);return {criteria:{version,...rules}};
      }));
    }
    return false;
  })();
}

const assetTypes={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',ico:'image/x-icon'};
const listener=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  const method=req.method;
  const path=new URL(req.url,`http://${host}`).pathname;
  const token=/(?:^|;\s*)hlc_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
  const tokenHash=token&&sha(token);
  const getSession=()=>tokenHash&&session.get(tokenHash,Date.now());
  const json=(payload,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(payload));return true;};
  const binary=(payload,mime,name)=>{
    const encoded=encodeURIComponent(name).replace(/['()*]/g,c=>`%${c.charCodeAt(0).toString(16)}`);
    res.writeHead(200,{'Content-Type':mime,'Content-Disposition':`attachment; filename*=UTF-8''${encoded}`,'Cache-Control':'private, no-store'});res.end(Buffer.from(payload));return true;
  };
  async function buffer(max){
    const chunks=[];let size=0;
    if(Number(req.headers['content-length'])>max){req.resume();fail(413,'Dữ liệu gửi lên quá lớn.');}
    for await(const chunk of req.iterator({destroyOnReturn:false})){
      size+=chunk.length;if(size>max){req.resume();fail(413,'Dữ liệu gửi lên quá lớn.');}chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  const sameSession=()=>{if(!getSession())fail(401,'Phiên đăng nhập không còn hiệu lực.');};
  const body=async (authenticated=true)=>{
    const raw=await buffer(256*1024);
    if(authenticated)sameSession();
    if(!raw.length)return {};
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'Yêu cầu dữ liệu JSON.');
    let result;
    try{result=JSON.parse(raw.toString('utf8'));}catch{fail(400,'JSON không hợp lệ.');}
    if(!object(result))fail(400,'Dữ liệu không hợp lệ.');return result;
  };
  const multipart=async()=>{
    const type=req.headers['content-type'];
    if(!/^multipart\/form-data;/.test(type||''))fail(415,'Yêu cầu dạng multipart/form-data.');
    const raw=await buffer(10*1024*1024+64*1024);
    let parsed;
    try{parsed=await new Response(raw,{headers:{'Content-Type':type}}).formData();}catch{fail(400,'Không đọc được tệp gửi lên.');}
    sameSession();return parsed;
  };
  try{
    if(!['localhost',host].some(name=>req.headers.host===name||req.headers.host===`${name}:${listener.address().port}`))fail(403,'Địa chỉ truy cập không hợp lệ.');
    if(!path.startsWith('/api/')){
      if(method!=='GET'&&method!=='HEAD')fail(405,'Phương thức không được hỗ trợ.');
      const isAsset=/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.([a-z0-9]+)$/.exec(path);
      const ext=isAsset?.[1]||'html';
      if(!Object.hasOwn(assetTypes,ext))fail(404,'Không tìm thấy tệp.');
      let file;
      try{file=readFileSync(join(directory,'public',isAsset?path.slice(1):'index.html'));}catch{fail(404,'Không tìm thấy giao diện hoặc tệp.');}
      res.writeHead(200,{'Content-Type':assetTypes[ext],'Cache-Control':'no-cache'});res.end(method==='HEAD'?undefined:file);return;
    }
    if(!['GET','HEAD'].includes(method) && (req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)))fail(403,'Nguồn yêu cầu không hợp lệ.');
    if(path==='/api/login'&&method==='POST'){
      const input=await body(false);
      const username=typeof input.username==='string'?input.username.trim().toLowerCase():'';
      const password=typeof input.password==='string'?input.password:'';
      if(!/^[a-z0-9_.-]{3,40}$/.test(username)||!password||password.length>128)fail(401,'Tên đăng nhập hoặc mật khẩu không đúng.');
      const key=req.socket.remoteAddress; const t=Date.now();
      for(const [address,entry] of loginAttempts)if(entry.until<=t)loginAttempts.delete(address);
      const attempts=loginAttempts.get(key)??{count:0,until:t+60_000};
      if(attempts.count>=20)fail(429,'Thử đăng nhập quá nhiều. Hãy thử lại sau một phút.');
      const raw=byUsername.get(username);
      if(!checkPassword(password,raw?.password_hash||dummy)||!raw?.active){attempts.count++;loginAttempts.set(key,attempts);audit(null,'LOGIN_FAILED','auth');fail(401,'Tên đăng nhập hoặc mật khẩu không đúng.');}
      const newToken=randomBytes(32).toString('hex');
      tx(()=>{db.prepare('DELETE FROM sessions WHERE expires<=? OR token_hash=?').run(t,tokenHash||'');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(newToken),raw.id,t+ttl*1000);audit(raw.id,'LOGIN','auth');});
      res.setHeader('Set-Cookie',cookie(newToken,ttl));const {password_hash,...user}=raw;return json({user});
    }
    if(path==='/api/logout'&&method==='POST'){
      const u=getSession();if(u)tx(()=>{db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash);audit(u.id,'LOGOUT','auth');});
      res.setHeader('Set-Cookie',cookie('',0));return json({ok:true});
    }
    const user=getSession();if(!user)fail(401,'Vui lòng đăng nhập.');
    if(path==='/api/me'&&method==='GET')return json({user});
    if(path==='/api/notifications'&&method==='GET')return json({notifications:db.prepare('SELECT id,title,body,link,read,at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100').all(user.id)});
    const n=/^\/api\/notifications\/(\d+)\/read$/.exec(path);
    if(n&&method==='POST'){
      if(!db.prepare('UPDATE notifications SET read=1 WHERE id=? AND user_id=?').run(+n[1],user.id).changes)fail(404,'Không tìm thấy thông báo.');
      return json({ok:true});
    }
    const ctx={db,user,path,method,body,json,fail,tx,notify,audit,binary,multipart,reconcile:support.reconcileSupport};
    if(await applicationRoute(ctx)||await support.supportRoute(ctx)||await adminRoute(ctx))return;
    fail(404,'Không tìm thấy chức năng.');
  }catch(error){
    if(res.headersSent){res.destroy();return;}
    if(!error.status)console.error(error);
    json({error:error.status?error.message:'Có lỗi hệ thống. Vui lòng thử lại.'},error.status||500);
  }
});
if(process.env.HLC_SEED_SAMPLES!=='0'){
  await seedApplications({db,tx,notify,audit,fail,reconcile:support.reconcileSupport});
  support.seedSupport(db);
}
listener.listen(port,host,()=>console.log(`HousingLoanChecker: http://${host}:${listener.address().port}`));
