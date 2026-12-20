// Demo data, loaded once on first visit. Delete or edit it, or call localDB.reset() in the console.
async function seedIfEmpty(){
 if(!localDB.isEmpty())return;
 const c=n=>localDB.collection(n),d=86400000,now=Date.now();
 const P=[['upvc-25','UPVC pipe 25mm','UPVC','25mm',18500,10,500,'within 2 days'],['upvc-50','UPVC pipe 50mm','UPVC','50mm',52000,10,300,'within 2 days'],
  ['cpvc-20','CPVC pipe 20mm','CPVC (SDR11)','20mm',24000,8,400,'within 3 days'],['swr-110','SWR pipe 110mm','SWR','110mm',61000,12,150,'within 4 days'],
  ['tap-12','Tap fitting elbow','Tap fitting','1/2"',4500,5,0,'after restock'],['agri-63','Agriculture pipe 63mm','Agriculture','63mm',38000,10,250,'within 3 days'],
  ['elec-25','Electrical conduit 25mm','Electrical','25mm',9000,10,600,'next day'],['sink-40','Sink pipe 40mm','Sink','40mm',12000,8,200,'within 2 days']];
 const pr={},nm={};
 for(const p of P){pr[p[0]]=Math.round(p[4]*(1-p[5]/100)*1.18);nm[p[0]]=p[1];
  await c('products').doc(p[0]).set({name:p[1],cat:p[2],size:p[3],mrp:p[4],disc:p[5],gst:18,stock:p[6],dispatch:p[7],active:true})}
 const V=[['vendor1','pipe@101','Sharma Plumbing Traders','9876500001','Vijay Nagar, Indore',true],['vendor2','pipe@102','Patel Hardware','9876500002','Palasia, Indore',true],['vendor3','pipe@103','Jain Agro Supplies','9876500003','Dewas Road, Ujjain',false]];
 for(const v of V)await c('vendors').doc(v[0]).set({name:v[2],phone:v[3],addr:v[4],hash:await sha(v[0]+':'+v[1]),active:true,verified:v[5]});
 const stages=['placed','confirmed','dispatched','delivered'];
 const order=async(id,vid,vn,ls,st,pay,ref,days)=>{const lines=ls.map(([i,q])=>({id:i,name:nm[i],qty:q,unit:pr[i]})),k=stages.indexOf(st);
  await c('orders').doc(id).set({vendorId:vid,vendor:vn,lines,total:lines.reduce((a,l)=>a+l.qty*l.unit,0),status:st,pay,payRef:ref,log:stages.slice(0,k+1).map((s,j)=>({s,ts:now-(days-j)*d})),ts:now-days*d})};
 await order('ord-1001','vendor1','Sharma Plumbing Traders',[['upvc-25',40],['cpvc-20',20]],'placed','unpaid','',1);
 await order('ord-1002','vendor1','Sharma Plumbing Traders',[['swr-110',10]],'dispatched','paid','UPI4821937',3);
 await order('ord-1003','vendor2','Patel Hardware',[['agri-63',25],['elec-25',50]],'confirmed','submitted','UPI7731045',2);
 await order('ord-1004','vendor2','Patel Hardware',[['sink-40',30]],'delivered','paid','UPI1190322',7);
 await c('settings').doc('shop').set({name:'Soyamate Pipes Wholesale',phone:'9876500000',upi:'soyamate@upi'});
 await c('notices').doc('n1').set({title:'New stock: CPVC and SWR pipes',text:'Fresh CPVC 20mm and SWR 110mm stock has arrived. Order now for dispatch within 3 days.',ts:now-d});
 await c('notices').doc('n2').set({title:'Festival offer',text:'Extra discount on UPVC pipes for orders above 100 pieces. Chat with us for a quote.',ts:now-2*d});
 await c('requests').doc('r1').set({vendorId:'vendor1',vendor:'Sharma Plumbing Traders',pid:'tap-12',pname:'Tap fitting elbow',expected:'',ts:now-d});
 await c('messages').doc('m1').set({vendorId:'vendor1',from:'vendor',text:'Please share availability and dispatch date.',item:{pid:'tap-12',name:'Tap fitting elbow',qty:200},ts:now-d});
 await c('messages').doc('m2').set({vendorId:'vendor1',from:'admin',text:'Restock expected next week, will confirm the date.',ts:now-d+3600000});
}
