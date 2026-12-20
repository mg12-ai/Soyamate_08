// Tiny local database that mimics the collection/doc API the app uses.
// Data lives in this browser's localStorage and syncs across tabs of the same browser.
(function(){
 const KEY='pipeconnect_db_v1';
 let data={};try{data=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
 const subs={};
 const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
 const snap=n=>({docs:Object.entries(data[n]||{}).map(([id,v])=>({id,data:()=>JSON.parse(JSON.stringify(v))}))});
 const fire=n=>(subs[n]||[]).forEach(cb=>cb(snap(n)));
 window.addEventListener('storage',e=>{if(e.key===KEY){try{data=JSON.parse(e.newValue||'{}')}catch(x){data={}}Object.keys(subs).forEach(fire)}});
 const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 window.localDB={
  collection(n){return{
   onSnapshot(cb){(subs[n]=subs[n]||[]).push(cb);cb(snap(n))},
   async add(d){const id=uid();(data[n]=data[n]||{})[id]=d;save();fire(n);return{id}},
   doc(id){return{
    async set(d){(data[n]=data[n]||{})[id]=d;save();fire(n)},
    async update(d){const c=(data[n]||{})[id];if(!c)throw new Error('Record not found');Object.assign(c,d);save();fire(n)}}}}},
  isEmpty(){return !Object.keys(data.products||{}).length&&!Object.keys(data.vendors||{}).length},
  reset(){data={};save();location.reload()}
 };
})();
