/* Shared Archery Calendars / ScoreTool sign-in (27 Dec 2026).
   archerycalendars.com and scoretool.archerycalendars.com use the same Supabase project. On those addresses (https only) the
   Supabase session is kept in a cookie for .archerycalendars.com AND in this site's own localStorage, so signing in on one
   signs in on the other. Everywhere else (github.io, localhost, pull-request previews) this is plain localStorage.
   The session is split into cookie chunks of at most 3000 characters (sb-auth.0, sb-auth.1, ...) with a small sb-auth.meta
   that holds the chunk count and a checksum. Signing out leaves sb-auth.out, so the other site does not bring the old
   session back from its own copy. An existing localStorage session moves into the cookie the first time it is read.
   The same file is in the archery-calendar and scoretool repositories. */
(function(root){
'use strict';
const DOMAIN='archerycalendars.com',PRE='sb-auth.',META=PRE+'meta',OUT=PRE+'out',CHUNK=3000,MAXCHUNKS=5,AGE=400*86400;
const ATTR='; domain=.'+DOMAIN+'; path=/; SameSite=Lax; Secure';
function enabledFor(loc){try{
 const h=String(loc.hostname||'').toLowerCase();
 if(loc.protocol!=='https:')return false;
 if(h!==DOMAIN&&!h.endsWith('.'+DOMAIN))return false;
 if(/^\/pr-preview(\/|$)/.test(String(loc.pathname||'')))return false;
 return true}catch(e){return false}}
function b64e(s){const b=new TextEncoder().encode(s);let bin='';for(let i=0;i<b.length;i+=0x8000)bin+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));
 return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(s){let t=s.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const bin=atob(t),b=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(b)}
function sum(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(36)}
function parse(v){try{const o=JSON.parse(v);return o&&typeof o==='object'?o:null}catch(e){return null}}
function jwt(t){try{const p=String(t||'').split('.');return p.length===3?parse(b64d(p[1])):null}catch(e){return null}}
const uidOf=o=>o?(o.user&&o.user.id)||((jwt(o.access_token)||{}).sub)||'':'';
const expOf=o=>o?(+o.expires_at||+((jwt(o.access_token)||{}).exp)||0):0;

function create(opt){
 opt=opt||{};
 const loc=opt.location||root.location,doc=opt.document||root.document,key=opt.key||'archcal.auth';
 const ls=()=>opt.localStorage||root.localStorage;
 const on=enabledFor(loc);
 const lget=k=>{try{return ls().getItem(k)}catch(e){return null}};
 const lset=(k,v)=>{try{ls().setItem(k,v)}catch(e){}};
 const ldel=k=>{try{ls().removeItem(k)}catch(e){}};
 function jar(){const m={};String(doc.cookie||'').split(';').forEach(p=>{const i=p.indexOf('=');if(i<0)return;const n=p.slice(0,i).trim();if(n.indexOf(PRE)===0)m[n]=p.slice(i+1).trim()});return m}
 const put=(n,v)=>{doc.cookie=n+'='+v+ATTR+'; Max-Age='+AGE};
 const drop=n=>{doc.cookie=n+'='+ATTR+'; Max-Age=0'};
 function clearChunks(from){const m=jar();Object.keys(m).forEach(n=>{const i=n.slice(PRE.length);if(/^\d+$/.test(i)&&+i>=from)drop(n)})}
 function readCookie(){const m=jar(),meta=m[META];if(!meta)return null;
  const [c,h]=meta.split('.');const n=+c;if(!(n>0&&n<=MAXCHUNKS))return null;
  let s='';for(let i=0;i<n;i++){const part=m[PRE+i];if(part==null)return null;s+=part}
  if(sum(s)!==h)return null;
  try{const v=b64d(s);return parse(v)?v:null}catch(e){return null}}
 function writeCookie(v){const s=b64e(v),n=Math.ceil(s.length/CHUNK);
  if(!n||n>MAXCHUNKS){drop(META);clearChunks(0);return false}
  for(let i=0;i<n;i++)put(PRE+i,s.slice(i*CHUNK,(i+1)*CHUNK));
  clearChunks(n);put(META,n+'.'+sum(s));drop(OUT);
  if(readCookie()!==v){drop(META);clearChunks(0);return false}
  return true}
 function signedOut(){return !!jar()[OUT]}
 const api={enabled:on,
  getItem(k){
   if(!on||k!==key)return lget(k);
   try{
    const L=lget(k),C=readCookie();
    if(C){
     if(L&&L!==C){const a=parse(L),b=parse(C);
      /* this site holds a newer refresh of the same account (a cookie write that did not land): keep the newer one */
      if(a&&b&&uidOf(a)&&uidOf(a)===uidOf(b)&&expOf(a)>expOf(b)){writeCookie(L);return L}}
     if(L!==C)lset(k,C);return C}
    if(signedOut()){if(L)ldel(k);return null}
    if(L&&parse(L))writeCookie(L);
    return L}catch(e){return lget(k)}},
  setItem(k,v){lset(k,v);if(on&&k===key){try{writeCookie(String(v))}catch(e){}}},
  removeItem(k){ldel(k);if(on&&k===key){try{drop(META);clearChunks(0);put(OUT,'1')}catch(e){}}},
  signedOut(){try{return on&&signedOut()}catch(e){return false}},
  cookieValue(){try{return on?readCookie():null}catch(e){return null}}
 };
 return api}
const lib={create,enabledFor,jwt,CHUNK};
if(typeof module!=='undefined'&&module.exports)module.exports=lib;
if(root)root.ArchAuthShare=lib;
})(typeof window!=='undefined'?window:null);
