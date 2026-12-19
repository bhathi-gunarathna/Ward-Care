const GROUPS=[
{id:"nurses",name:"Nursing Officers",questions:[
"Nursing staff communicate with patients politely and respectfully.","Nursing staff listen carefully to patients’ needs and concerns.","Nursing staff explain procedures and nursing care clearly.","Important patient information is communicated clearly during handover.","Changes in a patient’s condition are communicated promptly.","Nursing staff communicate effectively with doctors.","Nursing staff cooperate and share information with other ward staff.","Instructions and responsibilities are communicated clearly within the nursing team.","Communication difficulties are addressed appropriately.","Nursing staff maintain privacy and follow communication policies."]},
{id:"patients",name:"Patients",questions:[
"Nursing staff speak to me politely and respectfully.","Nursing staff listen when I explain my needs or concerns.","Nursing staff explain procedures and care in a way I can understand.","Nursing staff give me the information I need about my care.","Nursing staff respond when I ask for help.","Nursing staff respect my privacy and dignity.","I feel comfortable asking nursing staff questions.","Nursing staff explain medicines or treatments when I ask.","Nursing staff check whether I understand the information given.","Overall, I am satisfied with communication from nursing staff."]},
{id:"relatives",name:"Patients’ Relatives",questions:[
"Nursing staff communicate with relatives politely and respectfully.","Nursing staff listen carefully to relatives’ questions and concerns.","Relatives receive appropriate updates in line with consent and policy.","Nursing staff explain ward rules and visiting arrangements clearly.","Nursing staff answer relatives’ questions understandably.","Relatives are guided to the correct person when needed.","Nursing staff explain how relatives can support care when appropriate.","Communication is sensitive when relatives are worried or upset.","Relatives know how to raise a concern or complaint.","Overall, relatives are satisfied with nursing communication."]},
{id:"staff",name:"Other Hospital Staff",questions:[
"Nursing staff communicate professionally and respectfully.","Patient-related information shared is clear and accurate.","Urgent information is communicated promptly.","Nursing staff respond appropriately to requests from other departments.","Requests and instructions from nursing staff are clear.","Nursing staff cooperate effectively with other hospital teams.","Changes in a patient’s condition are shared with appropriate staff.","Communication during referrals, transfers or investigations is effective.","Communication problems are addressed constructively.","Communication supports safe and efficient patient care."]}
];
const KEY="wardCommunicationAssessments_v3";
let assessments=read();
const $=s=>document.querySelector(s);
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function read(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function save(){localStorage.setItem(KEY,JSON.stringify(assessments))}
function showToast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2400)}
function resetWardForm(){
 $("#wardName").value="";
 $("#wardDate").value=new Date().toISOString().slice(0,10);
 $("#assessor").value="";
 renderForm();
}
function go(page){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id===page+"Page"));document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.page===page));$("#pageTitle").textContent=page==="new"?"New Ward Assessment":page==="history"?"Ward Results":"Dashboard";if(page==="dashboard")renderDashboard();if(page==="history")renderHistory();if(window.gsap)gsap.fromTo("#"+page+"Page",{opacity:0,y:8},{opacity:1,y:0,duration:.3})}
function categoryScore(cat){let sum=0,count=0;cat.respondents.forEach(r=>r.answers.forEach(v=>{sum+=v;count++}));return count?(sum/(count*3))*25:0}
function calcAssessment(data){data.categories.forEach(c=>c.score=categoryScore(c));data.total=data.categories.reduce((a,c)=>a+c.score,0);data.percent=data.total;return data}
function renderForm(){
 $("#categoryForms").innerHTML=GROUPS.map(g=>`<section class="category-block" data-category="${g.id}"><div class="category-head"><div><h3>${g.name}</h3><p>Enter feedback from one or more respondents.</p></div><div class="cat-total" id="score-${g.id}">Score: — / 25</div></div><div class="respondents" id="people-${g.id}"></div><button type="button" class="add-person" data-add="${g.id}">＋ Add another ${g.name} respondent</button></section>`).join("");
 GROUPS.forEach(g=>addRespondent(g.id));
}
function addRespondent(id){
 const g=GROUPS.find(x=>x.id===id),holder=$("#people-"+id),idx=holder.children.length;
 const block=document.createElement("div");block.className="respondent";block.dataset.respondent=idx;
 block.innerHTML=`<div class="respondent-head"><b>Respondent ${idx+1}</b><input class="respondent-name" aria-label="Respondent reference" placeholder="Optional respondent code / anonymous label"><button type="button" class="remove-person" ${idx===0?"style='display:none'":""}>Remove respondent</button></div><div class="questions">${g.questions.map((q,i)=>`<div class="q-row"><div class="q-text"><span class="q-num">${String(i+1).padStart(2,"0")}.</span>${q}</div><div class="ratings">${[1,2,3].map(v=>`<label><input type="radio" name="${id}_${idx}_${i}" value="${v}"><span>${v}</span></label>`).join("")}</div></div>`).join("")}</div>`;
 holder.appendChild(block);
 block.querySelector(".remove-person").addEventListener("click",()=>{block.remove();renumber(id)});
 block.querySelectorAll("input[type=radio]").forEach(x=>x.addEventListener("change",()=>previewCategory(id)));
}
function renumber(id){const h=$("#people-"+id);[...h.children].forEach((el,i)=>{el.dataset.respondent=i;el.querySelector(".respondent-head b").textContent=`Respondent ${i+1}`;el.querySelector(".remove-person").style.display=i===0?"none":"";el.querySelectorAll('input[type=radio]').forEach(inp=>{const bits=inp.name.split("_");inp.name=`${id}_${i}_${bits[2]}`})});previewCategory(id)}
function previewCategory(id){const cat=collectCategory(id,false);$("#score-"+id).textContent=cat.respondents.length?`Current: ${cat.score.toFixed(1)} / 25`:"Score: — / 25"}
function collectCategory(id,validate=true){
 const g=GROUPS.find(x=>x.id===id),people=[...$("#people-"+id).children],respondents=[];
 for(let p=0;p<people.length;p++){const el=people[p],answers=[];for(let q=0;q<10;q++){const checked=el.querySelector(`input[name="${id}_${p}_${q}"]:checked`);answers.push(checked?Number(checked.value):0)}
 if(validate&&answers.some(x=>!x))return {error:`${g.name}: Respondent ${p+1} has unanswered questions.`};
 respondents.push({label:el.querySelector(".respondent-name").value.trim()||`Respondent ${p+1}`,answers});
 }
 const cat={id,name:g.name,respondents,score:0};cat.score=categoryScore(cat);return cat;
}
function submit(){
 const ward=$("#wardName").value.trim(),date=$("#wardDate").value;if(!ward||!date){showToast("Please enter the ward name and assessment date.");return}
 const categories=[];for(const g of GROUPS){const c=collectCategory(g.id,true);if(c.error){showToast(c.error);return}categories.push(c)}
 const data=calcAssessment({id:Date.now()+"-"+Math.random().toString(36).slice(2,6),ward,date,assessor:$("#assessor").value.trim(),categories,createdAt:new Date().toISOString()});
 assessments.unshift(data);save();resetWardForm();showResult(data);renderDashboard();renderHistory();
}
function showResult(d){
 $("#modalTitle").textContent=d.ward+" – Final Result";$("#modalMeta").textContent=`Assessment date: ${d.date}${d.assessor?" · Assessor: "+d.assessor:""}`;
 $("#modalTotal").textContent=d.total.toFixed(1);$("#modalPercent").textContent=d.percent.toFixed(1)+"%";
 $("#modalBreakdown").innerHTML=d.categories.map(c=>`<div class="break-row"><span>${safe(c.name)} <small>(${c.respondents.length} respondents)</small></span><strong>${c.score.toFixed(1)} / 25</strong><div class="track"><i style="width:${c.score/25*100}%"></i></div></div>`).join("");
 $("#resultModal").classList.add("open");$("#resultModal").setAttribute("aria-hidden","false");if(window.gsap)gsap.fromTo(".modal",{y:20,opacity:0},{y:0,opacity:1,duration:.25});
}
function renderDashboard(){
 $("#wardCount").textContent=assessments.length;
 $("#dashEmpty").style.display=assessments.length?"none":"block";
 $("#wardDashboard").innerHTML=assessments.map(d=>`<article class="ward-card"><div class="ward-card-head"><div><h3>${safe(d.ward)}</h3><div class="date">${safe(d.date)}${d.assessor?" · "+safe(d.assessor):""}</div></div><div class="ward-total">${d.total.toFixed(1)}<small> / 100</small></div></div><div class="ward-bars">${d.categories.map(c=>`<div><div class="bar-head"><span>${safe(c.name)}</span><span>${c.score.toFixed(1)} / 25</span></div><div class="track"><i style="width:${c.score/25*100}%"></i></div></div>`).join("")}</div><div class="card-foot"><span>${d.categories.reduce((a,c)=>a+c.respondents.length,0)} respondents total</span><button class="text-btn" data-result="${safe(d.id)}">View final result →</button></div></article>`).join("");
 document.querySelectorAll("[data-result]").forEach(b=>b.addEventListener("click",()=>{const d=assessments.find(x=>x.id===b.dataset.result);if(d)showResult(d)}));
 if(window.gsap)gsap.from(".ward-card",{opacity:0,y:12,stagger:.05,duration:.3});
}
function renderHistory(){
 const q=$("#searchWard").value.toLowerCase(),sort=$("#sortWard").value;let list=assessments.filter(d=>d.ward.toLowerCase().includes(q));
 if(sort==="oldest")list.reverse();if(sort==="score")list.sort((a,b)=>b.total-a.total);
 $("#historyList").innerHTML=list.map(d=>`<div class="history-item"><div><h3>${safe(d.ward)}</h3><p>${safe(d.date)} · ${d.categories.map(c=>c.respondents.length).reduce((a,b)=>a+b,0)} respondents</p></div><div class="history-right"><div class="history-score">${d.total.toFixed(1)} <small>/ 100</small></div><button class="text-btn" data-history="${safe(d.id)}">View result →</button></div></div>`).join("");
 $("#historyEmpty").style.display=list.length?"none":"block";
 document.querySelectorAll("[data-history]").forEach(b=>b.addEventListener("click",()=>{const d=assessments.find(x=>x.id===b.dataset.history);if(d)showResult(d)}));
}
function exportCSV(){
 if(!assessments.length){showToast("No ward results to export.");return}
 const rows=[["Ward","Date","Assessor","Nursing Officers /25","Patients /25","Relatives /25","Other Staff /25","Overall /100","Percentage","Total Respondents"]];
 assessments.forEach(d=>rows.push([d.ward,d.date,d.assessor,...d.categories.map(c=>c.score.toFixed(2)),d.total.toFixed(2),d.percent.toFixed(2),d.categories.reduce((a,c)=>a+c.respondents.length,0)]));
 const csv=rows.map(r=>r.map(x=>`"${String(x??"").replace(/"/g,'""')}"`).join(",")).join("\r\n"),blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="ward-assessment-results.csv";a.click();URL.revokeObjectURL(url);
}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
$("#newBtn").addEventListener("click",()=>go("new"));
$("#categoryForms").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(b)addRespondent(b.dataset.add)});
$("#submitWard").addEventListener("click",submit);
$("#closeModal").addEventListener("click",()=>$("#resultModal").classList.remove("open"));
$("#modalDone").addEventListener("click",()=>$("#resultModal").classList.remove("open"));
$("#modalDashboard").addEventListener("click",()=>{$("#resultModal").classList.remove("open");go("dashboard")});
$("#resultModal").addEventListener("click",e=>{if(e.target.id==="resultModal")$("#resultModal").classList.remove("open")});
$("#searchWard").addEventListener("input",renderHistory);$("#sortWard").addEventListener("change",renderHistory);$("#exportBtn").addEventListener("click",exportCSV);
$("#wardDate").value=new Date().toISOString().slice(0,10);
renderForm();renderDashboard();renderHistory();
