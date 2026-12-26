const demoReports = [
 {type:"bunkers",label:"Bunker construction",title:"Example: publicly reported shelter project",summary:"A placeholder showing how a sourced report will appear. No current event is being asserted.",date:"DEMO ONLY",source:"Source link will appear here after verification."},
 {type:"preparedness",label:"Emergency preparedness",title:"Example: executive discusses disaster readiness",summary:"A placeholder for an attributable public interview, filing or official statement.",date:"DEMO ONLY",source:"Source link will appear here after verification."},
 {type:"infrastructure",label:"Resilient infrastructure",title:"Example: investment in resilient infrastructure",summary:"A placeholder for documented investment in continuity, backup power or disaster resilience.",date:"DEMO ONLY",source:"Source link will appear here after verification."}
];
const reports = document.getElementById("reports");
function render(){
 const f=document.getElementById("filter").value;
 reports.innerHTML="";
 demoReports.filter(r=>f==="all"||r.type===f).forEach(r=>{
  const el=document.createElement("article");el.className="report";
  el.innerHTML=`<span class="kind">${r.label}</span><h3>${r.title}</h3><p>${r.summary}</p><div class="meta">${r.date} · ${r.source}</div>`;
  reports.appendChild(el);
 });
}
document.getElementById("filter").addEventListener("change",render);render();
const enable=document.getElementById("enable"),test=document.getElementById("test"),permission=document.getElementById("permission");
function updatePermission(){
 if(!("Notification" in window)){permission.textContent="This browser does not support notifications.";return;}
 permission.textContent="Notification permission: "+Notification.permission;
 test.disabled=Notification.permission!=="granted";
}
enable.addEventListener("click",async()=>{
 if(!("Notification" in window)){permission.textContent="Notifications are not supported in this browser.";return;}
 const result=await Notification.requestPermission();updatePermission();
 if(result==="granted") permission.textContent="Notifications enabled. Use the test button to check your phone.";
});
test.addEventListener("click",()=>{
 if(Notification.permission==="granted"){
  if("serviceWorker" in navigator){navigator.serviceWorker.ready.then(reg=>reg.showNotification("Billionaire Watch",{body:"Test alert: notifications are working. This is not a news alert.",icon:"icons/icon-192.png"}));}
  else new Notification("Billionaire Watch",{body:"Test alert: notifications are working."});
 }
});
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
updatePermission();