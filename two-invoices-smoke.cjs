const puppeteer = require('puppeteer-core');
(async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:false,defaultViewport:{width:1440,height:1000},args:['--no-sandbox']});
 const page=await browser.newPage(); const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:3000/',{waitUntil:'networkidle2'}); await page.evaluate(()=>localStorage.clear()); await page.reload({waitUntil:'networkidle2'});
 await page.waitForSelector('#setupName'); await page.type('#setupName','Invoice Test Admin'); await page.type('#setupUsername','invoiceadmin'); await page.type('#setupPassword','Invoice@123'); await page.type('#setupConfirmPassword','Invoice@123'); await Promise.all([page.click('button[type="submit"]'),page.waitForFunction(()=>document.body.innerText.includes('Create New Service Invoice'),{timeout:15000})]);

 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('maanWaterServicePricing')||'{}');p.motorcycle=[{serviceId:'bike_full_wash',serviceName:'Bike Full Wash',description:'Bike test service',price:450}];p.suv=[{serviceId:'suv_full_wash',serviceName:'SUV Full Wash',description:'SUV test service',price:900}];localStorage.setItem('maanWaterServicePricing',JSON.stringify(p))});

 async function createInvoice(customer,phone,vehicle,label,price,license){
   await page.reload({waitUntil:'networkidle2'}); await page.waitForSelector('input[placeholder="Enter customer name"]');
   await page.type('input[placeholder="Enter customer name"]',customer); await page.type('input[placeholder="Enter 10-digit phone number"]',phone); await page.type('input[placeholder="Enter license plate"]',license);
   await page.click('div[aria-label="Select vehicle type"]'); await page.waitForSelector('.dropdown-item'); await page.evaluate(v=>{[...document.querySelectorAll('.dropdown-item')].find(e=>e.textContent.includes(v))?.click()},vehicle); await page.waitForFunction(t=>document.body.innerText.includes(t),{timeout:10000},label); await page.click('.service-card'); await page.waitForSelector('.employees-grid input[type="checkbox"]'); await page.click('.employees-grid input[type="checkbox"]');
   await page.type('input[placeholder="Enter total tips amount"]','25'); await new Promise(r=>setTimeout(r,500)); await page.waitForFunction(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Generate Invoice'));return b&&!b.disabled},{timeout:10000});await page.click('.generate-invoice-btn');await page.waitForFunction(()=>document.body.innerText.includes('Invoice'),{timeout:15000});
 }
 await createInvoice('Bike Smoke Customer','9003694428','Motorcycle','Bike Full Wash',450,'BIKE-TEST-1');
 await createInvoice('SUV Smoke Customer','9003694428','SUV','SUV Full Wash',900,'SUV-TEST-1');

 const state=await page.evaluate(()=>{const invoices=JSON.parse(localStorage.getItem('maanWaterServiceInvoices')||'[]');const queue=JSON.parse(localStorage.getItem('googleSheetsSyncQueue')||'[]');return{count:invoices.length,latest:invoices.slice(-2).map(i=>({id:i.id,customer:i.customer?.name,vehicle:i.vehicle?.typeName,total:i.total,license:i.vehicle?.license})),queueCount:queue.length,queueActions:[...new Set(queue.map(q=>q.action))]}});
 console.log(JSON.stringify(state,null,2)); await browser.close();
})().catch(e=>{console.error(e.stack||e);process.exit(1)});