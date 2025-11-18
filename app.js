// RFID Attendance Prototype - frontend only (no backend)
// Data model stored in localStorage under key "rfid_prototype_data"
const STORAGE_KEY = "rfid_prototype_data_v1";

function loadData(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw) return JSON.parse(raw);
  const data = { users:[], rooms:[], seats:[], students:[], subjects:[], attendance:[], reservations:[], absences:[] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}
function saveData(d){ localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); }

let DATA = loadData();

function showView(name){
  document.querySelectorAll(".view").forEach(v=> v.style.display = v.id===name?"block":"none");
}
document.querySelectorAll(".nav button").forEach(b=> b.addEventListener("click", ()=> showView(b.dataset.view)));

// Seed demo data
function seedDemo(){
  DATA = { users:[], rooms:[], seats:[], students:[], subjects:[], attendance:[], reservations:[], absences:[] };
  DATA.users.push({username:"admin",password:"admin",role:"admin"});
  DATA.users.push({username:"registrar",password:"registrar",role:"registrar"});
  DATA.users.push({username:"prof",password:"prof",role:"professor"});
  DATA.users.push({username:"juan",password:"juan",role:"student"});
  DATA.rooms.push({id:1,name:"Main Hall",capacity:30});
  DATA.rooms.push({id:2,name:"Lab A",capacity:12});
  DATA.rooms.forEach(r=>{ for(let s=1;s<=r.capacity;s++){ DATA.seats.push({room_id:r.id,seat_no:s,occupied:0}); } });
  DATA.subjects.push({id:1,code:"CS101",title:"Intro to Computing"});
  DATA.subjects.push({id:2,code:"CS102",title:"Data Structures"});
  DATA.students.push({id:1,uid:"CARD1001",student_no:"2025-0001",name:"Juan Dela Cruz",section:"A",assigned_room:1,assigned_seat:1});
  const sidx = DATA.seats.findIndex(s=>s.room_id===1 && s.seat_no===1);
  if(sidx>=0) DATA.seats[sidx].occupied = 1;
  saveData(DATA); refreshAll(); alert("Seeded demo data");
}

function downloadJSON(){
  const blob = new Blob([JSON.stringify(DATA,null,2)],{type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "rfid_prototype_data.json"; a.click(); URL.revokeObjectURL(url);
}

// Register student (auto seat)
document.addEventListener("DOMContentLoaded", ()=>{
  document.getElementById("formRegister").addEventListener("submit", async (e)=>{
    e.preventDefault();
    const uid = document.getElementById("reg_uid").value.trim();
    const student_no = document.getElementById("reg_stno").value.trim();
    const name = document.getElementById("reg_name").value.trim();
    const section = document.getElementById("reg_section").value.trim();
    if(!uid||!student_no||!name){ alert("Fill fields"); return; }
    if(DATA.students.find(s=>s.uid===uid || s.student_no===student_no)){ alert("Student UID or student_no already exists"); return; }
    const seat = DATA.seats.find(s=>s.occupied===0);
    const id = DATA.students.length? Math.max(...DATA.students.map(s=>s.id))+1:1;
    const student = {id,uid,student_no,name,section,assigned_room: seat? seat.room_id:null, assigned_seat: seat? seat.seat_no:null};
    DATA.students.push(student);
    if(seat){ seat.occupied = 1; }
    saveData(DATA); document.getElementById("reg_result").innerText = JSON.stringify(student,null,2); refreshStudents(); refreshRooms(); alert("Registered and assigned seat (if available).");
    document.getElementById("formRegister").reset();
  });

  document.getElementById("btnProfIn").addEventListener("click", ()=> takeAttendance("tap_in"));
  document.getElementById("btnProfOut").addEventListener("click", ()=> takeAttendance("tap_out"));
  document.getElementById("btnExportCSV").addEventListener("click", exportCSV);
  document.getElementById("btnStudView").addEventListener("click", showStudentView);
  document.getElementById("formAbsence").addEventListener("submit", fileAbsence);
  document.getElementById("formRoom").addEventListener("submit",(e)=>{ e.preventDefault(); const name=document.getElementById("room_name").value.trim(); const cap=parseInt(document.getElementById("room_capacity").value); if(!name||!cap) return alert("Fill"); const id = DATA.rooms.length? Math.max(...DATA.rooms.map(r=>r.id))+1:1; DATA.rooms.push({id,name,capacity:cap}); for(let s=1;s<=cap;s++) DATA.seats.push({room_id:id,seat_no:s,occupied:0}); saveData(DATA); refreshRooms(); alert("Room created"); document.getElementById("formRoom").reset(); });
  document.getElementById("formUser").addEventListener("submit",(e)=>{ e.preventDefault(); const u=document.getElementById("user_name").value.trim(); const p=document.getElementById("user_pass").value; const r=document.getElementById("user_role").value; if(!u||!p) return alert("fill fields"); DATA.users.push({username:u,password:p,role:r}); saveData(DATA); refreshUsers(); document.getElementById("formUser").reset(); });
  document.getElementById("btnSeed").addEventListener("click", seedDemo);
  document.getElementById("btnDownloadAll").addEventListener("click", downloadJSON);
  document.getElementById("btnClear").addEventListener("click", ()=>{ if(confirm("Clear all data?")){ localStorage.removeItem(STORAGE_KEY); DATA=loadData(); refreshAll(); alert("Cleared"); } });

  // seat map handlers
  document.getElementById("seat_room").addEventListener("change", ()=> renderSeatMap(parseInt(document.getElementById("seat_room").value)));
  document.getElementById("btnReserve").addEventListener("click", reserveSelected);
  document.getElementById("btnCancelRes").addEventListener("click", cancelReservation);

  // simple init
  DATA = loadData();
  refreshAll();
  if(!DATA.rooms.length) seedDemo();
});

// attendance functions
async function takeAttendance(action){
  const uid = document.getElementById("prof_scan").value.trim();
  const subject_id = parseInt(document.getElementById("prof_subject").value||0);
  if(!uid || !subject_id){ alert("Enter UID and subject"); return; }
  const stud = DATA.students.find(s=>s.uid===uid);
  if(!stud){ alert("Unknown UID"); return; }
  const ts = await nowManilaISO();
  DATA.attendance.push({id: DATA.attendance.length? DATA.attendance.length+1:1, student_id: stud.id, subject_id, professor_id: null, timestamp: ts, action, source: "usb"});
  saveData(DATA); refreshAttendance(); alert("Attendance recorded: "+action+" at "+ts);
  document.getElementById("prof_scan").value = "";
}
function refreshAttendance(){ const c=document.getElementById("attendance_list"); if(!DATA.attendance.length) c.innerText="No records"; else c.innerHTML = DATA.attendance.slice().reverse().map(a=>{ const s = DATA.students.find(st=>st.id===a.student_id) || {}; const subj = DATA.subjects.find(x=>x.id===a.subject_id) || {}; return `<div class=\"card\">${a.timestamp} | ${s.student_no||''} ${s.name||''} | ${subj.code||''} | ${a.action}</div>` }).join(""); }
function exportCSV(){ const rows=[["timestamp","student_no","name","subject_code","action"]]; DATA.attendance.forEach(a=>{ const s = DATA.students.find(st=>st.id===a.student_id) || {}; const subj = DATA.subjects.find(x=>x.id===a.subject_id) || {}; rows.push([a.timestamp, s.student_no||"", s.name||"", subj.code||"", a.action]); }); const csv = rows.map(r=> r.map(c=> '"'+String(c).replace(/"/g,'""')+'"').join(",")).join("\n"); const blob=new Blob([csv],{type:"text/csv"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="attendance.csv"; a.click(); URL.revokeObjectURL(url); }

// student view
function showStudentView(){ const uid=document.getElementById("stud_scan").value.trim(); const stud = DATA.students.find(s=>s.uid===uid); const info=document.getElementById("stud_info"); const att=document.getElementById("stud_attendance"); if(!stud){ info.innerText="Unknown UID"; att.innerHTML=""; return; } info.innerText = JSON.stringify(stud,null,2); const recs = DATA.attendance.filter(a=>a.student_id===stud.id).map(a=>`- ${a.timestamp} | ${a.action} | subject:${DATA.subjects.find(x=>x.id===a.subject_id)?.code||"-"}`).join("\n"); att.innerHTML = "<pre>"+(recs||"No attendance records")+"</pre>"; }
async function fileAbsence(e){ e.preventDefault(); const uid=document.getElementById("abs_uid").value.trim(); const stud = DATA.students.find(s=>s.uid===uid); if(!stud){ alert("Unknown UID"); return; } const reason=document.getElementById("abs_reason").value; const remarks=document.getElementById("abs_remarks").value; const ts = await nowManilaISO(); DATA.absences.push({id: DATA.absences.length?DATA.absences.length+1:1, student_id:stud.id, subject_id:null, requested_on:ts, reason, remarks, approved:0}); saveData(DATA); document.getElementById("abs_log").innerText = "Absence filed at "+ts; }

// seats
let selectedSeat = null;
function refreshSeatRooms(){ const sel=document.getElementById("seat_room"); sel.innerHTML=""; DATA.rooms.forEach(r=> sel.add(new Option(r.name, r.id))); if(DATA.rooms[0]) renderSeatMap(DATA.rooms[0].id); }
function renderSeatMap(roomId){ const map=document.getElementById("seat_map"); map.innerHTML=""; const seats = DATA.seats.filter(s=>s.room_id===roomId); seats.forEach(s=>{ const btn=document.createElement("button"); btn.className = "seat "+(s.occupied? "occupied":"free"); btn.innerText = s.seat_no; if(s.occupied) btn.disabled=false; btn.onclick = ()=>{ if(s.occupied){ alert("Seat occupied"); return; } document.querySelectorAll(".seat").forEach(x=>x.classList.remove("selected")); btn.classList.add("selected"); selectedSeat={room_id:roomId,seat_no:s.seat_no}; }; map.appendChild(btn); }); }
function reserveSelected(){ const student_id = parseInt(prompt("Enter your student ID (numeric):")); if(!student_id) return; if(!selectedSeat) return alert("Select a seat first"); const seat = DATA.seats.find(s=>s.room_id===selectedSeat.room_id && s.seat_no===selectedSeat.seat_no); if(!seat || seat.occupied) return alert("Seat unavailable"); seat.occupied=1; DATA.reservations.push({id: DATA.reservations.length?DATA.reservations.length+1:1, student_id, room_id:selectedSeat.room_id, seat_no:selectedSeat.seat_no, reserved_on:new Date().toISOString()}); saveData(DATA); renderSeatMap(selectedSeat.room_id); alert("Reserved"); }
function cancelReservation(){ const student_id = parseInt(prompt("Enter your student ID to cancel reservation:")); if(!student_id) return; const resv = DATA.reservations.find(r=>r.student_id===student_id); if(!resv) return alert("No reservation found"); const seat = DATA.seats.find(s=>s.room_id===resv.room_id && s.seat_no===resv.seat_no); if(seat) seat.occupied=0; DATA.reservations = DATA.reservations.filter(r=>r.student_id!==student_id); saveData(DATA); refreshSeatRooms(); alert("Reservation cancelled"); }

// refresh lists
function refreshStudents(){ document.getElementById("students_list").innerHTML = DATA.students.map(s=> `<div class="card"><b>${s.student_no}</b> ${s.name} | Section ${s.section} | Room ${s.assigned_room||"-"} Seat ${s.assigned_seat||"-"}</div>`).join(""); }
function refreshRooms(){ document.getElementById("rooms_list").innerHTML = DATA.rooms.map(r=> `<div><b>${r.name}</b> capacity ${r.capacity}</div>`).join(""); refreshSeatRooms(); }
function refreshUsers(){ document.getElementById("users_list").innerHTML = DATA.users.map(u=> `<div>${u.username} (${u.role})</div>`).join(""); }
function refreshSubjects(){ const sel=document.getElementById("prof_subject"); sel.innerHTML=""; DATA.subjects.forEach(s=> sel.add(new Option(s.code + ' ' + s.title, s.id))); }
function refreshAttendanceList(){ const c=document.getElementById("attendance_list"); if(!DATA.attendance.length) c.innerText="No records"; else c.innerHTML = DATA.attendance.slice().reverse().map(a=>{ const s = DATA.students.find(st=>st.id===a.student_id) || {}; const subj = DATA.subjects.find(x=>x.id===a.subject_id) || {}; return `<div class=\"card\">${a.timestamp} | ${s.student_no||''} ${s.name||''} | ${subj.code||''} | ${a.action}</div>` }).join(""); }
function refreshAll(){ refreshStudents(); refreshRooms(); refreshUsers(); refreshAttendanceList(); refreshSubjects(); refreshSeatRooms(); }

// Manila time helper
function nowManilaISO(){ return fetch("https://worldtimeapi.org/api/timezone/Asia/Manila").then(r=>r.json()).then(j=>j.datetime).catch(()=> new Date().toISOString()); }