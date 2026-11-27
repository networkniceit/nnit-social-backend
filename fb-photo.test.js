const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
const s=fs.readFileSync(__dirname+'/server.js','utf8');
const src=s.slice(s.indexOf('const publishToFacebook'),s.indexOf('const publishToInstagram'));
function mk(axios){return new Function('axios','console',src+';return publishToFacebook;')(axios,{error(){}});}
const acct={page_access_token:'T',page_id:'P'};
test('image post goes to /photos with caption',async()=>{const calls=[];const f=mk({post:async(u,b)=>{calls.push([u,b]);return{data:{id:'1',post_id:'P_1'}}}});
 const r=await f({content:'hi',media:JSON.stringify([{type:'image',url:'https://x/y.png'}])},acct);
 assert.ok(calls[0][0].endsWith('/P/photos'));assert.strictEqual(calls[0][1].caption,'hi');assert.strictEqual(calls[0][1].url,'https://x/y.png');assert.strictEqual(r.success,true);assert.strictEqual(r.post_id,'P_1');});
test('no media goes to /feed',async()=>{const calls=[];const f=mk({post:async(u,b)=>{calls.push(u);return{data:{id:'2'}}}});await f({content:'hi',media:'[]'},acct);assert.ok(calls[0].endsWith('/P/feed'));});
test('photo failure falls back to text, once',async()=>{const calls=[];const f=mk({post:async(u)=>{calls.push(u);if(u.endsWith('/photos'))throw new Error('bad');return{data:{id:'3'}}}});const r=await f({content:'hi',media:[{type:'image',url:'https://x/y.png'}]},acct);assert.strictEqual(calls.length,2);assert.strictEqual(r.success,true);});
test('http image urls are ignored',async()=>{const calls=[];const f=mk({post:async(u)=>{calls.push(u);return{data:{id:'4'}}}});await f({content:'hi',media:[{type:'image',url:'http://x/y.png'}]},acct);assert.ok(calls[0].endsWith('/feed'));});
