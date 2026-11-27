const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
const s=fs.readFileSync(__dirname+'/server.js','utf8');
const src=s.slice(s.indexOf('const publishToLinkedin'),s.indexOf('const publishToTiktok'));
const mk=(axios)=>new Function('axios','console',src+';return publishToLinkedin;')(axios,{error(){}});
const acct={access_token:'T',account_id:'U'};
const img=JSON.stringify([{type:'image',url:'https://x/y.png'}]);
function ax(fail){const calls=[];return{calls,post:async(u,b)=>{calls.push(['post',u,b]);if(/registerUpload/.test(u)){if(fail==='reg')throw new Error('reg');return{data:{value:{asset:'urn:li:digitalmediaAsset:A',uploadMechanism:{'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest':{uploadUrl:'https://up/u'}}}}}}return{data:{id:'urn:li:share:1'}}},get:async(u)=>{calls.push(['get',u]);return{data:Buffer.from('png'),headers:{'content-type':'image/png'}}},put:async(u,d)=>{calls.push(['put',u]);if(fail==='put')throw new Error('put');return{}}}}
test('image post: register, fetch, upload, share with IMAGE and asset',async()=>{const a=ax();const r=await mk(a)({content:'hi',media:img},acct);
 assert.deepStrictEqual(a.calls.map(c=>c[0]),['post','get','put','post']);const last=a.calls[3][2];assert.strictEqual(last.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,'IMAGE');assert.strictEqual(last.specificContent['com.linkedin.ugc.ShareContent'].media[0].media,'urn:li:digitalmediaAsset:A');assert.strictEqual(r.with_image,true);assert.strictEqual(r.success,true)});
test('no media: single text post',async()=>{const a=ax();await mk(a)({content:'hi',media:'[]'},acct);assert.strictEqual(a.calls.length,1);assert.strictEqual(a.calls[0][2].specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,'NONE')});
test('upload failure falls back to one text post',async()=>{for(const f of['reg','put']){const a=ax(f);const r=await mk(a)({content:'hi',media:img},acct);assert.strictEqual(r.success,true);const posts=a.calls.filter(c=>c[0]==='post'&&/ugcPosts/.test(c[1]));assert.strictEqual(posts.length,1);assert.strictEqual(posts[0][2].specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,'NONE')}});
