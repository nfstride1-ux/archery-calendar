/* Shared sign-in cookie: chunking, migration, sign-out and fallback. node scripts/authshare_test.js */
const assert=require('assert');const path=require('path');
const lib=require(path.join(__dirname,'..','authshare.js'));
function jar(){const m=new Map(),writes=[];return{m,writes,get cookie(){return[...m].map(([k,v])=>k+'='+v).join('; ')},
 set cookie(s){writes.push(s);const [kv,...attrs]=s.split(';').map(x=>x.trim());const i=kv.indexOf('=');const k=kv.slice(0,i),v=kv.slice(i+1);
  assert(attrs.includes('domain=.archerycalendars.com'));assert(attrs.includes('path=/'));assert(attrs.includes('SameSite=Lax'));assert(attrs.includes('Secure'));
  assert(Buffer.byteLength(kv)<=4096,'cookie too big');
  if(attrs.includes('Max-Age=0'))m.delete(k);else m.set(k,v)}}}
const ls=()=>{const m=new Map();return{m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function session(uid,exp,pad){const tok=b64({alg:'HS256'})+'.'+b64({sub:uid,exp,email:'archer@example.com',pad:'x'.repeat(900)})+'.'+'s'.repeat(43);
 return JSON.stringify({access_token:tok,refresh_token:'r'.repeat(12),token_type:'bearer',expires_in:3600,expires_at:exp,
  user:{id:uid,aud:'authenticated',role:'authenticated',email:'archer@example.com',user_metadata:{full_name:'Zoë Archer ✓',notes:'n'.repeat(pad)},app_metadata:{provider:'email'},identities:[{id:uid,identity_data:{email:'archer@example.com'}}]}})}
const loc=u=>{const x=new URL(u);return{protocol:x.protocol,hostname:x.hostname,pathname:x.pathname}};
const doc=jar(),A=ls(),B=ls();
const cal=lib.create({location:loc('https://archerycalendars.com/'),document:doc,localStorage:A,key:'archcal.auth'});
const st=lib.create({location:loc('https://scoretool.archerycalendars.com/'),document:doc,localStorage:B,key:'scoretool.authshare'});
const big=session('u1',2000000000,3200);assert(big.length>4096,'session is 4KB+');
A.setItem('archcal.auth',big);
assert.strictEqual(cal.getItem('archcal.auth'),big);
assert(doc.m.has('sb-auth.0')&&doc.m.has('sb-auth.1'),'chunked');
for(const [k,v] of doc.m)assert(v.length<=3000,k);
assert.strictEqual(st.getItem('scoretool.authshare'),big);
assert.strictEqual(B.getItem('scoretool.authshare'),big);
const small=session('u1',2000003600,10);
st.setItem('scoretool.authshare',small);
const n=+doc.m.get('sb-auth.meta').split('.')[0];assert(!doc.m.has('sb-auth.'+n),'stale chunk removed');
assert.strictEqual(cal.getItem('archcal.auth'),small);assert.strictEqual(A.getItem('archcal.auth'),small);
cal.setItem('archcal.auth-code-verifier','"v"');assert.strictEqual(cal.getItem('archcal.auth-code-verifier'),'"v"');assert.strictEqual(cal.cookieValue(),small);
cal.removeItem('archcal.auth');
assert(![...doc.m.keys()].some(k=>/^sb-auth\.\d+$/.test(k)));
assert.strictEqual(st.getItem('scoretool.authshare'),null);assert.strictEqual(B.getItem('scoretool.authshare'),null);
st.setItem('scoretool.authshare',big);assert(!doc.m.has('sb-auth.out'));assert.strictEqual(cal.getItem('archcal.auth'),big);
doc.m.delete('sb-auth.1');assert.strictEqual(cal.cookieValue(),null);assert.strictEqual(cal.getItem('archcal.auth'),big);assert.strictEqual(cal.cookieValue(),big);
for(const u of['https://nfstride1-ux.github.io/scoretool-lab/pr/1/','http://localhost:8000/','https://evilarcherycalendars.com/','https://archerycalendars.com/pr-preview/pr-94/','http://archerycalendars.com/']){
 const d=jar(),L=ls(),s=lib.create({location:loc(u),document:d,localStorage:L,key:'k'});assert(!s.enabled,u);s.setItem('k',big);assert.strictEqual(s.getItem('k'),big);s.removeItem('k');assert.strictEqual(d.writes.length,0,u)}
console.log('PASS authshare: '+big.length+'-byte session round-trips in '+Math.ceil(Buffer.from(big).toString('base64url').length/3000)+' chunks; migration, sign-out and fallback OK');
