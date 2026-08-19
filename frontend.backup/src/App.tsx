import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Shield, UserRound, X } from "lucide-react";
import { api } from "./lib/api";

type User = { id: number; username: string; name: string; email: string; role: string };
type AuthResponse = { access_token: string; user: User };
type Complaint = { complaint_id: string; title: string; category: string; priority: string; status: string; created_at: string };

function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (username.trim().length < 3) return setError("Username must contain at least 3 characters.");
    if (password.length < 8) return setError("Password must contain at least 8 characters.");
    if (mode === "register" && name.trim().length < 2) return setError("Please enter your full name.");
    setLoading(true);
    try {
      const result = mode === "register"
        ? await api<AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify({ username: username.trim(), name: name.trim(), email: email.trim(), password }) })
        : await api<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify({ username: username.trim(), password }) });
      localStorage.setItem("access_token", result.access_token);
      localStorage.setItem("user", JSON.stringify(result.user));
      onSuccess(result.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed.");
    } finally { setLoading(false); }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
      <div className="mb-6 flex items-start justify-between">
        <div><div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white"><Shield size={23}/></div>
          <h2 className="text-2xl font-black">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-1 text-sm text-slate-500">{mode === "login" ? "Login using your username and password." : "Choose your own username and password."}</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20}/></button>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="mb-2 block text-sm font-bold">Username</span><div className="relative"><UserRound className="absolute left-3 top-3.5 text-slate-400" size={18}/><input value={username} onChange={e=>setUsername(e.target.value)} required autoComplete="username" placeholder="Choose username" className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-3 outline-none focus:border-teal-600"/></div></label>
        {mode === "register" && <>
          <label className="block"><span className="mb-2 block text-sm font-bold">Full Name</span><input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name" className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-teal-600"/></label>
          <label className="block"><span className="mb-2 block text-sm font-bold">Email</span><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com" className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-teal-600"/></label>
        </>}
        <label className="block"><span className="mb-2 block text-sm font-bold">Password</span><div className="relative"><LockKeyhole className="absolute left-3 top-3.5 text-slate-400" size={18}/><input type={showPassword ? "text":"password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode === "login" ? "current-password":"new-password"} placeholder="Minimum 8 characters" className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-12 outline-none focus:border-teal-600"/><button type="button" onClick={()=>setShowPassword(!showPassword)} className="absolute right-2 top-2 rounded-lg p-2 text-slate-500">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
        {error && <div className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</div>}
        <button type="submit" disabled={loading} className="flex w-full items-center justify-center rounded-xl bg-teal-700 px-5 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-60">{loading ? "Please wait..." : mode === "login" ? "Login":"Create account"}{!loading && <ArrowRight size={18} className="ml-2"/>}</button>
      </form>
      <div className="mt-5 text-center text-sm text-slate-500">{mode === "login" ? "Don't have an account?":"Already have an account?"} <button type="button" onClick={()=>{setMode(mode==="login"?"register":"login");setError("")}} className="font-bold text-teal-700 hover:underline">{mode === "login" ? "Register":"Login"}</button></div>
    </div>
  </div>;
}

function CitizenDashboard({ user, onLogout }: { user: User; onLogout: ()=>void }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Cybercrime");
  const [priority, setPriority] = useState("normal");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    try { setComplaints(await api<Complaint[]>("/api/complaints")); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not load complaints."); }
  }
  useEffect(() => { load(); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault(); setMessage(""); setLoading(true);
    try {
      await api<Complaint>("/api/complaints", { method:"POST", body: JSON.stringify({ title, description, category, priority, location: location || null, metadata: {} }) });
      setTitle(""); setDescription(""); setLocation(""); setMessage("Complaint submitted successfully."); await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not submit complaint."); }
    finally { setLoading(false); }
  }

  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <section className="rounded-3xl bg-slate-900 p-7 text-white shadow-xl sm:p-10">
      <h1 className="text-3xl font-black sm:text-5xl">Welcome, {user.name}</h1>
      <p className="mt-3 text-slate-300">Submit a crime/cybercrime report and track its status from one place.</p>
    </section>
    <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-black">Report a crime</h2>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <input required minLength={3} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Report title" className="w-full rounded-xl border p-3"/>
          <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full rounded-xl border p-3"><option>Cybercrime</option><option>Online Fraud</option><option>Identity Theft</option><option>Harassment</option><option>Unauthorized Access</option><option>Other Crime</option></select>
          <select value={priority} onChange={e=>setPriority(e.target.value)} className="w-full rounded-xl border p-3"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select>
          <input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Incident location (optional)" className="w-full rounded-xl border p-3"/>
          <textarea required minLength={10} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe what happened..." rows={6} className="w-full rounded-xl border p-3"/>
          {message && <div className="rounded-xl bg-slate-100 p-3 text-sm font-semibold">{message}</div>}
          <button disabled={loading} className="w-full rounded-xl bg-teal-700 p-3 font-bold text-white disabled:opacity-60">{loading ? "Submitting...":"Submit Complaint"}</button>
        </form>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between"><h2 className="text-xl font-black">My Reports</h2><button onClick={load} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white">Refresh</button></div>
        <div className="mt-5 space-y-3">
          {complaints.length === 0 ? <div className="rounded-xl bg-slate-50 p-8 text-center text-slate-500">No reports yet.</div> : complaints.map(c=><div key={c.complaint_id} className="rounded-xl border p-4"><div className="flex justify-between gap-3"><strong>{c.title}</strong><span className="rounded-full bg-teal-50 px-2 py-1 text-xs font-bold text-teal-700">{c.status}</span></div><div className="mt-2 text-sm text-slate-500">{c.complaint_id} • {c.category} • {c.priority}</div></div>)}
        </div>
      </section>
    </div>
  </main>;
}

export default function App() {
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState<User | null>(() => { const s=localStorage.getItem("user"); try{return s?JSON.parse(s):null}catch{return null} });
  function logout(){localStorage.removeItem("access_token");localStorage.removeItem("user");setUser(null);}
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white"><Shield size={22}/></div><div><div className="font-extrabold">CitizenShield</div><div className="hidden text-xs text-slate-500 sm:block">Online Crime Reporting Platform</div></div></div>
      {user ? <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><div className="text-sm font-bold">{user.username}</div><div className="text-xs text-slate-500">{user.role}</div></div><button onClick={logout} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">Logout</button></div> : <button onClick={()=>setAuthOpen(true)} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">Login</button>}
    </div></header>
    {!user ? <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><section className="rounded-3xl bg-slate-900 p-7 text-white shadow-xl sm:p-10"><h1 className="text-3xl font-black sm:text-5xl">Report a crime or cybercrime <span className="text-teal-300">without confusion.</span></h1><p className="mt-4 max-w-3xl text-slate-300">Create your own account, submit a report and track it.</p><button onClick={()=>setAuthOpen(true)} className="mt-7 rounded-xl bg-teal-500 px-5 py-3 font-extrabold text-slate-950">Login / Register <ArrowRight className="ml-1 inline" size={18}/></button></section></main> : <CitizenDashboard user={user} onLogout={logout}/>}
    <footer className="border-t border-slate-200 bg-white"><div className="mx-auto max-w-7xl px-4 py-8 text-xs text-slate-500 sm:px-6">CitizenShield development platform.</div></footer>
    {authOpen && <AuthModal onClose={()=>setAuthOpen(false)} onSuccess={u=>{setUser(u);setAuthOpen(false)}}/>}
  </div>;
}
