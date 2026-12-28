// Rebuild the isolated RedTriangle demo database with a realistic digital-services organization.
// This script never modifies data/kpi.db unless DB_PATH explicitly points to it.
const path = require('node:path');
const db = require('./db')(process.env.DB_PATH || path.join(__dirname, '../data/demo.db'));
const api = require('./api');
const EMAIL = 'arash@demo.local';
const PASS = 'demo12345';
const orgName = 'RedTriangle';
const iso = days => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

const departments = [
  { code:'STR', name:'استراتژی و توسعه کسب‌وکار', description:'طراحی مسیر رشد، مدل درآمدی، تحقیقات بازار، تدوین طرح کسب‌وکار و مشاوره مدیریت.', color:'#B68BF1', manager:'سارا محمدی', title:'مدیر استراتژی و توسعه کسب‌وکار', groups:[['مشاوره و طراحی مدل کسب‌وکار','طراحی مدل درآمدی، ارزش پیشنهادی و نقشه ورود به بازار'],['تحقیقات بازار و توسعه فروش','تحلیل رقبا، فرصت‌یابی، قیف فروش و توسعه مشتری'],['برنامه‌ریزی و توسعه سازمان','برنامه استراتژیک، OKR و بهبود ساختار سازمانی']] },
  { code:'PRD', name:'مدیریت محصول و تجربه کاربری', description:'تبدیل نیاز کسب‌وکار به محصول دیجیتال از طریق تحقیق، تحلیل، طراحی تجربه و اولویت‌بندی.', color:'#56D6DF', manager:'امیرحسین نادری', title:'مدیر محصول و تجربه کاربری', groups:[['مدیریت محصول','استراتژی محصول، نقشه راه، بک‌لاگ و اولویت‌بندی'],['تحلیل کسب‌وکار و سیستم','نیازمندی‌ها، فرایندها، مستندسازی و تحلیل سیستم'],['تحقیق UX و طراحی تجربه','تحقیقات کاربر، معماری اطلاعات و تست کاربردپذیری']] },
  { code:'DSN', name:'طراحی گرافیک و هویت برند', description:'خلق هویت بصری منسجم و طراحی دارایی‌های گرافیکی، رابط کاربری و محتوای بصری.', color:'#F1D06D', manager:'نگار شریفی', title:'مدیر طراحی و هویت برند', groups:[['هویت بصری و برندینگ','لوگو، راهنمای برند، سیستم هویت و دارایی‌های برند'],['طراحی UI و سیستم طراحی','رابط کاربری، کامپوننت‌ها، پروتوتایپ و Design System'],['گرافیک تبلیغاتی و ارائه','کمپین‌های گرافیکی، شبکه اجتماعی، کاتالوگ و ارائه']] },
  { code:'VID', name:'تولید و تدوین ویدیو', description:'تولید محتوای ویدیویی از ایده‌پردازی و تصویربرداری تا تدوین، صدا و موشن گرافیک.', color:'#E58CCB', manager:'پارسا کریمی', title:'مدیر تولید ویدیو', groups:[['تولید و تصویربرداری','سناریو، برنامه‌ریزی تولید، فیلم‌برداری و مدیریت لوکیشن'],['تدوین و پس‌تولید','تدوین، اصلاح رنگ، صداگذاری و خروجی پلتفرم‌ها'],['موشن گرافیک و انیمیشن','موشن دوبعدی، تیزر، انیمیشن و جلوه‌های بصری']] },
  { code:'ENG', name:'مهندسی نرم‌افزار', description:'طراحی، توسعه، تست، استقرار و نگهداری وب‌سایت‌ها، اپلیکیشن‌ها و سامانه‌های سازمانی.', color:'#79A7F2', manager:'محمدرضا رحیمی', title:'مدیر مهندسی نرم‌افزار', groups:[['توسعه فرانت‌اند','وب‌اپلیکیشن، رابط واکنش‌گرا و دسترس‌پذیری'],['توسعه بک‌اند و API','معماری سرویس، پایگاه داده، API و یکپارچه‌سازی'],['اپلیکیشن و راهکارهای اختصاصی','اپلیکیشن موبایل، پنل‌های سازمانی و اتوماسیون']] },
  { code:'DAT', name:'داده، هوش مصنوعی و BI', description:'تبدیل داده به تصمیم، ساخت داشبوردهای مدیریتی و پیاده‌سازی راهکارهای هوشمند.', color:'#56D6DF', manager:'الهام موسوی', title:'مدیر داده و هوش مصنوعی', groups:[['مهندسی داده و انبار داده','دریافت، پاک‌سازی، مدل‌سازی و کیفیت داده'],['هوش تجاری و تحلیل داده','داشبورد KPI، تحلیل عملکرد و گزارش مدیریتی'],['هوش مصنوعی و اتوماسیون','مدل‌های هوشمند، دستیارها و گردش‌کار خودکار']] },
  { code:'MKT', name:'بازاریابی دیجیتال و رشد', description:'جذب مخاطب، افزایش فروش و رشد قابل‌اندازه‌گیری از طریق کانال‌های دیجیتال.', color:'#78DBA9', manager:'آتنا جعفری', title:'مدیر بازاریابی دیجیتال', groups:[['SEO و بازاریابی عملکردی','سئو تکنیکال، تبلیغات، بهینه‌سازی تبدیل و ROAS'],['شبکه‌های اجتماعی و جامعه','مدیریت شبکه‌ها، تقویم انتشار و تعامل مخاطب'],['CRM و اتوماسیون بازاریابی','سفر مشتری، کمپین ایمیلی، سگمنت و حفظ مشتری']] },
  { code:'CNT', name:'محتوا و ارتباطات', description:'تدوین استراتژی محتوا، پیام برند، محتوای متنی و ارتباطات رسانه‌ای.', color:'#E8A86A', manager:'مهدی سلیمانی', title:'مدیر محتوا و ارتباطات', groups:[['استراتژی محتوا','تقویم محتوایی، خوشه موضوعی و برنامه انتشار'],['کپی‌رایتینگ و تولید متن','متن تبلیغاتی، صفحات وب، سناریو و محتوای محصول'],['روابط عمومی و ارتباطات','روابط رسانه‌ای، اطلاع‌رسانی و مدیریت پیام برند']] },
  { code:'FIN', name:'مالی، حسابداری و تدارکات', description:'مدیریت مالی شرکت و پروژه‌ها، حسابداری، بودجه، حقوق و دستمزد و خرید.', color:'#F1D06D', manager:'مریم احمدی', title:'مدیر مالی و حسابداری', groups:[['حسابداری و گزارشگری مالی','ثبت اسناد، دفتر کل، صورت‌های مالی و بستن حساب‌ها'],['بودجه و کنترل پروژه','بودجه‌بندی، بهای تمام‌شده، جریان نقد و سودآوری'],['حقوق و دستمزد و پرداخت‌ها','حقوق، بیمه، پرداخت پیمانکاران و مطالبات']] },
  { code:'OPS', name:'عملیات، PMO و موفقیت مشتری', description:'تحویل منظم خدمات، مدیریت پروژه، کنترل کیفیت و حفظ رضایت مشتریان.', color:'#79A7F2', manager:'رضا بهرامی', title:'مدیر عملیات و PMO', groups:[['مدیریت پروژه و PMO','برنامه‌ریزی منابع، زمان‌بندی، ریسک و گزارش پروژه'],['تضمین کیفیت و فرایندها','QA، بازبینی تحویل، استانداردها و بهبود مستمر'],['موفقیت مشتری و پشتیبانی','آن‌بوردینگ، پشتیبانی، رضایت و تمدید قرارداد']] },
  { code:'PEO', name:'منابع انسانی، حقوقی و اداری', description:'جذب و توسعه سرمایه انسانی، قراردادها، انطباق حقوقی و خدمات اداری.', color:'#B68BF1', manager:'شادی اکبری', title:'مدیر منابع انسانی و امور اداری', groups:[['جذب و توسعه منابع انسانی','استخدام، ارزیابی، آموزش و مسیر شغلی'],['حقوقی و قراردادها','قرارداد مشتری و همکار، محرمانگی و بررسی حقوقی'],['اداری و خدمات سازمانی','تدارکات، دارایی‌ها، سفر و امور اداری']] },
  { code:'ITS', name:'فناوری اطلاعات و امنیت', description:'زیرساخت ابری، DevOps، شبکه، امنیت اطلاعات و تداوم سرویس.', color:'#56D6DF', manager:'آرمان توکلی', title:'مدیر زیرساخت و امنیت اطلاعات', groups:[['زیرساخت ابری و DevOps','Cloud، CI/CD، مانیتورینگ و پشتیبان‌گیری'],['امنیت اطلاعات و حریم خصوصی','امنیت برنامه، کنترل دسترسی و مدیریت آسیب‌پذیری'],['شبکه و پشتیبانی فناوری','شبکه، تجهیزات، مدیریت دارایی IT و پشتیبانی داخلی']] }
];

const firstNames = ['علی','مریم','رضا','نگین','محمد','الهه','امیر','سحر','حسین','نازنین','پارسا','مهسا','آرمان','آیدا','عرفان','یگانه','اشکان','سمیه','شایان','ترانه','کیان','رها','پوریا','غزل','مانی','آوا','سپهر','یلدا','سامان','هستی'];
const lastNames = ['رضایی','احمدی','کریمی','موسوی','جعفری','حسینی','رحیمی','قاسمی','صادقی','محمدی','شریفی','اکبری','مرادی','سلیمانی','بهرامی','توکلی','نادری','یوسفی','کاظمی','حیدری','عباسی','رستمی','نوری','قربانی'];
const makeName = i => `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`;
const jobTitles = {
  'مشاوره و طراحی مدل کسب‌وکار':['مشاور ارشد کسب‌وکار','تحلیلگر مدل درآمدی'],
  'تحقیقات بازار و توسعه فروش':['تحلیلگر بازار','کارشناس توسعه کسب‌وکار'],
  'برنامه‌ریزی و توسعه سازمان':['کارشناس برنامه‌ریزی استراتژیک','تحلیلگر عملکرد سازمان'],
  'مدیریت محصول':['مدیر محصول','کارشناس محصول'],
  'تحلیل کسب‌وکار و سیستم':['تحلیلگر کسب‌وکار','مستندساز فرایند'],
  'تحقیق UX و طراحی تجربه':['پژوهشگر تجربه کاربری','طراح تجربه کاربری'],
  'هویت بصری و برندینگ':['طراح هویت بصری','استراتژیست برند'],
  'طراحی UI و سیستم طراحی':['طراح رابط کاربری','طراح سیستم طراحی'],
  'گرافیک تبلیغاتی و ارائه':['گرافیست تبلیغاتی','طراح ارائه و کاتالوگ'],
  'تولید و تصویربرداری':['تهیه‌کننده محتوا','فیلم‌بردار'],
  'تدوین و پس‌تولید':['ادیتور ویدیویی','تدوینگر و اصلاح‌گر رنگ'],
  'موشن گرافیک و انیمیشن':['موشن دیزاینر','انیماتور دوبعدی'],
  'توسعه فرانت‌اند':['توسعه‌دهنده فرانت‌اند','مهندس رابط کاربری'],
  'توسعه بک‌اند و API':['توسعه‌دهنده بک‌اند','مهندس نرم‌افزار'],
  'اپلیکیشن و راهکارهای اختصاصی':['توسعه‌دهنده موبایل','مهندس راهکارهای اختصاصی'],
  'مهندسی داده و انبار داده':['مهندس داده','متخصص ETL'],
  'هوش تجاری و تحلیل داده':['تحلیلگر BI','تحلیلگر داده'],
  'هوش مصنوعی و اتوماسیون':['مهندس یادگیری ماشین','متخصص اتوماسیون هوشمند'],
  'SEO و بازاریابی عملکردی':['کارشناس SEO','متخصص تبلیغات دیجیتال'],
  'شبکه‌های اجتماعی و جامعه':['مدیر شبکه‌های اجتماعی','کارشناس جامعه مخاطبان'],
  'CRM و اتوماسیون بازاریابی':['کارشناس CRM','متخصص اتوماسیون بازاریابی'],
  'استراتژی محتوا':['استراتژیست محتوا','سردبیر محتوا'],
  'کپی‌رایتینگ و تولید متن':['کپی‌رایتر','نویسنده محتوای دیجیتال'],
  'روابط عمومی و ارتباطات':['کارشناس روابط عمومی','کارشناس ارتباطات برند'],
  'حسابداری و گزارشگری مالی':['حسابدار ارشد','کارشناس حسابداری'],
  'بودجه و کنترل پروژه':['تحلیلگر مالی','کارشناس کنترل بودجه'],
  'حقوق و دستمزد و پرداخت‌ها':['کارشناس حقوق و دستمزد','کارشناس پرداخت و بیمه'],
  'مدیریت پروژه و PMO':['مدیر پروژه','کارشناس PMO'],
  'تضمین کیفیت و فرایندها':['کارشناس تضمین کیفیت','تحلیلگر فرایند'],
  'موفقیت مشتری و پشتیبانی':['مدیر موفقیت مشتری','کارشناس پشتیبانی'],
  'جذب و توسعه منابع انسانی':['کارشناس جذب','کارشناس توسعه منابع انسانی'],
  'حقوقی و قراردادها':['کارشناس حقوقی','کارشناس قراردادها'],
  'اداری و خدمات سازمانی':['کارشناس اداری','کارشناس تدارکات'],
  'زیرساخت ابری و DevOps':['مهندس DevOps','مهندس زیرساخت ابری'],
  'امنیت اطلاعات و حریم خصوصی':['تحلیلگر امنیت','کارشناس امنیت اطلاعات'],
  'شبکه و پشتیبانی فناوری':['کارشناس شبکه','کارشناس پشتیبانی IT']
};

// Reset only the demo database. The regular production/default database is never touched by this command.
db.exec(`
  PRAGMA foreign_keys=OFF;
  BEGIN;
  DELETE FROM sessions; DELETE FROM feedback; DELETE FROM activity; DELETE FROM audit;
  DELETE FROM reminders; DELETE FROM alerts; DELETE FROM source_values; DELETE FROM sources;
  DELETE FROM kpi_approvals; DELETE FROM measurements; DELETE FROM tasks;
  DELETE FROM projects; DELETE FROM goals; DELETE FROM kpis;
  DELETE FROM org_units; DELETE FROM users; DELETE FROM orgs;
  COMMIT;
  PRAGMA foreign_keys=ON;
`);

const orgId = Number(db.prepare('INSERT INTO orgs(name) VALUES(?)').run(orgName).lastInsertRowid);
const ownerId = api.newUser(db, orgId, { name:'آرش نادری', email:EMAIL, password:PASS, job_title:'بنیان‌گذار و مدیرعامل' }, 'owner', null);
const owner = db.prepare('SELECT * FROM users WHERE id=?').get(ownerId);
const unitInsert = db.prepare(`INSERT INTO org_units(org_id,parent_id,type,name,code,description,color,status,sort_order,created_at)
  VALUES(?,?,?,?,?,?,?,'active',?,?)`);
const userIds = [];
const deptRows = [];
let employeeIndex = 0;

for (let d = 0; d < departments.length; d++) {
  const def = departments[d];
  const departmentId = Number(unitInsert.run(orgId,null,'department',def.name,def.code,def.description,def.color,d+1,Date.now()).lastInsertRowid);
  const managerId = api.newUser(db,orgId,{name:def.manager,email:`dept${String(d+1).padStart(2,'0')}@demo.local`,password:PASS,job_title:def.title,org_unit_id:departmentId},'manager',ownerId);
  const groups = [];
  for (let g = 0; g < def.groups.length; g++) {
    const [groupName, description] = def.groups[g];
    const groupId = Number(unitInsert.run(orgId,departmentId,'workgroup',groupName,`${def.code}-0${g+1}`,description,def.color,g+1,Date.now()).lastInsertRowid);
    groups.push({ id:groupId, name:groupName, description });
  }
  deptRows.push({ ...def, id:departmentId, managerId, groups });
}

const groupsFlat = deptRows.flatMap((department, departmentIndex) => department.groups.map((group, groupIndex) => ({...group,department,departmentIndex,groupIndex})));
const squadMap = new Map();
// Add a deeper specialty layer to selected teams to demonstrate nested units, not only a flat two-level chart.
for (const group of groupsFlat) {
  if (group.name === 'توسعه فرانت‌اند') {
    const ids = ['توسعه وب واکنش‌گرا','دسترس‌پذیری و Design QA'];
    const created = ids.map((name,i)=>Number(unitInsert.run(orgId,group.id,'squad',name,`FE-0${i+1}`,`زیرگروه تخصصی ${name}`,group.department.color,i+1,Date.now()).lastInsertRowid));
    squadMap.set(group.id,created);
  }
  if (group.name === 'تدوین و پس‌تولید') {
    const ids = ['تدوین تبلیغاتی','مستند و محتوای بلند'];
    const created = ids.map((name,i)=>Number(unitInsert.run(orgId,group.id,'squad',name,`POST-0${i+1}`,`زیرگروه تخصصی ${name}`,group.department.color,i+1,Date.now()).lastInsertRowid));
    squadMap.set(group.id,created);
  }
  if (group.name === 'SEO و بازاریابی عملکردی') {
    const ids = ['جست‌وجوی ارگانیک','کمپین‌های پولی'];
    const created = ids.map((name,i)=>Number(unitInsert.run(orgId,group.id,'squad',name,`GROW-0${i+1}`,`زیرگروه تخصصی ${name}`,group.department.color,i+1,Date.now()).lastInsertRowid));
    squadMap.set(group.id,created);
  }
}

const insertActivity = db.prepare('INSERT INTO activity(org_id,user_id,user,text,at) VALUES(?,?,?,?,?)');
const insertFeedback = db.prepare('INSERT INTO feedback(org_id,from_user_id,to_user_id,kpi_id,body,created_at) VALUES(?,?,?,?,?,?)');
const groupPeople = [];
for (const group of groupsFlat) {
  const managerId = group.department.managerId;
  const titles = jobTitles[group.name] || ['کارشناس تخصصی','متخصص اجرایی'];
  const members = [];
  for (let m = 0; m < 3; m++) {
    const name = m === 0 ? makeName(employeeIndex + 15) : makeName(employeeIndex + 15 + m * 31 + group.groupIndex);
    const email = `member${String(employeeIndex+1).padStart(3,'0')}@demo.local`;
    const title = m === 0 ? `سرپرست ${group.name}` : titles[(m-1) % titles.length];
    let assignedUnit = group.id;
    const squads = squadMap.get(group.id);
    if (m > 0 && squads?.length) assignedUnit = squads[(m-1) % squads.length];
    const userId = api.newUser(db,orgId,{name,email,password:PASS,job_title:title,org_unit_id:assignedUnit},'employee',managerId);
    userIds.push(userId);
    if (assignedUnit !== group.id) db.prepare('UPDATE org_units SET lead_user_id=? WHERE id=?').run(userId,assignedUnit);
    members.push({id:userId,name,email,job_title:title,org_unit_id:assignedUnit,manager_id:managerId});
    employeeIndex++;
  }
  db.prepare('UPDATE org_units SET lead_user_id=? WHERE id=?').run(members[0].id,group.id);
  groupPeople.push({ ...group, members });
}

const allPeople = [owner, ...deptRows.map(department => db.prepare('SELECT * FROM users WHERE id=?').get(department.managerId)), ...groupPeople.flatMap(group => group.members.map(member => db.prepare('SELECT * FROM users WHERE id=?').get(member.id)))];
const add = (table, data) => {
  const cols = Object.keys(data);
  const result = db.prepare(`INSERT INTO ${table}(org_id,${cols.join(',')}) VALUES(?${',?'.repeat(cols.length)})`).run(orgId,...cols.map(key=>data[key]));
  return Number(result.lastInsertRowid);
};

const goalTemplates = [
  ['افزایش کیفیت تجربه مشتری','بهبود شاخص‌های رضایت و کاهش اصطکاک در مسیر خدمت‌رسانی'],
  ['افزایش سودآوری پروژه‌ها','کنترل هزینه، بهبود نرخ تبدیل و افزایش حاشیه سود'],
  ['تحویل قابل پیش‌بینی خدمات','کاهش دوباره‌کاری و افزایش تحویل به‌موقع'],
  ['توسعه سبد خدمات دیجیتال','ساخت قابلیت‌های جدید و افزایش ارزش پیشنهادی']
];
const goals = [];
for (let d=0; d<deptRows.length; d++) {
  for (let g=0; g<2; g++) {
    const ownerIdForGoal = groupPeople.find(group=>group.department.id===deptRows[d].id)?.members[0]?.id || deptRows[d].managerId;
    goals.push(add('goals',{title:`${goalTemplates[(d+g)%goalTemplates.length][0]} · ${deptRows[d].name.split('،')[0]}`,due:iso(45+(d*9)+(g*35)),owner_id:ownerIdForGoal}));
  }
}

const projectTemplates = [
  ['راه‌اندازی وب‌سایت و هویت دیجیتال','active'],['طراحی و توسعه پنل مشتریان','active'],['پیاده‌سازی داشبورد مدیریتی','planned'],
  ['کمپین جذب و رشد بازار','active'],['تولید محتوای ویدیویی برند','planned'],['بازطراحی تجربه کاربری محصول','active'],
  ['استقرار CRM و اتوماسیون','planned'],['سامان‌دهی مالی پروژه‌ها','active'],['بهبود زیرساخت و امنیت سرویس','planned'],
  ['تدوین استراتژی ورود به بازار','done'],['سامانه پشتیبانی و تیکتینگ','active'],['مستندسازی فرایندهای سازمانی','planned'],
  ['توسعه اپلیکیشن موبایل','active'],['بهینه‌سازی SEO و محتوا','active'],['استقرار CI/CD و پایش سرویس','done'],
  ['تحلیل داده و طراحی KPI','active'],['تولید کمپین ویدیو و موشن','planned'],['بهینه‌سازی قرارداد و خرید','done']
];
const projects = projectTemplates.map(([title,state],i)=>add('projects',{title,due:iso([-40,24,55,18,70,38,92,16,65,-15,33,78,82,42,-25,27,62,-8][i]),state,owner_id:deptRows[i%deptRows.length].managerId}));

const kpiTemplates = [
  [
    ['نرخ تبدیل فرصت به قرارداد','توسعه کسب‌وکار','٪',24,'up',16,22,'درصد فرصت‌های واجد شرایط که به قرارداد تبدیل می‌شوند.',1.2],
    ['دقت پیش‌بینی درآمد','برنامه‌ریزی','٪',90,'up',72,86,'نزدیکی پیش‌بینی درآمد به عملکرد واقعی دوره.',1],
    ['تعداد فرصت‌های واجد شرایط','فروش','فرصت',35,'up',18,31,'فرصت‌هایی که از مرحله ارزیابی اولیه عبور کرده‌اند.',.8]
  ],
  [
    ['تحویل قابلیت‌های برنامه‌ریزی‌شده','محصول','٪',90,'up',61,84,'نسبت قابلیت‌های تحویل‌شده به نقشه راه مصوب.',1.2],
    ['رضایت از تجربه کاربری','UX','امتیاز',4.5,'up',3.6,4.2,'میانگین امتیاز تست‌های کاربردپذیری و بازخورد کاربران.',1],
    ['زمان چرخه تصمیم محصول','محصول','روز',8,'down',15,9,'میانگین زمان از ثبت مسئله تا تصمیم محصول.',.8]
  ],
  [
    ['تأیید طرح در دور اول','طراحی','٪',85,'up',62,79,'درصد طرح‌هایی که بدون بازطراحی عمده تأیید می‌شوند.',1],
    ['تحویل دارایی‌های بصری به‌موقع','طراحی','٪',95,'up',70,91,'سهم خروجی‌های بصری تحویل‌شده در موعد توافق‌شده.',1.1],
    ['یکپارچگی سیستم طراحی','طراحی محصول','٪',90,'up',58,82,'پوشش کامپوننت‌های استاندارد در محصولات فعال.',.9]
  ],
  [
    ['تحویل ویدیو در موعد','تولید محتوا','٪',92,'up',63,86,'سهم پروژه‌های ویدیویی تحویل‌شده طبق زمان‌بندی.',1.1],
    ['میانگین زمان تدوین','تدوین','روز',5,'down',9,5.8,'زمان متوسط از دریافت راش تا نسخه قابل بازبینی.',1],
    ['نرخ تکمیل مشاهده ویدیو','ویدیو','٪',55,'up',34,48,'درصد مخاطبانی که بخش عمده ویدیو را مشاهده می‌کنند.',.8]
  ],
  [
    ['استقرار موفق نسخه','مهندسی','٪',98,'up',88,96,'نسبت استقرارهای بدون بازگشت یا خطای بحرانی.',1.2],
    ['زمان رفع خطای بحرانی','مهندسی','ساعت',6,'down',15,7.5,'میانگین زمان بازیابی خطاهای سطح بحرانی.',1.1],
    ['تغییرات بدون خطای پس از انتشار','مهندسی','٪',95,'up',80,91,'سهم انتشارهایی که نیازمند Hotfix نبوده‌اند.',1]
  ],
  [
    ['تازگی داده داشبوردها','داده','٪',98,'up',84,96,'نسبت منابع داده‌ای که در زمان مقرر به‌روزرسانی می‌شوند.',1.1],
    ['دقت خروجی مدل تحلیلی','هوش مصنوعی','٪',90,'up',72,87,'کیفیت مدل بر اساس مجموعه داده اعتبارسنجی.',1],
    ['فرایندهای خودکارشده','اتوماسیون','فرایند',18,'up',6,14,'تعداد فرایندهای عملیاتی که خودکارسازی شده‌اند.',.8]
  ],
  [
    ['بازده هزینه تبلیغات','بازاریابی','برابر',4.2,'up',2.1,3.8,'درآمد منتسب به کمپین نسبت به هزینه تبلیغات.',1.2],
    ['رشد ورودی ارگانیک','SEO','٪',25,'up',8,20,'رشد ترافیک ارگانیک نسبت به دوره مبنا.',1],
    ['هزینه جذب مشتری','رشد','هزار تومان',450,'down',760,510,'میانگین هزینه جذب هر مشتری جدید.',1.1]
  ],
  [
    ['انتشار محتوای برنامه‌ریزی‌شده','محتوا','٪',95,'up',68,89,'درصد محتوای منتشرشده نسبت به تقویم مصوب.',.9],
    ['تعامل محتوای منتشرشده','محتوا','٪',6,'up',2.8,5.1,'نرخ تعامل مخاطب با محتوای کانال‌های اصلی.',1],
    ['زمان آماده‌سازی محتوای کلیدی','محتوا','روز',4,'down',8,5,'زمان متوسط از بریف تا انتشار محتوای کلیدی.',.8]
  ],
  [
    ['بستن حساب‌های ماهانه','مالی','روز',5,'down',9,5.8,'تعداد روز کاری لازم برای بستن حساب‌های ماهانه.',1.2],
    ['انحراف هزینه از بودجه','کنترل مالی','٪',5,'down',14,6.5,'فاصله هزینه واقعی با بودجه مصوب پروژه.',1.1],
    ['صحت ثبت اسناد مالی','حسابداری','٪',99,'up',92,98,'نسبت اسناد ثبت‌شده بدون اصلاح یا مغایرت.',1]
  ],
  [
    ['تحویل پروژه در موعد','عملیات','٪',90,'up',65,84,'نسبت پروژه‌های تحویل‌شده در تاریخ تعهد.',1.2],
    ['رضایت مشتری پس از تحویل','موفقیت مشتری','امتیاز',4.6,'up',3.7,4.3,'امتیاز رضایت مشتری پس از تحویل خدمت.',1.1],
    ['زمان پاسخ اولیه پشتیبانی','پشتیبانی','ساعت',2,'down',6.5,2.8,'زمان میانگین تا اولین پاسخ به درخواست پشتیبانی.',.9]
  ],
  [
    ['زمان جذب نیروی متخصص','منابع انسانی','روز',28,'down',45,32,'میانگین روزهای کاری از تأیید نیاز تا پذیرش پیشنهاد.',1],
    ['تکمیل برنامه آن‌بوردینگ','منابع انسانی','٪',95,'up',70,90,'درصد تکمیل مراحل شروع به کار نیروهای جدید.',.9],
    ['پوشش قراردادهای معتبر','حقوقی','٪',100,'up',82,98,'درصد قراردادهای فعال که مستند و بازبینی شده‌اند.',1]
  ],
  [
    ['دسترس‌پذیری زیرساخت','فناوری اطلاعات','٪',99.9,'up',98.9,99.7,'درصد زمان در دسترس بودن سرویس‌های حیاتی.',1.2],
    ['رفع آسیب‌پذیری بحرانی','امنیت','روز',3,'down',11,4,'زمان متوسط رفع آسیب‌پذیری‌های با شدت بحرانی.',1.1],
    ['موفقیت اجرای نسخه پشتیبان','زیرساخت','٪',99,'up',91,98,'نسبت اجرای موفق عملیات پشتیبان‌گیری برنامه‌ریزی‌شده.',1]
  ]
];

const kpiIds = [];
for (let d=0; d<deptRows.length; d++) {
  const department = deptRows[d];
  const members = groupPeople.filter(group=>group.department.id===department.id).flatMap(group=>group.members);
  const assignedGoalIds = goals.slice(d*2,d*2+2);
  for (let k=0; k<kpiTemplates[d].length; k++) {
    const [title,category,unit,target,direction,from,to,description,weight] = kpiTemplates[d][k];
    const assigned = members[(d*2+k*7)%members.length];
    const goalId = assignedGoalIds[k%assignedGoalIds.length];
    const kpiId = add('kpis',{title,category,unit,target,direction,warn:80,start:iso(-350),due:iso(90),owner_id:assigned.id,goal_id:goalId,description,weight});
    kpiIds.push(kpiId);
    for (let month=0; month<12; month++) {
      const trend = from + (to-from)*month/11;
      const wave = Math.sin((month+1)*(d+2)*.57+k)*Math.abs(to-from)*.10;
      const seasonal = Math.cos((month+2)*.42+d)*Math.abs(to-from)*.035;
      let value = trend + wave + seasonal;
      if (direction === 'down') value = Math.max(0.1,value);
      db.prepare('INSERT INTO measurements(kpi_id,date,value) VALUES(?,?,?)').run(kpiId,iso(-335+month*30),Number(value.toFixed(2)));
    }
  }
}

const taskTitles = [
  'بررسی نیازمندی و تهیه بریف اجرایی','تدوین برنامه اقدام و زمان‌بندی','بازبینی کیفیت خروجی و ثبت اصلاحات',
  'هماهنگی با ذی‌نفعان و ثبت تصمیم‌ها','ارائه گزارش پیشرفت به مدیر پروژه','تحلیل ریسک و پیشنهاد اقدام اصلاحی',
  'مستندسازی نتیجه و انتقال دانش','اندازه‌گیری اثر خروجی و ثبت شاخص'
];
const priorities = ['high','mid','low'];
const statuses = ['done','doing','todo','done','todo','doing','done','todo'];
let taskCounter=0;
for (let i=0; i<kpiIds.length; i++) {
  const kpiId=kpiIds[i];
  const kpi=db.prepare('SELECT * FROM kpis WHERE id=?').get(kpiId);
  const department=deptRows.find(dep=>dep.id===db.prepare('SELECT org_unit_id FROM users WHERE id=?').get(kpi.owner_id).org_unit_id) || deptRows.find(dep=>dep.id===Number(db.prepare('SELECT parent_id FROM org_units WHERE id=(SELECT org_unit_id FROM users WHERE id=?)').get(kpi.owner_id)?.parent_id));
  const departmentIndex=department ? deptRows.indexOf(department) : i%deptRows.length;
  const peerGroup=groupPeople.filter(group=>group.department.id===deptRows[departmentIndex].id);
  const members=peerGroup.flatMap(group=>group.members);
  for (let t=0;t<5;t++) {
    const member=members[(i+t*3)%members.length];
    const dueOffset=[-24,-5,4,16,35,52,68,82][(i+t*2)%8];
    add('tasks',{title:`${taskTitles[(i+t)%taskTitles.length]} · ${kpi.title}`,due:iso(dueOffset),priority:priorities[(i+t)%priorities.length],status:statuses[(i+t*2)%statuses.length],owner_id:member.id,goal_id:kpi.goal_id,kpi_id:kpiId,project_id:projects[(i*3+t+departmentIndex)%projects.length]});
    taskCounter++;
  }
}

// Populate a varied project portfolio with dates, owners and real task links.
for (let i=0;i<projects.length;i++) {
  const project=db.prepare('SELECT * FROM projects WHERE id=?').get(projects[i]);
  const manager=deptRows[i%deptRows.length].managerId;
  db.prepare('UPDATE projects SET owner_id=? WHERE id=?').run(manager,project.id);
}

const feedbackSamples = [
  'تحلیل و مستندسازی خروجی بسیار دقیق بود؛ همین الگو را در تحویل بعدی هم حفظ کنیم.',
  'برای مرحله بعد، تخمین زمان و ریسک‌های وابسته را زودتر با تیم پروژه هماهنگ کن.',
  'کیفیت اجرا بهتر شده است. لطفاً شواهد و داده‌های قبل و بعد را در گزارش ثبت کن.',
  'در جلسه بازبینی، پیشنهاد بهبود فرایندت مطرح و برای آزمایش انتخاب شد.',
  'لطفاً قبل از تحویل نهایی، چک‌لیست کیفیت و تأیید ذی‌نفع را کامل کن.'
];
for (let i=0;i<36;i++) {
  const group=groupPeople[i%groupPeople.length];
  const recipient=group.members[1+(i%2)];
  const managerId=group.department.managerId;
  insertFeedback.run(orgId,managerId,recipient.id,kpiIds[(i*5)%kpiIds.length],feedbackSamples[i%feedbackSamples.length],Date.now()-i*864e5*2);
}

for (let i=0;i<72;i++) {
  const person=allPeople[(i*7)%allPeople.length];
  const activityTexts = ['گزارش عملکرد ماهانه را ثبت کرد','وظیفه‌ی مرتبط با پروژه را به‌روزرسانی کرد','بازبینی شاخص دوره‌ای را انجام داد','نتیجه جلسه هماهنگی را ثبت کرد','مستندات تحویل را تکمیل کرد','برنامه اقدام اصلاحی را به‌روزرسانی کرد'];
  insertActivity.run(orgId,person.id,person.name,activityTexts[i%activityTexts.length],Date.now()-i*3600e3*5);
}

// Add realistic executive and departmental source records for the data-integration views.
const source = db.prepare('INSERT INTO sources(org_id,name,type,config,status,last_sync) VALUES(?,?,?,?,?,?)');
source.run(orgId,'سامانه مالی RedTriangle','finance','{"connector":"demo-ledger","scope":"projects"}','active',Date.now()-3600e3*4);
source.run(orgId,'سامانه مدیریت پروژه','project','{"connector":"demo-pmo","scope":"delivery"}','active',Date.now()-3600e3*2);
source.run(orgId,'تحلیل وب و کمپین‌ها','analytics','{"connector":"demo-analytics","scope":"growth"}','active',Date.now()-3600e3*1);

const unitCounts = db.prepare('SELECT type,COUNT(*) AS n FROM org_units WHERE org_id=? GROUP BY type').all(orgId);
const userCount = db.prepare('SELECT COUNT(*) AS n FROM users WHERE org_id=?').get(orgId).n;
const kpiCount = db.prepare('SELECT COUNT(*) AS n FROM kpis WHERE org_id=?').get(orgId).n;
const taskCount = db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE org_id=?').get(orgId).n;
console.log(`Demo ready: ${orgName} | ${userCount} users | ${kpiCount} KPIs | ${taskCount} tasks | ${unitCounts.map(x=>`${x.type}:${x.n}`).join(', ')}`);
console.log(`Owner login: ${EMAIL} / ${PASS} | All demo users use ${PASS}`);
db.close();
