(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const types = {
    members:{label:"Mitglieder",singular:"Mitglied",icon:"♙"},
    staff:{label:"Betreuer",singular:"Betreuerprofil",icon:"♟"},
    guardians:{label:"Eltern",singular:"Erziehungsberechtigte",icon:"⌂"},
    clothing:{label:"Bekleidung",singular:"Bekleidungsstück",icon:"▤"}
  };
  let db=null, profile=null, organizationId=null, activeType="members", selectedId=null, initialized=false, loading=false;
  let records={members:[],staff:[],guardians:[],clothing:[]};
  // Kennzahlen werden erst nach verbindlicher Festlegung des SEVO-Verzeichnisses aktiviert.
  const fieldDirectory={};

  function name(row,type){
    if(type==="members"||type==="guardians") return [row.first_name,row.last_name].filter(Boolean).join(" ")||"Ohne Namen";
    if(type==="staff") return row.display_name||row.username||"Betreuerkonto";
    return [row.item,row.size].filter(Boolean).join(" · ")||"Bekleidungsstück";
  }
  function subtitle(row,type){
    if(type==="members") return row.leave_date?"Ausgeschieden":(row.known_position||row.email||"Mitglied");
    if(type==="guardians") return row.relationship||row.city||"Erziehungsberechtigte";
    if(type==="staff") return row.role||"Betreuerkonto";
    return [row.size,row.status,row.member_name].filter(Boolean).join(" · ")||"Bekleidung";
  }
  function details(row,type){
    if(type==="members") return [["Vorname",row.first_name],["Nachname",row.last_name],["E-Mail",row.email],["Telefon",row.phone],["Geburtsdatum",row.birth_date],["Eintritt",row.join_date],["Funktion",row.known_position],["Spindnummer",row.locker_number],["Hinweise",row.notes]];
    if(type==="guardians") return [["Vorname",row.first_name],["Nachname",row.last_name],["Beziehung",row.relationship],["Telefon",row.phone],["E-Mail",row.email],["Straße",row.street],["PLZ",row.postal_code],["Ort",row.city],["Hinweise",row.notes]];
    if(type==="clothing") return [["Bekleidungsstück",row.item],["Größe",row.size],["Mitglied",row.member_name],["Spindnummer",row.locker_number],["Status",row.status],["QR-Code",row.qr_code]];
    return [["Konto",row.display_name||row.username],["Rolle",row.role],["Funktion",row.function_title],["Aufgabenbereiche",(row.task_areas||[]).join(", ")],["Qualifikationen",(row.qualifications||[]).join(", ")],["Lehrgänge",(row.courses||[]).join(", ")],["Zuständigkeiten",row.responsibilities],["Hinweise",row.notes]];
  }
  function view(){
    return '<div class="page-heading"><div><div class="eyebrow">JF EXPRESS · SCHNELLEINGABE</div><h1>Datensatz auswählen</h1><p>Wähle zuerst den Datensatz aus, den du bearbeiten oder ergänzen möchtest.</p></div></div>'+
      '<section class="qe-typebar" aria-label="Datensatzart">'+Object.entries(types).map(([k,v])=>'<button type="button" class="qe-type '+(k===activeType?"active":"")+'" data-qe-type="'+k+'"><span>'+v.icon+'</span>'+v.label+'</button>').join("")+'</section>'+
      '<div class="qe-layout"><section class="panel qe-list-panel"><div class="panel-header"><h2 id="qeListTitle">Mitglieder</h2><span class="status ready" id="qeCount">Lädt …</span></div><div class="qe-list-toolbar"><input id="qeSearch" type="search" placeholder="Datensatz suchen …" aria-label="Datensatz suchen"><button type="button" class="primary-btn" id="qeNewRecord">＋ Neu</button></div><div class="qe-record-list" id="qeRecordList"><div class="empty-note">Daten werden geladen …</div></div></section>'+
      '<section class="qe-detail-column"><section class="panel"><div class="panel-header"><h2 id="qeSelectedTitle">Kein Datensatz ausgewählt</h2><span class="status planned" id="qeSelectedStatus">Auswahl erforderlich</span></div><div class="panel-body qe-record-detail" id="qeRecordDetail"><div class="empty-note">Wähle links einen Datensatz aus.</div></div></section>'+
      '<section class="panel qe-entry-panel"><div class="panel-header"><h2>Schnelleingabe</h2><span class="panel-mark">＋</span></div><form id="qeEntryForm" class="qe-entry-form"><label>SB <span>Sachbereich</span><input name="sb" id="qeSb" inputmode="numeric" placeholder="z. B. 1" required></label><label>KZ <span>Kennzahl</span><input name="kz" id="qeKz" inputmode="numeric" placeholder="z. B. 12" required></label><label class="qe-data-field">Daten <span>Eingabewert</span><input name="data" id="qeData" placeholder="Wert eingeben …"></label><button type="submit" class="primary-btn" id="qeSubmit">Mit Enter übernehmen</button></form><p class="qe-feedback" id="qeEntryMessage" role="status">Bitte zuerst einen Datensatz auswählen. Die Kennzahlen-Zuordnung wird nach Festlegung des SEVO-Verzeichnisses aktiviert.</p></section></section></div>'+
      '<section class="panel qe-create-panel" id="qeCreatePanel" hidden><div class="panel-header"><h2 id="qeCreateTitle">Neuen Datensatz erstellen</h2><button class="secondary-btn" type="button" id="qeCancelCreate">Schließen</button></div><div class="panel-body" id="qeCreateBody"></div></section>';
  }
  const sevoDirectory=[
    {sb:"1",title:"Mitglieder",items:[["01","Vor- und Nachname"],["02","Nachname"],["03","E-Mail"],["04","Telefon"],["05","Geburtsdatum"],["06","Eintritt"],["07","Austritt"],["08","Funktion"],["09","Spindnummer"],["10","Bemerkung"]]},
    {sb:"2",title:"Erziehungsberechtigte",items:[["01","Vorname"],["02","Nachname"],["03","Beziehung z. Kind"],["04","Telefon"],["05","E-Mail"],["06","Straße und Hausnr."],["07","PLZ"],["08","Ort"],["09","Interne Bemerkung"],["10","Zuordnung z. Kind (mehrfach möglich)"]]},
    {sb:"3",title:"Auszeichnung",items:[["01","Mitglied"],["02","Auszeichnung"],["03","Beschreibung"],["04","Bemerkung"]]},
    {sb:"4",title:"Abwesenheit Betreuer",items:[["01","Betreuer"],["02","Art"],["03","Von"],["04","Bis"],["05","Hinweis"]]},
    {sb:"5",title:"Dienste",items:[["01","Bezeichnung"],["02","Datum"],["03","Beginn"],["04","Ende"],["05","Art (JF-Dienst / Veranstaltung)"],["06","Wiederholung"],["07","Beschreibung"]]},
    {sb:"6",title:"Anwesenheit",items:[["01","Dienst (bleibt bis zur nächsten Auswahl aktiv)"],["02","Mitglied"],["03","Grund"],["04","Bemerkung"]]}
  ];
  let selectedDirectorySb="1";
  let pendingAwardId=null;
  let staffAbsenceDraft={};
  let eventDraft={};
  let attendanceDraft={};
  let activeAttendanceEventId=null;
  const attendanceStorageKey=()=> "jf-express-active-attendance:"+organizationId+":"+profile?.id;
  function directoryView(){
    const current=sevoDirectory.find(item=>item.sb===selectedDirectorySb)||sevoDirectory[0];
    const counts={};
    current.items.forEach(item=>counts[item[0]]=(counts[item[0]]||0)+1);
    return '<div class="page-heading"><div><div class="eyebrow">JF EXPRESS · SEVO</div><h1>Verzeichnis</h1><p>Sachbereiche und Kennzahlen der Schnelleingabeverordnung.</p></div></div>'+
      '<section class="qe-directory-layout"><aside class="panel qe-directory-sidebar"><div class="panel-header"><h2>Sachbereiche</h2><span class="status ready">6 Bereiche</span></div><div class="qe-directory-nav">'+sevoDirectory.map(item=>'<button type="button" class="qe-directory-choice '+(item.sb===selectedDirectorySb?"active":"")+'" data-qe-directory-sb="'+item.sb+'"><span class="qe-directory-number">'+item.sb+'</span><span><strong>'+esc(item.title)+'</strong><small>Sachbereich '+item.sb+'</small></span><span class="qe-record-arrow">›</span></button>').join("")+'</div></aside>'+
      '<section class="panel qe-directory-content"><div class="panel-header"><div><span class="eyebrow">SACHBEREICH '+current.sb+'</span><h2>'+esc(current.title)+'</h2></div><span class="status ready">'+current.items.length+' Kennzahlen</span></div><div class="panel-body"><div class="qe-directory-table"><div class="qe-directory-row qe-directory-head"><span>Kennzahl (KZ)</span><span>Bezeichnung</span><span>Status</span></div>'+current.items.map(item=>'<div class="qe-directory-row"><strong>'+item[0]+'</strong><span>'+esc(item[1])+'</span><span>'+(counts[item[0]]>1?'<span class="qe-duplicate-warning">Doppelte KZ</span>':'<span class="qe-directory-ok">Erfasst</span>')+'</span></div>').join("")+'</div>'+(current.sb==="2"?'<p class="qe-directory-note"></p>':"")+
      (current.sb==="2"?'<p class="qe-directory-note">Bei mehreren Kindern wird die Zuordnung als 10.1, 10.2, 10.3 usw. geführt.</p>':"")+
      (current.sb==="2"?'<p class="qe-directory-note">PLZ und Ort sollen sich gegenseitig ergänzen. Für die automatische Ermittlung ist später eine verlässliche Orts-/PLZ-Datenquelle erforderlich.</p>':"")+
      (current.sb==="5"?'<p class="qe-directory-note">Art: Auswahl zwischen „JF-Dienst“ und „Veranstaltung“.</p>':"")+
      (current.sb==="6"?'<p class="qe-directory-note">Der ausgewählte Dienst bleibt als aktiver Anwesenheitsdienst bestehen, bis ein anderer Dienst ausgewählt wird.</p>':"")+
      '</div></section></section>';
  }
  async function loadRecords(){
    if(!db||loading)return;loading=true;
    const host=$("qeRecordList");if(host)host.innerHTML='<div class="empty-note">Daten werden aus der gemeinsamen JF-Datenbank geladen …</div>';
    try{
      const results=await Promise.all([
        db.from("members").select("id,first_name,last_name,email,phone,birth_date,join_date,leave_date,known_position,locker_number,notes").order("last_name").order("first_name"),
        db.from("jf_guardians").select("id,first_name,last_name,relationship,phone,email,street,postal_code,city,notes").order("last_name"),
        db.from("clothing").select("id,item,size,member_id,locker_number,qr_code,status,members(first_name,last_name)").order("item"),
        db.from("profiles").select("id,display_name,username,role,is_active").eq("organization_id",organizationId).in("role",["admin","leader","jf_wart","jf_stellvertreter","betreuer"]).order("display_name"),
        db.from("jf_staff_profiles").select("id,user_id,function_title,responsibilities,qualifications,courses,task_areas,notes,updated_at"),
        db.from("jf_guardian_members").select("guardian_id,member_id,relationship_label,is_primary")
      ]);
      const required=[["Mitglieder",results[0].error],["Erziehungsberechtigte",results[1].error],["Bekleidung",results[2].error],["Betreuerkonten",results[3].error]].filter(x=>x[1]);
      if(required.length)throw new Error(required.map(x=>x[0]+": "+x[1].message).join(" · "));
      records.members=results[0].data||[];
      records.guardians=(results[1].data||[]).map(g=>({...g,linked_members:(results[5].data||[]).filter(l=>l.guardian_id===g.id).map(l=>{const m=records.members.find(x=>x.id===l.member_id);return {...l,name:m?name(m,"members"):"Unbekanntes Mitglied"};})}));
      records.clothing=(results[2].data||[]).map(c=>({...c,member_name:c.members?[c.members.first_name,c.members.last_name].filter(Boolean).join(" "):""}));
      const staffRows=results[4].error?[]:(results[4].data||[]);
      records.staff=(results[3].data||[]).map(p=>({...p,...(staffRows.find(s=>s.user_id===p.id)||{})}));
      const eventResult=await db.from("events").select("id,title,starts_at,ends_at,calendar_category").eq("organization_id",organizationId).is("cancelled_at",null).order("starts_at",{ascending:false}).limit(150);
      if(eventResult.error)throw eventResult.error;
      records.events=eventResult.data||[];
      activeAttendanceEventId=localStorage.getItem(attendanceStorageKey())||null;
      renderList();renderSelected();
    }catch(error){if(host)host.innerHTML='<div class="empty-note">Daten konnten nicht geladen werden: '+esc(error.message)+'</div>';if($("qeEntryMessage"))$("qeEntryMessage").textContent="Datenbankfehler: "+error.message;}
    finally{loading=false;}
  }
  function renderList(){
    const host=$("qeRecordList");if(!host)return;
    const q=($("qeSearch")?.value||"").trim().toLocaleLowerCase("de"),rows=records[activeType]||[];
    const filtered=rows.filter(r=>{const fields=activeType==="clothing"?[r.item,r.size,r.member_name,r.locker_number]:activeType==="staff"?[r.display_name,r.username,r.role,r.function_title]:[r.first_name,r.last_name,r.email,r.phone];return fields.join(" ").toLocaleLowerCase("de").includes(q);});
    if($("qeCount"))$("qeCount").textContent=filtered.length+" / "+rows.length;
    if($("qeListTitle"))$("qeListTitle").textContent=types[activeType].label;
    host.innerHTML=filtered.length?filtered.map(r=>'<button type="button" class="qe-record '+(String(r.id)===String(selectedId)?"selected":"")+'" data-qe-record="'+esc(r.id)+'"><span class="qe-record-avatar">'+types[activeType].icon+'</span><span class="qe-record-copy"><strong>'+esc(name(r,activeType))+'</strong><small>'+esc(subtitle(r,activeType))+'</small></span><span class="qe-record-arrow">›</span></button>').join(""):'<div class="empty-note">Keine passenden Datensätze gefunden.</div>';
    host.querySelectorAll("[data-qe-record]").forEach(b=>b.addEventListener("click",()=>{selectedId=b.dataset.qeRecord;renderList();renderSelected();}));
  }
  function selected(){return (records[activeType]||[]).find(r=>String(r.id)===String(selectedId))||null;}
  function renderSelected(){
    const r=selected(),host=$("qeRecordDetail");if(!host)return;
    if(!r){$("qeSelectedTitle").textContent="Kein Datensatz ausgewählt";$("qeSelectedStatus").textContent="Auswahl erforderlich";host.innerHTML='<div class="empty-note">Wähle links einen Datensatz aus oder lege einen neuen an.</div>';return;}
    $("qeSelectedTitle").textContent=name(r,activeType);$("qeSelectedStatus").textContent="Bestehender Datensatz";
    const rows=details(r,activeType).filter(x=>x[1]!==null&&x[1]!==undefined&&String(x[1]).trim()!=="");
    host.innerHTML='<div class="qe-selected-meta"><span>'+types[activeType].singular+'</span><span>ID: '+esc(r.id)+'</span></div><div class="qe-data-table"><div class="qe-data-row qe-data-header"><span>Information</span><span>Vorhandener Wert</span></div>'+rows.map(x=>'<div class="qe-data-row"><span>'+esc(x[0])+'</span><span>'+esc(Array.isArray(x[1])?x[1].join(", "):x[1])+'</span></div>').join("")+'</div>'+
      (activeType==="guardians"&&r.linked_members?.length?'<p class="qe-linked-members"><strong>Zugeordnete Mitglieder:</strong> '+r.linked_members.map(x=>esc(x.name)).join(", ")+'</p>':"");
  }
  function createForm(){
    const panel=$("qeCreatePanel"),body=$("qeCreateBody");if(!panel||!body)return;
    let title="",html="";
    if(activeType==="members"){
      title="Neues Mitglied anlegen";
      html='<form id="qeCreateForm" class="qe-create-form"><label>Vorname<input name="first_name" required maxlength="120"></label><label>Nachname<input name="last_name" required maxlength="120"></label><label>E-Mail<input name="email" type="email" maxlength="254"></label><label>Telefon<input name="phone" type="tel" maxlength="80"></label><label>Geburtsdatum<input name="birth_date" type="date"></label><label>Eintrittsdatum<input name="join_date" type="date"></label><label>Funktion<input name="known_position" maxlength="120"></label><label>Spindnummer<input name="locker_number" maxlength="80"></label><label class="qe-wide">Hinweise<textarea name="notes" rows="2"></textarea></label><div class="qe-wide"><button class="primary-btn" type="submit">Mitglied anlegen</button><p class="qe-feedback" id="qeCreateMessage" role="status"></p></div></form>';
    }else if(activeType==="guardians"){
      title="Erziehungsberechtigte anlegen";
      html='<form id="qeCreateForm" class="qe-create-form"><label>Vorname<input name="first_name" required maxlength="120"></label><label>Nachname<input name="last_name" required maxlength="120"></label><label>Beziehung<input name="relationship" maxlength="100"></label><label>Telefon<input name="phone" type="tel" maxlength="80"></label><label>E-Mail<input name="email" type="email" maxlength="254"></label><label>Straße<input name="street" maxlength="180"></label><label>PLZ<input name="postal_code" maxlength="20"></label><label>Ort<input name="city" maxlength="120"></label><label class="qe-wide">Zugehöriges Mitglied<select name="member_id"><option value="">Noch nicht zuordnen</option>'+records.members.map(m=>'<option value="'+esc(m.id)+'">'+esc(name(m,"members"))+'</option>').join("")+'</select></label><label class="qe-wide">Hinweise<textarea name="notes" rows="2"></textarea></label><div class="qe-wide"><button class="primary-btn" type="submit">Erziehungsberechtigte anlegen</button><p class="qe-feedback" id="qeCreateMessage" role="status"></p></div></form>';
    }else if(activeType==="clothing"){
      title="Bekleidungsstück anlegen";
      html='<form id="qeCreateForm" class="qe-create-form"><label>Bekleidungsstück<input name="item" required maxlength="160"></label><label>Größe<input name="size" maxlength="40"></label><label class="qe-wide">Mitglied<select name="member_id"><option value="">Nicht zugeordnet</option>'+records.members.filter(m=>!m.leave_date).map(m=>'<option value="'+esc(m.id)+'">'+esc(name(m,"members"))+'</option>').join("")+'</select></label><label>Spindnummer<input name="locker_number" maxlength="80"></label><label>Status<select name="status"><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select></label><label class="qe-wide">QR-Code<input name="qr_code" maxlength="160"></label><div class="qe-wide"><button class="primary-btn" type="submit">Bekleidung anlegen</button><p class="qe-feedback" id="qeCreateMessage" role="status"></p></div></form>';
    }else{
      title="Betreuerprofil anlegen";
      const available=records.staff.filter(r=>!r.function_title&&!r.qualifications?.length&&!r.courses?.length&&!r.task_areas?.length);
      html='<form id="qeCreateForm" class="qe-create-form"><label class="qe-wide">Vorhandenes Betreuerkonto<select name="user_id" required><option value="">Konto auswählen …</option>'+available.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.display_name||r.username||r.id)+' · '+esc(r.role)+'</option>').join("")+'</select></label><label>Funktion<input name="function_title" maxlength="160"></label><label>Aufgabenbereiche<input name="task_areas" maxlength="1000"></label><label class="qe-wide">Zuständigkeiten<textarea name="responsibilities" rows="2"></textarea></label><label>Qualifikationen<textarea name="qualifications" rows="3" placeholder="Eine pro Zeile"></textarea></label><label>Lehrgänge<textarea name="courses" rows="3" placeholder="Eine pro Zeile"></textarea></label><label class="qe-wide">Interne Hinweise<textarea name="notes" rows="2"></textarea></label><div class="qe-wide"><button class="primary-btn" type="submit">Betreuerprofil anlegen</button><p class="qe-feedback" id="qeCreateMessage" role="status"></p></div></form>';
    }
    $("qeCreateTitle").textContent=title;body.innerHTML=html;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"nearest"});$("qeCreateForm")?.addEventListener("submit",saveNew);
  }
  async function saveNew(event){
    event.preventDefault();const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),msg=$("qeCreateMessage"),button=form.querySelector('button[type="submit"]');button.disabled=true;if(msg)msg.textContent="Wird in der gemeinsamen JF-Datenbank gespeichert …";
    try{
      if(activeType==="members"){
        const p={organization_id:organizationId,first_name:v.first_name.trim(),last_name:v.last_name.trim(),email:v.email.trim()||null,phone:v.phone.trim()||null,birth_date:v.birth_date||null,join_date:v.join_date||null,known_position:v.known_position.trim()||null,locker_number:v.locker_number.trim()||null,notes:v.notes.trim()||null,created_by:profile?.id||null};
        const {data,error}=await db.from("members").insert(p).select("id").single();if(error)throw error;selectedId=data.id;
      }else if(activeType==="guardians"){
        const p={organization_id:organizationId,first_name:v.first_name.trim(),last_name:v.last_name.trim(),relationship:v.relationship.trim()||null,phone:v.phone.trim()||null,email:v.email.trim()||null,street:v.street.trim()||null,postal_code:v.postal_code.trim()||null,city:v.city.trim()||null,notes:v.notes.trim()||null,created_by:profile?.id||null};
        const {data,error}=await db.from("jf_guardians").insert(p).select("id").single();if(error)throw error;selectedId=data.id;
        if(v.member_id){const link=await db.from("jf_guardian_members").upsert({guardian_id:data.id,member_id:v.member_id,relationship_label:p.relationship,is_primary:false},{onConflict:"guardian_id,member_id"});if(link.error)throw link.error;}
      }else if(activeType==="clothing"){
        const member=records.members.find(m=>m.id===v.member_id);
        const p={organization_id:organizationId,item:v.item.trim(),size:v.size.trim()||null,member_id:v.member_id||null,locker_number:v.locker_number.trim()||member?.locker_number||null,status:v.status||"available",qr_code:v.qr_code.trim()||null,created_by:profile?.id||null};
        const {data,error}=await db.from("clothing").insert(p).select("id").single();if(error)throw error;selectedId=data.id;
      }else{
        const person=records.staff.find(r=>r.id===v.user_id);if(!person)throw new Error("Bitte ein vorhandenes Betreuerkonto auswählen.");
        const lines=x=>String(x||"").split(/[\n,;]/).map(t=>t.trim()).filter(Boolean);
        const p={organization_id:organizationId,user_id:person.id,function_title:v.function_title.trim()||null,responsibilities:v.responsibilities.trim()||null,qualifications:lines(v.qualifications),courses:lines(v.courses),task_areas:lines(v.task_areas),notes:v.notes.trim()||null,updated_by:profile?.id,updated_at:new Date().toISOString()};
        const {error}=await db.from("jf_staff_profiles").upsert(p,{onConflict:"organization_id,user_id"});if(error)throw error;selectedId=person.id;
      }
      $("qeCreatePanel").hidden=true;await loadRecords();if($("qeEntryMessage"))$("qeEntryMessage").textContent="Datensatz wurde in der gemeinsamen JF-Datenbank angelegt.";
    }catch(error){if(msg)msg.textContent="Speichern fehlgeschlagen: "+error.message;}
    finally{button.disabled=false;}
  }

  async function saveQuickEntry(sb,kz,value){
    const row=selected();
    const update=async(table,id,payload)=>{const {error}=await db.from(table).update(payload).eq("id",id).eq("organization_id",organizationId);if(error)throw error;};
    const success=async(message)=>{if($("qeEntryMessage"))$("qeEntryMessage").textContent=message;await loadRecords();};
    if(sb==="1"){
      if(activeType!=="members"||!row)throw new Error("Für Sachbereich 1 bitte zuerst ein Mitglied auswählen.");
      const fields={"02":"last_name","03":"email","04":"phone","05":"birth_date","06":"join_date","07":"leave_date","08":"known_position","09":"locker_number","10":"notes"};
      if(kz==="01"){const parts=value.trim().split(/\s+/);if(parts.length<2)throw new Error("Bitte bei KZ 01 Vor- und Nachname eingeben.");await update("members",row.id,{first_name:parts.shift(),last_name:parts.join(" ")});}
      else if(fields[kz])await update("members",row.id,{[fields[kz]]:value||null});
      else throw new Error("KZ "+kz+" ist in Sachbereich 1 nicht vorhanden.");
      return success("Mitgliederdaten wurden gespeichert.");
    }
    if(sb==="2"){
      if(activeType!=="guardians"||!row)throw new Error("Für Sachbereich 2 bitte zuerst eine erziehungsberechtigte Person auswählen.");
      const fields={"01":"first_name","02":"last_name","03":"relationship","04":"phone","05":"email","06":"street","07":"postal_code","08":"city","09":"notes"};
      if(fields[kz])await update("jf_guardians",row.id,{[fields[kz]]:value||null});
      else if(/^10(?:\.\d+)?$/.test(kz)){
        const member=records.members.find(m=>name(m,"members").toLocaleLowerCase("de")===value.trim().toLocaleLowerCase("de"));
        if(!member)throw new Error("Mitglied nicht gefunden. Bitte den vollständigen Namen exakt wie in der Mitgliederliste eingeben.");
        const {error}=await db.from("jf_guardian_members").upsert({organization_id:organizationId,guardian_id:row.id,member_id:member.id,relationship_label:row.relationship||null,is_primary:false,created_by:profile?.id},{onConflict:"guardian_id,member_id"});
        if(error)throw error;
      }else throw new Error("KZ "+kz+" ist in Sachbereich 2 nicht vorhanden.");
      return success("Angaben der erziehungsberechtigten Person wurden gespeichert.");
    }
    if(sb==="3"){
      if(activeType!=="members"||!row)throw new Error("Für Sachbereich 3 bitte zuerst das ausgezeichnete Mitglied auswählen.");
      if(kz==="01")return success("Mitglied ist über die aktuelle Auswahl festgelegt. Jetzt KZ 02 für die Auszeichnung eingeben.");
      if(kz==="02"){
        const {data,error}=await db.from("member_awards").insert({organization_id:organizationId,member_id:row.id,title:value,created_by:profile?.id}).select("id").single();
        if(error)throw error;pendingAwardId=data.id;return success("Auszeichnung angelegt. Beschreibung und Bemerkung können jetzt ergänzt werden.");
      }
      if(!pendingAwardId)throw new Error("Bitte zuerst mit KZ 02 eine Auszeichnung für das ausgewählte Mitglied anlegen.");
      const {data:award,error:readError}=await db.from("member_awards").select("notes").eq("id",pendingAwardId).eq("organization_id",organizationId).single();
      if(readError)throw readError;
      const label=kz==="03"?"Beschreibung":"Bemerkung";
      if(!["03","04"].includes(kz))throw new Error("KZ "+kz+" ist in Sachbereich 3 nicht vorhanden.");
      const notes=[award.notes,label+": "+value].filter(Boolean).join("\n");
      const {error}=await db.from("member_awards").update({notes}).eq("id",pendingAwardId).eq("organization_id",organizationId);
      if(error)throw error;if(kz==="04")pendingAwardId=null;return success(label+" zur Auszeichnung gespeichert.");
    }
    if(sb==="4"){
      if(activeType!=="staff"||!row)throw new Error("Für Sachbereich 4 bitte zuerst einen Betreuer auswählen.");
      const key=String(row.id);staffAbsenceDraft[key] ||= {user_id:row.id};const draft=staffAbsenceDraft[key];
      if(kz==="01")return success("Betreuer ist ausgewählt. Bitte Art, Von, Bis und Hinweis eingeben.");
      if(kz==="02")draft.absence_type=({"Urlaub":"urlaub","Krank":"krank","Krankheit":"krank","Dienstlich":"dienstlich","Sonstiges":"sonstiges"}[value]||value.toLowerCase());
      else if(kz==="03")draft.starts_on=value;else if(kz==="04")draft.ends_on=value;else if(kz==="05")draft.note=value;else throw new Error("KZ "+kz+" ist in Sachbereich 4 nicht vorhanden.");
      if(kz!=="05")return success("KZ "+kz+" zwischengespeichert. Zum Abschluss bitte KZ 05 (Hinweis) eingeben.");
      if(!draft.absence_type||!draft.starts_on||!draft.ends_on)throw new Error("Bitte zuerst KZ 02, 03 und 04 vollständig eingeben.");
      const {error}=await db.from("jf_staff_absences").insert({organization_id:organizationId,user_id:draft.user_id,absence_type:draft.absence_type,starts_on:draft.starts_on,ends_on:draft.ends_on,note:draft.note||null,created_by:profile?.id});
      if(error)throw error;delete staffAbsenceDraft[key];return success("Betreuerabwesenheit gespeichert.");
    }
    if(sb==="5"){
      const fields={"01":"title","02":"date","03":"start","04":"end","05":"type","06":"repeat","07":"description"};
      if(!fields[kz])throw new Error("KZ "+kz+" ist in Sachbereich 5 nicht vorhanden.");
      eventDraft[fields[kz]]=value;
      if(kz!=="07")return success("KZ "+kz+" zwischengespeichert. Zum Abschluss bitte KZ 07 (Beschreibung) eingeben.");
      if(!eventDraft.title||!eventDraft.date||!eventDraft.start||!eventDraft.type)throw new Error("Bitte mindestens Bezeichnung, Datum, Beginn und Art vollständig eingeben.");
      const startsAt=new Date(eventDraft.date+"T"+eventDraft.start+":00"),endsAt=eventDraft.end?new Date(eventDraft.date+"T"+eventDraft.end+":00"):null;
      if(Number.isNaN(startsAt.getTime())||(endsAt&&endsAt<startsAt))throw new Error("Bitte Datum und Uhrzeiten prüfen.");
      const description=[eventDraft.description,eventDraft.repeat?"Wiederholung: "+eventDraft.repeat:null].filter(Boolean).join("\n");
      const {error}=await db.from("events").insert({organization_id:organizationId,title:eventDraft.title,starts_at:startsAt.toISOString(),ends_at:endsAt?.toISOString()||null,calendar_category:/veranstaltung/i.test(eventDraft.type)?"event":"service",description:description||null,created_by:profile?.id});
      if(error)throw error;eventDraft={};return success("Dienst / Veranstaltung wurde im JF-Kalender angelegt.");
    }
    if(sb==="6"){
      if(kz==="01"){
        const event=records.events?.find(e=>e.title.toLocaleLowerCase("de")===value.trim().toLocaleLowerCase("de"));
        if(!event)throw new Error("Dienst nicht gefunden. Bitte den vollständigen Titel eines vorhandenen Dienstes eingeben.");
        activeAttendanceEventId=event.id;localStorage.setItem(attendanceStorageKey(),event.id);return success("Aktiver Anwesenheitsdienst gesetzt: "+event.title+". Er bleibt ausgewählt, bis du einen anderen Dienst festlegst.");
      }
      if(!activeAttendanceEventId)throw new Error("Bitte zuerst mit SB 6 / KZ 01 einen Dienst auswählen.");
      if(kz==="02"){
        const member=records.members.find(m=>name(m,"members").toLocaleLowerCase("de")===value.trim().toLocaleLowerCase("de"));
        if(!member)throw new Error("Mitglied nicht gefunden. Bitte den vollständigen Namen exakt eingeben.");
        attendanceDraft={event_id:activeAttendanceEventId,member_id:member.id,status:"present"};
        return success("Mitglied "+name(member,"members")+" ausgewählt. Optional Grund und Bemerkung eingeben; KZ 04 speichert die Anwesenheit.");
      }
      if(!attendanceDraft.member_id)throw new Error("Bitte zuerst mit KZ 02 ein Mitglied auswählen.");
      if(kz==="03"){attendanceDraft.excuse_reason=value;attendanceDraft.status=value?"excused":"present";return success("Grund übernommen. Bitte mit KZ 04 speichern.");}
      if(kz==="04"){
        const {error}=await db.from("attendance").upsert({organization_id:organizationId,event_id:attendanceDraft.event_id,member_id:attendanceDraft.member_id,status:attendanceDraft.status,excuse_reason:attendanceDraft.excuse_reason||null,notes:value||null,recorded_by:profile?.id},{onConflict:"organization_id,event_id,member_id"});
        if(error)throw error;attendanceDraft={};return success("Anwesenheit wurde gespeichert.");
      }
      throw new Error("KZ "+kz+" ist in Sachbereich 6 nicht vorhanden.");
    }
    throw new Error("Sachbereich "+sb+" ist nicht bekannt.");
  }
  function bind(){
    if(initialized)return;initialized=true;
    document.addEventListener("click",event=>{
      const directoryButton=event.target.closest("[data-qe-directory-sb]");if(directoryButton){selectedDirectorySb=directoryButton.dataset.qeDirectorySb;const host=document.querySelector("#appContent");if(host)host.innerHTML=directoryView();return;}
      const t=event.target.closest("[data-qe-type]");if(t){activeType=t.dataset.qeType;selectedId=null;document.querySelectorAll("[data-qe-type]").forEach(b=>b.classList.toggle("active",b.dataset.qeType===activeType));if($("qeCreatePanel"))$("qeCreatePanel").hidden=true;renderList();renderSelected();return;}
      if(event.target.closest("#qeNewRecord"))createForm();
      if(event.target.closest("#qeCancelCreate")&&$("qeCreatePanel"))$("qeCreatePanel").hidden=true;
    });
    document.addEventListener("input",event=>{if(event.target.id==="qeSearch")renderList();});
    document.addEventListener("submit",async event=>{
      if(event.target.id!=="qeEntryForm")return;event.preventDefault();
      const sb=$("qeSb")?.value.trim(),kz=$("qeKz")?.value.trim().padStart(2,"0"),data=$("qeData")?.value.trim(),msg=$("qeEntryMessage"),button=$("qeSubmit");
      if(!sb||!kz||(!data&&!((sb==="4"&&kz==="05")||(sb==="5"&&kz==="07")||(sb==="6"&&kz==="04")))){msg.textContent="Bitte SB, KZ und den erforderlichen Eingabewert ausfüllen.";return;}
      button.disabled=true;msg.textContent="Eingabe wird geprüft und gespeichert …";
      try{await saveQuickEntry(sb,kz,data);$("qeData").value="";$("qeData").focus();}
      catch(error){msg.textContent="Speichern nicht möglich: "+error.message;}
      finally{button.disabled=false;}
    });
  }
  function init(context){
    if(!context?.supabase)return;db=context.supabase;profile=context.profile;organizationId=context.organizationId;bind();void loadRecords();
  }
  bind();
  window.JF_EXPRESS_QUICK_ENTRY={view,directoryView,init,reload:loadRecords};
})();