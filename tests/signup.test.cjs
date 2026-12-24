const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('assets/signup.js','utf8');
function setup(contextResponse) {
 const buttons=['myself','gift-for-family'].map(choice=>({disabled:false, picked:false, getAttribute(){return choice;},classList:{add(){}} ,addEventListener(type,fn){this.click=fn;}}));
 const form={hidden:false,elements:{email:{value:'test@example.invalid',focus(){}},website:{value:''}},querySelector(){return {disabled:false};},addEventListener(type,fn){this.submit=fn;}};
 const msg={textContent:'',className:''},thanks={hidden:true},intentThanks={hidden:true,textContent:''};
 const intent={hidden:true,querySelectorAll(){return buttons;}};
 const elements={'lsc-signup-form':form,'lsc-signup-msg':msg,'lsc-signup-thanks':thanks,'lsc-intent':intent,'lsc-intent-thanks':intentThanks};
 const calls=[];
 const fetch=(url,opts)=>{calls.push({url,payload:JSON.parse(opts.body)});return Promise.resolve(url.endsWith('/subscribe')?{ok:true,status:200,json:async()=>({ok:true,token:'mock-token'})}:contextResponse);};
 vm.runInNewContext(source,{document:{getElementById:id=>elements[id],referrer:'https://example.org/path?secret=hidden'},location:{origin:'https://story.chuckstable.com',pathname:'/story',href:'https://story.chuckstable.com/story?secret=hidden'},window:{lscAttribution:{}},fetch,URL,Object,JSON});
 return {form,msg,thanks,intent,intentThanks,buttons,calls};
}
const flush=async()=>{for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve));};
test('successful signup sends sanitized URLs and reveals intent',async()=>{
 const x=setup({ok:true,json:async()=>({ok:true})});x.form.submit({preventDefault(){}});await flush();
 assert.equal(x.thanks.hidden,false);assert.equal(x.intent.hidden,false);
 assert.equal(x.calls[0].payload.page_url,'https://story.chuckstable.com/story');
 assert.equal(x.calls[0].payload.referrer,'https://example.org');
});
test('intent success only appears after confirmed response',async()=>{
 const x=setup({ok:true,json:async()=>({ok:true})});x.form.submit({preventDefault(){}});await flush();x.buttons[0].click();await flush();
 assert.equal(x.intentThanks.textContent,'Thanks, that helps!');
 assert.equal(x.calls[1].payload.intent_choice,'myself');
});
test('intent API rejection permits retry',async()=>{
 const x=setup({ok:false,status:500,json:async()=>({ok:false})});x.form.submit({preventDefault(){}});await flush();x.buttons[0].click();await flush();
 assert.match(x.intentThanks.textContent,/wasn't saved/);assert.equal(x.buttons[0].disabled,false);
});
test('intent logical rejection permits retry',async()=>{
 const x=setup({ok:true,json:async()=>({ok:false})});x.form.submit({preventDefault(){}});await flush();x.buttons[0].click();await flush();
 assert.match(x.intentThanks.textContent,/wasn't saved/);assert.equal(x.buttons[0].disabled,false);
});
