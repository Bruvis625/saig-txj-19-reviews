const labels=['差评','中评','好评']
const topics=['漏送了卤蛋','送到已经凉了','酱汁太咸','汤洒了一袋','面条坨了','发现异物','鱼籽很香','分量很足','包装很仔细','面条很筋道']
const neutral=['希望卤蛋单独装','送达时间还行','酱汁偏咸','希望汤和面分开','面条有点软','餐盒普通','鱼籽分量一般','面量有点少','希望加个提手','味道还行']
exports.seed=()=>['今天午餐','这次的外卖','刚收到餐','周末点餐','晚饭'].flatMap((prefix,i)=>
 topics.map((topic,j)=>({t:prefix+'，'+(i===2?neutral[j]:topic),c:i===2?'中评':j<6?'差评':'好评'})))
const sensitive=s=>/\d{5,}|[零〇一二两三四五六七八九幺]{6,}|电话|手机|地址|微信|订单号|@|先生|女士|同学|小姐|师傅您好|联系人|身份证|宿舍|小区|单元|门牌|住址|收件人|[路街巷苑园]\d|[零〇一二两三四五六七八九十百千\d]+(?:栋|号楼|室|座|幢|楼|号|层)/.test(s.normalize('NFKC').replace(/[\s.,，。_·\-]/g,''))
exports.update=({data,confirmed,reset},old)=>{
 if(reset===true)return exports.seed()
 if(!Array.isArray(data)||data.length<old.length||data.length>1000)return null
 for(const [i,x] of data.entries()){
  if(!x||typeof x.t!=='string'||!x.t.trim()||x.t.length>600||/[\d]{6,}|@/.test(x.t)||!labels.includes(x.c))return null
  if(Object.keys(x).some(k=>!['t','c','sent','sentAt','closed','closedAt','draft'].includes(k)))return null
  if('draft' in x&&(typeof x.draft!=='string'||x.draft.length>700||sensitive(x.draft)))return null
  const before=old[i+old.length-data.length]
  if(before&&(x.t!==before.t||before.sent&&before.sent!==x.sent||before.closed&&!x.closed))return null
  if(x.sent!==undefined){
   if(typeof x.sent!=='string'||!x.sent.trim()||x.sent.length>700||sensitive(x.sent))return null
   if(!before?.sent&&(!before||confirmed!==i))return null
   x.sentAt=before.sentAt||Date.now()
   if(x.closed===true)x.closedAt=before.closedAt||Date.now()
   else if('closed' in x||'closedAt' in x)return null
  }else if('sentAt' in x||'closed' in x||'closedAt' in x)return null
 }
 return data
}
