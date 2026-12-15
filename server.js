const express = require("express");
const session = require("express-session");
const path = require("path");
const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "src/views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: process.env.SESSION_SECRET || "replace-this-demo-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax" }
}));

// Demo-only in-memory data. Records reset when the server restarts.
const users = [];
const patients = [];
const doctors = [];
const appointments = [];
let nextId = 1;
const id = () => String(nextId++);

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.notice = req.session.notice || null;
  delete req.session.notice;
  next();
});
function auth(req, res, next) {
  if (!req.session.user) {
    req.session.notice = { type: "error", text: "Please sign in first." };
    return res.redirect("/login");
  }
  next();
}
function notice(req, type, text) { req.session.notice = { type, text }; }

app.get("/", auth, (req, res) => {
  const upcoming = appointments.filter(a => a.status === "Scheduled")
    .sort((a,b) => new Date(a.date) - new Date(b.date)).slice(0,5);
  res.render("dashboard", { title: "Dashboard", stats: {
    patients: patients.length, doctors: doctors.length, appointments: appointments.length
  }, upcoming });
});

app.get("/register", (req,res) => res.render("auth/register", {title:"Create account"}));
app.post("/register", (req,res) => {
  const {name,email,password} = req.body;
  if (!name || !email || !password || password.length < 6) {
    notice(req,"error","Enter all fields. Password must contain at least 6 characters.");
    return res.redirect("/register");
  }
  if (users.some(u => u.email === email.toLowerCase())) {
    notice(req,"error","An account with this email already exists.");
    return res.redirect("/register");
  }
  const user = {id:id(), name, email:email.toLowerCase(), password};
  users.push(user);
  req.session.user = {id:user.id,name:user.name,email:user.email};
  res.redirect("/");
});
app.get("/login", (req,res) => res.render("auth/login", {title:"Sign in"}));
app.post("/login", (req,res) => {
  const user = users.find(u => u.email === (req.body.email || "").toLowerCase() && u.password === req.body.password);
  if (!user) { notice(req,"error","Invalid email or password. Register an account first."); return res.redirect("/login"); }
  req.session.user = {id:user.id,name:user.name,email:user.email};
  res.redirect("/");
});
app.post("/logout", (req,res) => req.session.destroy(() => res.redirect("/login")));

app.get("/patients", auth, (req,res) => res.render("patients/index",{title:"Patients",patients}));
app.get("/patients/new", auth, (req,res) => res.render("patients/form",{title:"Add patient",patient:{}}));
app.post("/patients", auth, (req,res) => {
  patients.push({id:id(),patientId:"PAT-"+Date.now().toString().slice(-7),name:req.body.name,
    age:req.body.age,gender:req.body.gender,phone:req.body.phone,email:req.body.email,
    condition:req.body.condition,address:req.body.address});
  notice(req,"success","Patient added successfully."); res.redirect("/patients");
});
app.get("/patients/:id/edit", auth, (req,res) => {
  const patient=patients.find(p=>p.id===req.params.id);
  if(!patient) return res.redirect("/patients");
  res.render("patients/form",{title:"Edit patient",patient});
});
app.post("/patients/:id/update", auth, (req,res) => {
  const p=patients.find(p=>p.id===req.params.id);
  if(p) Object.assign(p,req.body);
  notice(req,"success","Patient updated."); res.redirect("/patients");
});
app.post("/patients/:id/delete", auth, (req,res) => {
  const i=patients.findIndex(p=>p.id===req.params.id); if(i>=0) patients.splice(i,1);
  notice(req,"success","Patient deleted."); res.redirect("/patients");
});

app.get("/doctors", auth, (req,res) => res.render("doctors/index",{title:"Doctors",doctors}));
app.get("/doctors/new", auth, (req,res) => res.render("doctors/form",{title:"Add doctor",doctor:{}}));
app.post("/doctors", auth, (req,res) => {
  doctors.push({id:id(),doctorId:"DOC-"+Date.now().toString().slice(-7),name:req.body.name,
    specialization:req.body.specialization,phone:req.body.phone,email:req.body.email,availability:req.body.availability});
  notice(req,"success","Doctor added successfully."); res.redirect("/doctors");
});
app.get("/doctors/:id/edit", auth, (req,res) => {
  const doctor=doctors.find(d=>d.id===req.params.id);
  if(!doctor) return res.redirect("/doctors");
  res.render("doctors/form",{title:"Edit doctor",doctor});
});
app.post("/doctors/:id/update", auth, (req,res) => {
  const d=doctors.find(d=>d.id===req.params.id); if(d) Object.assign(d,req.body);
  notice(req,"success","Doctor updated."); res.redirect("/doctors");
});
app.post("/doctors/:id/delete", auth, (req,res) => {
  const i=doctors.findIndex(d=>d.id===req.params.id); if(i>=0) doctors.splice(i,1);
  notice(req,"success","Doctor deleted."); res.redirect("/doctors");
});

app.get("/appointments", auth, (req,res) => res.render("appointments/index",{title:"Appointments",appointments,patients,doctors}));
app.get("/appointments/new", auth, (req,res) => res.render("appointments/form",{title:"Schedule appointment",patients,doctors}));
app.post("/appointments", auth, (req,res) => {
  const patient=patients.find(p=>p.id===req.body.patient);
  const doctor=doctors.find(d=>d.id===req.body.doctor);
  if(!patient || !doctor || !req.body.date) {
    notice(req,"error","Please select a valid patient, doctor and date.");
    return res.redirect("/appointments/new");
  }
  appointments.push({id:id(),patientId:patient.id,doctorId:doctor.id,patientName:patient.name,
    doctorName:doctor.name,date:req.body.date,reason:req.body.reason,status:"Scheduled"});
  notice(req,"success","Appointment scheduled."); res.redirect("/appointments");
});
app.post("/appointments/:id/status", auth, (req,res) => {
  const a=appointments.find(a=>a.id===req.params.id);
  if(a && ["Scheduled","Completed","Cancelled"].includes(req.body.status)) a.status=req.body.status;
  res.redirect("/appointments");
});
app.post("/appointments/:id/delete", auth, (req,res) => {
  const i=appointments.findIndex(a=>a.id===req.params.id); if(i>=0) appointments.splice(i,1);
  res.redirect("/appointments");
});

app.use((req,res)=>res.status(404).render("error",{title:"Page not found",message:"The requested page was not found."}));
const PORT=process.env.PORT || 3000;
app.listen(PORT,()=>console.log(`MediCloud running at http://localhost:${PORT}`));
