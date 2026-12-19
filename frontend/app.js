const $=id=>document.getElementById(id),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let timer
function say(v){$('note').textContent=v;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}

let data=[],revision=0,saving=0,dirty=false,queue=Promise.resolve()
function fail(e){
 dirty=true
 $('state').textContent='未保存 · '+e.message
 $('state').classList.add('warn')
 say('请保留当前输入，刷新后重试。')
}
async function init(){
 try{
  const r=await fetch('api/state')
  if(!r.ok)throw Error('读取失败')
  const result=await r.json()
  data=result.data;revision=result.rev
  render()
  document.querySelector('main').inert=false
  $('state').textContent='独立演示 · '+(revision?'已保存':'模拟数据')
 }catch(e){fail(e)}
}
async function put(payload){
 const r=await fetch('api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev:revision,...payload})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'保存失败')
 revision=result.rev
 $('state').textContent='独立演示 · 已保存'
 return result
}
window.addEventListener('beforeunload',e=>{if(saving||dirty){e.preventDefault();e.returnValue=true}})

function save(redraw=true,extra={}){
 if(redraw)render()
 const snapshot=structuredClone(data)
 saving++
 $('state').textContent='正在保存…'
 queue=queue.then(()=>{
  if(!dirty)return put({data:snapshot,...extra})
 }).catch(fail).finally(()=>saving--)
 return queue
}
function resetDemo(){
 if(confirm('仅恢复本账号模拟数据，清除当前修改？')){
  data=seed()
  selected=0;$('reviewQuery').value='';$('filter').selectedIndex=$('stageFilter').selectedIndex=0;$('pending').checked=false
  save(true,{reset:true})
 }
}
const topics=[
['漏|少送|少了','漏送了卤蛋','打包前逐项对照小票复核，劳烦通过订单售后告知缺少的菜品'],
['凉|冷|慢|迟','送到已经凉了','核对出餐和骑手交接时间，并检查保温包装'],
['咸|淡|油腻|太辣','酱汁太咸','和后厨复核调味用量，下次也可以备注口味偏好'],
['洒|破|撒','汤洒了一袋','试装检查封口，汤面分开打包'],
['硬|坨|烂','面条坨了','检查煮面时间和装盒方式'],
['卫生|异物|头发|虫|变质|发霉|过期','发现异物','请值班负责人立即检查相关食材与操作区域，也请通过平台售后联系我们'],
['鱼籽','鱼籽很香','把鱼籽和酱汁的搭配意见带给师傅'],
['分量|份量','分量很足','复核每份面和配菜的份量'],
['包装','包装很仔细','和打包同事分享这条反馈'],
['面|味道','面条很筋道','请后厨关注面条口感和酱料搭配']]
function risk(t){return /食物中毒|拉肚子|腹泻|呕吐|不舒服|没有煮熟|没煮熟|没熟|未熟|变质|吃出|过期|发霉|蟑螂|有虫|头发|异物|馊了/.test(t.replace(/(?:没有|未发现|没有发现)(?:异物|头发|变质|虫子)/g,''))}
function maskReview(t){
 return t.normalize('NFKC').replace(/\d(?:[\s.-]*\d){5,}/g,'[号码已隐藏]').replace(/[\w.-]+@[\w.-]+\.\w+/g,'[邮箱已隐藏]').replace(/(?:地址|微信号?|联系电话|收件人)[:：]?\s*[^，。；,\n]+/g,'[隐私已隐藏]')
}
function classify(t){
 t=t.replace(/(?:没有|未发现|没有发现)(?:异物|漏送|变质|头发|虫子|洒漏)/g,'').replace(/不(?:是|太)?很?好吃/g,'难吃').replace(/不难吃/g,'还行')
 if(risk(t)||/不新鲜|不够新鲜|太硬|太软|太油|太甜|太贵|漏光|漏完|凉透|不会再|不再来|难吃|等了.{1,6}(?:小时|钟头)|等了(?:[3-9]\d|[三四五六七八九]十).{0,2}分钟/.test(t))return '差评'
 const stars=t.match(/^([1-5])\s*星/)
 const sentiment=basic(t.replace(/^([1-5])\s*星/,''))
 if(sentiment==='差评'||stars&&stars[1]<=2)return '差评'
 if(stars&&stars[1]==3)return '中评'
 if(/值得再来|下次再来|再来一碗|物超所值|物美价廉/.test(t))return '好评'
 return stars&&stars[1]>=4&&!/一般|不过|偏|希望|还行/.test(t)?'好评':sentiment
}
function basic(t){
 if(/虫子|有虫|蟑螂|变质|发霉|异物|吃出头发|食物中毒|馊了|过期/.test(t)&&!/没有(?:虫子|异物|变质)|未发现异物/.test(t))return '差评'
 let m=t.match(/^([1-5])\s*星/);if(m)return m[1]<=2?'差评':m[1]==3?'中评':'好评'
if(/酱汁太咸|(?:等了?|迟到|迟了|超时|晚了).{0,3}(?:小时|钟头)|(?:不能|没法|无法|不敢|难以)吃|吃不了|差劲|没熟|送错|漏了|没收到|不推荐|不[好满新]|难吃|失望|差评|太慢|没送|糟糕|恶心|少送|少了|太辣|太咸|异物|卫生差|头发|漏送|洒了|凉了|坨了|破损|不行|再也不/.test(t))return '差评'
if(/一般|还行|但是|不过|普通|偏|有点|希望/.test(t))return '中评'
return /鲜美|很鲜|够鲜|鲜香|用心|严实|周到|准时|热乎|好喝|够味|分量足|新鲜|好评|喜欢|很好|不错|好吃|满意|很香|赞|很足|仔细|筋道|好评|很快|回购|美味|棒/.test(t)?'好评':'中评'}
function seed(){
 const neutral=['希望卤蛋单独装','送达时间还行','酱汁偏咸','希望汤和面分开','面条有点软','餐盒普通','鱼籽分量一般','面量有点少','希望加个提手','味道还行']
 return ['今天午餐','这次的外卖','刚收到餐','周末点餐','晚饭'].flatMap((a,i)=>topics.map((x,j)=>{
  const t=a+'，'+(i===2?neutral[j]:x[1])
  return {t,c:classify(t)}
 }))
}
let selected=0
function pick(){selected=data.findIndex(matches);render()}
function matches(x){return x.t.includes($('reviewQuery').value.trim())&&[true,x.sent&&!x.closed,x.closed,risk(x.t),x.draft&&!x.sent][$('stageFilter').selectedIndex]&&($('filter').value==='全部'||$('filter').value===x.c)&&(!$('pending').checked||!x.sent)}
function priority(){
 const next=data.findIndex(x=>!x.sent&&risk(x.t))
 const i=next<0?data.findIndex(x=>!x.sent&&x.c==='差评'):next
 if(i<0)return say('没有待处理的差评')
 $('reviewQuery').value='';$('filter').selectedIndex=$('stageFilter').selectedIndex=0
 $('pending').checked=true;selected=i;render();$('edit').scrollIntoView({block:'nearest'})
}
function add(){let items=$('text').value.split('\n').map(t=>t.trim()).filter(Boolean).map(t=>({t:maskReview(t),c:classify(t)}));if(!items.length)return say('请输入评价');if(items.some(x=>x.t.length>600||x.t.includes('@'))||items.length+data.length>1000)return say('请去除邮箱，每条不超过 600 字，总计不超过 1000 条')
items.sort((a,b)=>Number(risk(b.t))-Number(risk(a.t))||Number(b.c==='差评')-Number(a.c==='差评'));$('pending').checked=false;data.unshift(...items);$('text').value='';$('reviewQuery').value='';$('stageFilter').selectedIndex=$('filter').selectedIndex=0;selected=0;save();let n=items.filter(x=>x.c==='差评').length;say(n?'⚠ 新增 '+n+' 条差评，请优先处理':'已读入 '+items.length+' 条评价')}
function privateInfo(v){const normalized=v.normalize('NFKC').replace(/[\s.,，。_·\-]/g,'')
return /\d{5,}|[零〇一二两三四五六七八九幺]{6,}|电话|手机|地址|微信|订单号|@|先生|女士|同学|小姐|师傅您好|联系人|身份证|宿舍|小区|单元|门牌|住址|收件人|[路街巷苑园]\d|[零〇一二两三四五六七八九十百千\d]+(?:栋|号楼|室|座|幢|楼|号|层)/.test(normalized)}
function send(){const v=$('draft').value.trim()
if(!v||privateInfo(v))return say('请检查空白或疑似个人信息')
if(confirm('已检查内容不含个人信息，确认在沙盒发送？')){data[selected].sent=v;data[selected].sentAt=Date.now();save(true,{confirmed:selected}).then(()=>{if(!dirty)say('已模拟发送，未连接外卖平台')})}}
function render(){
 const open=data.filter(x=>!x.sent&&x.c==='差评')
 const urgent=open.filter(x=>risk(x.t)).length
 $('priority').hidden=!open.length
 $('priority').textContent=(urgent?'食安优先 '+urgent+' 条':'待处理差评 '+open.length+' 条')+'　查看下一条 →'

$('counts').innerHTML=['差评','中评','好评'].map(c=>'<div><small>'+c+' · 待回复</small><b class="number">'+data.filter(x=>x.c===c&&!x.sent).length+'</b></div>').join('')
$('matched').textContent=data.filter(matches).length+' 条'
$('list').innerHTML=data.map((x,i)=>matches(x)?'<button style="text-align:left" class="'+(selected===i?'selected':'')+'" onclick="selected='+i+';render();showEditor()"><small class="'+(x.c==='差评'&&!x.sent?'warn':'')+'">'+x.c+' / '+(x.sent?(x.closed?'已解决':'待跟进'):'待回复')+'</small><br>'+esc(x.t.slice(0,52))+'</button>':'').join('')||'暂无评价'
let x=data[selected];if(!x||!matches(x))return $('edit').textContent='请选择评价'
let topic=topics.find(a=>new RegExp(a[0]).test(x.t)),reply=x.c==='好评'?'谢谢您喜欢这顿面！'+(topic?'关于「'+['配餐','配送','调味','汤品','面条','卫生','鱼籽','份量','包装','口感'][topics.indexOf(topic)]+'」的肯定，我们会转告同事。':'期待下次再为您下厨。'):(x.c==='差评'?'很抱歉这餐让您失望了。':'谢谢您的建议。')+'我们会'+(topic?.[2]||'和当班同事核对出餐情况，欢迎在平台补充细节')+'。'
if(x.c==='好评'){
 if(/鱼籽|鱼子/.test(x.t))reply='谢谢您喜欢这碗鱼籽炸酱面！您对鱼籽和酱香的肯定，我们会带给熬酱的师傅。'
 else if(/包装|严实|打包/.test(x.t))reply='谢谢您特意夸了包装。餐品能稳稳当当地送到，我们也很开心！'
 else if(/汤|鲜美|鲜香/.test(x.t))reply='谢谢您喜欢这碗汤的鲜味，我们会把您的反馈带给灶台上的师傅。'
 else if(/准时|很快/.test(x.t))reply='谢谢您的反馈，很高兴这份餐点及时送到了。祝您用餐愉快！'
}
if(x.c==='差评'){
 if(/漏送|少送|没送|没收到|漏了/.test(x.t))reply='抱歉让您少收到餐品了。请从原订单发起售后，方便我们核对打包小票和缺少的餐品。'
 else if(/凉了|凉透|冷了/.test(x.t))reply='抱歉，面送到时已经凉了。我们会核对这单的出餐和取餐时间，检查保温包装。'
 else if(/坨了|太软/.test(x.t))reply='抱歉，面条的口感没做好。我们会复核煮面和装盒时间，检查汤、酱和面是否分开包装。'
}
if(risk(x.t))reply='很抱歉出现这样的情况。请通过订单售后联系我们，我们会立即通知店主核查食材和制作记录，并跟进处理。'
 $('edit').innerHTML=(risk(x.t)?'<p class="warn">优先处理 · 请立即通知店主并核查食品情况</p>':'')+'<h2>评价 #'+(data.length-selected)+'</h2><p>'+esc(x.t)+'</p><hr>'+(x.sent?'<b>已模拟发送</b> <small>'+(x.sentAt?new Date(x.sentAt).toLocaleString():'')+(x.closedAt?' · 解决于 '+new Date(x.closedAt).toLocaleString():'')+'</small><p>'+esc(x.sent)+'</p>'+(x.closed?'已解决':'<button onclick="data[selected].closed=true;data[selected].closedAt=Date.now();save()">标为已解决</button>'):'<label>分类修正　<select onchange="data[selected].c=this.value;save()">'+['差评','中评','好评'].map(c=>'<option '+(x.c===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label><p>回复草稿</p><textarea id="draft" rows="5" maxlength="700" oninput="draftChanged(this.value)">'+esc(x.draft??reply)+'</textarea><small>请核对措辞并删除姓名、地址等隐私。草稿自动保存，确认前不会发送。</small><p><button class="primary" onclick="send()">店主审核并模拟发送</button></p>')}


function showEditor(){if(matchMedia('(max-width:760px)').matches)$('edit').scrollIntoView({block:'start'})}
function draftChanged(value){
 if(privateInfo(value))return say('疑似含隐私信息，本次输入未保存')
 data[selected].draft=value
 save(false)
}
init()
