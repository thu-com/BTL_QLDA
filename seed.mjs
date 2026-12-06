import { applicationRoute } from './applications.mjs';

// The sample upload is a tiny PNG; it is a placeholder, never a real identity document.
export const samplePng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lL8AAAAASUVORK5CYII=','base64');
export const sampleForm=(type, fail=false, incomplete=false)=>({
  personal:{dob:'1992-03-15',cccd:'000000000001',issued:'2023-01-01',expires:'2040-01-01',issuer:'Cơ quan mô phỏng',phone:'0900000000',email:'demo@example.test',address:'Địa chỉ mô phỏng',currentAddress:'Địa chỉ mô phỏng',marital:'SINGLE',job:'Nhân viên văn phòng',employer:'Doanh nghiệp mẫu'},
  loan:{amount:fail?2200000000:1800000000,price:fail?2500000000:3000000000,equity:fail?300000000:1200000000,months:240,purpose:'Mua nhà để ở',method:'EMI'},
  finance:{source:'SALARY',income:incomplete?0:fail?18000000:45000000,otherIncome:0,expenses:fail?10000000:12000000,balance:100000000,debt:fail?5000000:3000000,obligations:0,tenure:36,equitySource:'Tiết kiệm'},
  property:{kind:'APARTMENT',name:'Tài sản mẫu',address:'Địa chỉ tài sản mô phỏng',area:82,value:fail?2500000000:3000000000,ownership:'Theo hồ sơ',legal:'Mô phỏng',...(type==='HOUSE_CERTIFICATE'?{certificate:'GCN-MAU',parcel:'17',transferContract:'CN-MAU'}:{project:'Dự án mẫu',developer:'Chủ đầu tư mẫu',unit:'A.0802',saleContract:'MB-MAU',contractValue:fail?2500000000:3000000000,paid:300000000,paymentProgress:'Đợt 1'})},
});

export async function seedApplications(base) {
  const {db}=base;
  if(db.prepare('SELECT 1 FROM applications LIMIT 1').get())return;
  const users=db.prepare('SELECT id,username,name,role,active FROM users ORDER BY id').all();
  const customers=users.filter(u=>u.role==='CUSTOMER'), staff=users.filter(u=>u.role==='APPRAISER');
  const call=async (user,path,input={},method='POST',multipart)=>{
    let result;
    await applicationRoute({...base,user,path:`/api/applications${path}`,method,body:async()=>input,json:data=>{result=data;return true;},multipart});
    return result;
  };
  for(let i=0;i<30;i++){
    const customer=customers[i%customers.length], appraiser=staff[i%staff.length], scenario=i%10;
    const type=i%3===0?'HOUSE_DEVELOPER':'HOUSE_CERTIFICATE';
    const {application:created}=await call(customer,'',{type});
    const url=`/${created.id}`;
    const {application:draft}=await call(customer,url,{version:created.version,...sampleForm(type,scenario===2,scenario===3)},'PATCH');
    if(scenario===0)continue;
    if(scenario===1){await call(customer,`${url}/validate`);continue;}
    for(const item of draft.checklist.filter(x=>x.required)){
      const payload=new FormData();payload.set('code',item.code);payload.set('file',new Blob([samplePng],{type:'image/png'}),'tai-lieu-mo-phong.png');
      await call(customer,`${url}/documents`,{},'POST',async()=>payload);
    }
    const submitted=await call(customer,`${url}/submit`);
    if(!submitted.isValid)throw new Error(`Invalid seed application ${created.code}: ${JSON.stringify(submitted.errors)}`);
    if(scenario<=4)continue;
    await call(customer,`${url}/continue`);
    if(scenario===5)continue;
    await call(appraiser,`${url}/claim`);
    if(scenario===6)continue;
    if(scenario===7){await call(appraiser,`${url}/supplement`,{items:[{key:'finance.income',reason:'Đối chiếu thu nhập mô phỏng.'}],note:'Điều chỉnh thu nhập theo chứng từ.'});continue;}
    await call(appraiser,`${url}/review`,{checks:Object.fromEntries(submitted.application.checklist.filter(x=>x.required).map(x=>[x.code,'PASSED'])),outcome:'ELIGIBLE',note:'Các tài liệu mẫu đã được kiểm tra.'});
    await call(appraiser,`${url}/finalize`);
    if(scenario===9)await call(appraiser,`${url}/publish`);
  }
}
