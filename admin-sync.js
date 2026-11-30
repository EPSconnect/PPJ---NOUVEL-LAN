/* Secure remote teacher dashboard. Existing local admin is bypassed. */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const classes=["6e1","6e2","5e1","5e2","4e1","4e2","3e1","3e2"];
let role="student",jwt=null,school=null;
const label=document.createElement("label");
label.id="neSecureEmailLabel";label.hidden=true;label.textContent="Adresse e-mail enseignant Supabase";
const email=document.createElement("input");email.type="email";email.autocomplete="username";email.placeholder="Adresse e-mail";label.append(email);
$("gatePassword").parentNode.before(label);
$("gateAdult").addEventListener("click",()=>{role="adult";label.hidden=false},true);
$("gateStudent").addEventListener("click",()=>{role="student";label.hidden=true},true);
const panel=document.createElement("section");panel.id="neRemotePanel";panel.className="screen panel";panel.style.cssText="display:none;max-width:1050px;margin:20px auto;padding:24px;background:#19344e;color:white;border-radius:20px";
document.body.append(panel);
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
async function refresh(){
 if(!jwt)throw Error("Connexion enseignant requise");
 panel.replaceChildren(node("h2","Récoltes synchronisées — "+$("gateSchool").selectedOptions[0].textContent),node("p","Chargement des données depuis Supabase…"));
 const results=await Promise.all(classes.map(cls=>window.NouvelElanSync.teacherReports(school,cls,jwt)));
 panel.replaceChildren(node("h2","Récoltes synchronisées — "+$("gateSchool").selectedOptions[0].textContent));
 const back=node("button","Déconnexion");back.onclick=()=>{jwt=null;panel.style.display="none";$("platformGate").classList.remove("gateHidden")};panel.append(back);
 const count=results.reduce((n,r)=>n+(r.harvests||[]).length,0);
 panel.append(node("h3",count+" récolte(s) enregistrée(s) sur Supabase"));
 for(let i=0;i<classes.length;i++){
  const cls=classes[i],r=results[i],ses=r.session,harvests=r.harvests||[];
  const section=node("section","");section.style.cssText="margin:18px 0;padding:16px;border:1px solid #6c8499;border-radius:12px";
  section.append(node("h3",cls+" · Session "+ses.session_number+" · "+(ses.is_open?"Ouverte":"Fermée")+" · "+harvests.length+" récolte(s)"));
  const btn=node("button",ses.is_open?"Clôturer la session":(ses.completed_numbers||[]).includes(ses.session_number)?"Préparer la suivante":"Ouvrir la session");
  btn.onclick=async()=>{if(!confirm("Confirmer cette action pour "+cls+" ?"))return;btn.disabled=true;try{await window.NouvelElanSync.teacherSession(school,cls,ses.is_open?"close":(ses.completed_numbers||[]).includes(ses.session_number)?"next":"open",jwt);await refresh()}catch(e){alert("Erreur serveur : "+e.message);btn.disabled=false}};
  section.append(btn);
  for(const h of harvests){
   const details=document.createElement("details");details.style.marginTop="12px";
   const summary=node("summary",h.student_first+" "+h.student_last+" · Récolte "+h.session_number+" · "+new Date(h.created_at).toLocaleString("fr-FR"));details.append(summary);
   const report=node("pre",JSON.stringify({phrases:h.selected,expressions:h.expressions,historique:h.history},null,2));report.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;background:#102537;padding:12px;border-radius:8px";details.append(report);
   const download=node("button","Télécharger le bilan JSON");download.onclick=()=>{const blob=new Blob([JSON.stringify(h,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="recolte-"+cls+"-"+h.id+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};details.append(download);section.append(details);
  }
  panel.append(section);
 }
}
$("gateConnect").addEventListener("click",async ev=>{
 if(role!=="adult")return;
 ev.preventDefault();ev.stopImmediatePropagation();
 school=$("gateSchool").value;
 $("gateError").textContent="Connexion sécurisée en cours…";
 try{
  const result=await window.NouvelElanSync.teacherLogin(school,email.value.trim(),$("gatePassword").value);
  jwt=result.access_token;$("platformGate").classList.add("gateHidden");panel.style.display="block";await refresh();$("gateError").textContent="";
 }catch(e){jwt=null;panel.style.display="none";$("platformGate").classList.remove("gateHidden");$("gateError").textContent="Connexion ou chargement impossible : "+e.message}
},true);
for(const id of ["gateUser","gatePassword"]){$(id).addEventListener("keydown",ev=>{if(role==="adult"&&ev.key==="Enter"){ev.preventDefault();ev.stopImmediatePropagation();$("gateConnect").click()}},true)}
})();
