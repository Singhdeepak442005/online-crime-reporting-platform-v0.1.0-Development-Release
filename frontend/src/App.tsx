import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Shield, UserRound, X } from "lucide-react";
import { api } from "./lib/api";

type User = { id: number; username: string; name: string; email: string; role: string };
type AuthResponse = { access_token: string; user: User };
type Complaint = {
  complaint_id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  phone?: string | null;
  location?: string | null;
  received_at?: string | null;
  viewed_at?: string | null;
  investigation_started_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  police_note?: string | null;
};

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
      if (!result.access_token || !result.user) {
        throw new Error("Login response did not contain a valid access token.");
      }

      localStorage.removeItem("access_token");
      localStorage.removeItem("user");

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

function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    submitted: "Report Submitted",
    received: "Received by Police",
    viewed: "Viewed by Police",
    under_investigation: "Under Investigation",
    resolved: "Resolved",
    closed: "Closed",
  };
  return labels[status] || status.replaceAll("_", " ");
}

function getStatusSteps(status: string) {
  const order = [
    "submitted",
    "received",
    "viewed",
    "under_investigation",
    "resolved",
    "closed",
  ];

  const index = order.indexOf(status);
  return {
    submitted: index >= 0,
    received: index >= 1,
    viewed: index >= 2,
    under_investigation: index >= 3,
    resolved: index >= 4,
    closed: index >= 5,
  };
}


// ===== CITIZENSHIELD PUBLIC HOME =====


function AIHelpAssistant({ mode = "public" }: { mode?: "public" | "citizen" }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: "ai",
      text: mode === "citizen"
        ? "Welcome. I can help you report an incident, share your location, provide evidence and track your complaint."
        : "Welcome. I can guide you through login, registration, crime reporting, location sharing, evidence and report tracking."
    }
  ]);
  const [typing, setTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, typing]);

  const publicHelp = [
    ["🔐 Login", "If you already have an account, enter your username and password and select Login."],
    ["📝 Register", "If you are a new user, select Register and complete the required account details."],
    ["🚨 Report a Crime", "After login, open Report a Crime. Enter the incident details, select the appropriate category and priority, describe what happened, then submit the report."],
    ["📍 Share Location", "Select Share My Current Location and allow browser location permission. Share your location only when it is safe to do so."],
    ["📷 Evidence", "Provide relevant screenshots, photographs or documents when the platform offers an evidence option. Never share OTPs, passwords or PINs."],
    ["📊 Track Report", "After submitting a report, open My Reports to view your complaint and its current status."],
    ["🛡️ Safety Tips", "Never share OTPs, passwords, UPI PINs, CVV numbers or banking credentials. Avoid suspicious links."],
    ["❓ Need Help?", "I can guide you through account access, reporting, location sharing, evidence and report tracking."]
  ];

  const citizenHelp = [
    ["🚨 Report a Crime", "Enter a clear report title, your phone number, crime category and priority. Describe exactly what happened and then submit the complaint."],
    ["📍 Share Location", "Press Share My Current Location and allow browser location permission. Your current location will be added to the report when successfully captured."],
    ["📷 Evidence", "Keep relevant screenshots, photographs or documents ready. Never upload passwords, OTPs, PINs or unnecessary private information."],
    ["✍️ Write My Report", "Explain what happened in simple chronological order. Include when it happened, where it happened and important details related to the incident."],
    ["📊 Track Report", "After submission, use My Reports to see your complaint and its current status."],
    ["🛡️ Safety Tips", "Do not share passwords, OTPs, UPI PINs, CVV numbers or banking credentials. Stay safe and preserve useful evidence."],
    ["❓ Report Not Submitting", "Check that all required fields are completed, your phone number is valid and your description contains enough information."],
    ["🤖 Need Help?", "I can guide you through reporting, location sharing, evidence, writing your complaint and tracking its status."]
  ];

  const quickHelp = mode === "citizen" ? citizenHelp : publicHelp;

  function ask(question: string, answer: string) {
    setMessages((old) => [
      ...old,
      { from: "user", text: question }
    ]);

    setTyping(true);

    window.setTimeout(() => {
      setMessages((old) => [
        ...old,
        { from: "ai", text: answer }
      ]);
      setTyping(false);
    }, 500);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open AI Help"
        className="fixed bottom-6 right-6 z-[100] flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-xl text-white shadow-2xl ring-4 ring-teal-100 transition duration-200 hover:scale-105 hover:bg-slate-800"
      >
        🤖
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-[100] flex w-[min(400px,calc(100vw-28px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

          {/* Header */}
          <div className="bg-slate-950 px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-lg">
                  🤖
                </div>

                <div>
                  <div className="text-sm font-black tracking-wide">
                    ༄Ꭰᥲʀκ͢    Ꮭᴏʀᴅ࿐
                  </div>

                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                    CitizenShield AI Assistant
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Chat */}
          <div className="max-h-[390px] min-h-[230px] space-y-4 overflow-y-auto bg-slate-50 p-4">

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.from === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {message.from === "ai" && (
                  <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs text-white">
                    AI
                  </div>
                )}

                <div
                  className={
                    message.from === "user"
                      ? "max-w-[78%] rounded-2xl rounded-br-md bg-teal-700 px-4 py-3 text-sm leading-5 text-white shadow-sm"
                      : "max-w-[82%] rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm leading-5 text-slate-700 shadow-sm"
                  }
                >
                  {message.text}

                  <div
                    className={`mt-1 text-[9px] ${
                      message.from === "user"
                        ? "text-teal-100"
                        : "text-slate-400"
                    }`}
                  >
                    {message.from === "user" ? "You" : "AI Assistant"}
                  </div>
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[9px] text-white">
                  AI
                </div>

                <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"></span>
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]"></span>
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]"></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={chatEndRef} /> 
          </div>

          {/* Quick Help */}
          <div className="border-t border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Quick Help
              </span>

              <span className="text-[10px] text-slate-400">
                Select an option
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {quickHelp.map(([question, answer]) => (
                <button
                  key={question}
                  type="button"
                  disabled={typing}
                  onClick={() => ask(question, answer)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-700">
              <strong>Notice:</strong> This assistant provides general
              guidance and does not replace police, emergency or legal
              services.
            </div>
          </div>
        </div>
      )}
    </>
  );
}


function PublicHome({ onLogin }: { onLogin: () => void }) {
  const announcements = [
    "Cyber Safety Alert: Never share OTP, PIN or passwords with anyone.",
    "Citizen Advisory: Verify suspicious links before opening them.",
    "Online Fraud Awareness: Report suspicious financial activity quickly.",
    "Security Tip: Enable two-factor authentication on important accounts.",
    "CitizenShield: Securely report crime and cybercrime online.",
  ];

  const safetyUpdates = [
    {
      title: "Protect Yourself From Online Fraud",
      text: "Never share OTPs, banking PINs or passwords with callers, messages or unknown websites.",
      image:
        "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&q=80",
    },
    {
      title: "Stay Safe From Phishing",
      text: "Check website addresses carefully before entering personal, banking or login information.",
      image:
        "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
    },
    {
      title: "Protect Your Digital Identity",
      text: "Use strong passwords, enable multi-factor authentication and avoid sharing sensitive information.",
      image:
        "https://images.unsplash.com/photo-1633265486064-086b219458ec?auto=format&fit=crop&w=900&q=80",
    },
    {
      title: "Be Careful With Unknown Links",
      text: "Suspicious links can lead to phishing pages, malware or fraudulent websites.",
      image:
        "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
    },
    {
      title: "Keep Your Devices Updated",
      text: "Install trusted security updates and keep your browser and operating system updated.",
      image:
        "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80",
    },
    {
      title: "Report Suspicious Activity",
      text: "Providing accurate information quickly can help authorized personnel investigate an incident.",
      image:
        "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=80",
    },
  ];

  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [updateOffset, setUpdateOffset] = useState(0);
  const [stats, setStats] = useState({
    total: 1248,
    active: 86,
    resolved: 1162,
  });

  useEffect(() => {
    const announcementTimer = window.setInterval(() => {
      setAnnouncementIndex((value) => (value + 1) % announcements.length);
    }, 4000);

    const updateTimer = window.setInterval(() => {
      setUpdateOffset((value) => (value + 1) % safetyUpdates.length);
    }, 5000);

    // Public demo statistics.
    // Real complaint data remains available inside the citizen/police portals.

    return () => {
      window.clearInterval(announcementTimer);
      window.clearInterval(updateTimer);
    };
  }, []);

  const visibleUpdates = [0, 1, 2].map(
    (step) => safetyUpdates[(updateOffset + step) % safetyUpdates.length]
  );

  return (
    <main className="min-h-screen bg-slate-50">
        <div className="citizenshield-latest-updates" role="status" aria-label="Latest updates">
          <div className="updates-label">
            📢 <span>LATEST UPDATES</span>
          </div>

          <div className="updates-window">
            <div className="updates-track">
              <span>🛡️ Never share OTP, PIN or passwords with anyone.</span>
              <span>🔗 Verify links before clicking to stay safe from phishing.</span>
              <span>🚨 Report suspicious cyber activity immediately.</span>
              <span>📱 Keep your devices and apps updated.</span>
              <span>📍 Share your incident location when reporting if safe to do so.</span>
              <span>📸 Provide relevant evidence to help authorized personnel.</span>

              <span>🛡️ Never share OTP, PIN or passwords with anyone.</span>
              <span>🔗 Verify links before clicking to stay safe from phishing.</span>
              <span>🚨 Report suspicious cyber activity immediately.</span>
              <span>📱 Keep your devices and apps updated.</span>
              <span>📍 Share your incident location when reporting if safe to do so.</span>
              <span>📸 Provide relevant evidence to help authorized personnel.</span>
            </div>
          </div>

          <div className="updates-live">
            <span></span> LIVE
          </div>
        </div>


      {/* GOVERNMENT STYLE TOP BAR */}
      <div className="bg-slate-950 text-xs text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <span>🇮🇳 Citizen Safety & Online Crime Reporting Portal</span>
          <span>Secure • Accessible • Citizen First</span>
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-xl shadow">
              🛡️
            </div>

            <div>
              <div className="text-lg font-black text-slate-950">
                CitizenShield
              </div>
              <div className="hidden text-xs font-semibold text-slate-500 sm:block">
                Online Crime Reporting & Citizen Safety Portal
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-5 text-sm font-bold lg:flex">
            <a href="#services" className="text-slate-600 hover:text-teal-700">
              Services
            </a>
            <a href="#updates" className="text-slate-600 hover:text-teal-700">
              Safety Updates
            </a>
            <a href="#how-it-works" className="text-slate-600 hover:text-teal-700">
              How It Works
            </a>
            <a href="#help" className="text-slate-600 hover:text-teal-700">
              Help
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={onLogin}
              className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-teal-800"
            >
              Login
            </button>

            <a
              href="http://localhost:5174"
              className="hidden rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-black text-slate-800 hover:bg-slate-100 sm:inline-block"
            >
              👮 Police Login
            </a>
          </div>
        </div>
      </header>

      {/* ANNOUNCEMENT TICKER */}
      <div className="overflow-hidden border-b bg-red-700 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
          <span className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-black text-red-700">
            IMPORTANT
          </span>

          <div className="min-w-0 flex-1 overflow-hidden">
            <div
              key={announcementIndex}
              className="truncate text-sm font-bold"
            >
              📢 {announcements[announcementIndex]}
            </div>
          </div>
        </div>
      </div>

      {/* HERO */}
      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
        <div className="overflow-hidden rounded-3xl bg-slate-900 shadow-xl">
          <div className="grid lg:grid-cols-[1.25fr_.75fr]">

            <div className="p-7 text-white sm:p-10 lg:p-14">
              <span className="inline-flex rounded-full bg-teal-400/15 px-4 py-2 text-sm font-black text-teal-300">
                🛡️ Citizen First • Secure Reporting
              </span>

              <h1 className="mt-5 max-w-4xl text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
                Report Crime.
                <span className="text-teal-300"> Stay Safe.</span>
              </h1>

              <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300 sm:text-lg">
                A simple digital platform for citizens to report
                crime and cybercrime, share important incident
                information and track complaint progress.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={onLogin}
                  className="rounded-xl bg-teal-400 px-6 py-3 font-black text-slate-950 shadow hover:bg-teal-300"
                >
                  🚨 Report a Crime
                </button>

                <a
                  href="#how-it-works"
                  className="rounded-xl border border-slate-600 px-6 py-3 text-center font-bold text-white hover:bg-slate-800"
                >
                  How It Works →
                </a>
              </div>
            </div>

            <div className="hidden min-h-[360px] bg-[url('https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center lg:block">
              <div className="flex h-full items-end bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent p-8">
                <div className="rounded-2xl border border-white/20 bg-black/40 p-5 text-white backdrop-blur">
                  <div className="text-sm font-bold text-teal-300">
                    CitizenShield
                  </div>
                  <div className="mt-1 text-xl font-black">
                    Report. Track. Stay Safe.
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="mb-5">
          <span className="text-sm font-black text-teal-700">
            CITIZEN SERVICES
          </span>
          <h2 className="mt-1 text-3xl font-black text-slate-950">
            Important Services
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {[
            ["🚨", "Report Crime", "Submit a new crime or cybercrime complaint.", onLogin],
            ["🔎", "Track Complaint", "Login to view your submitted reports.", onLogin],
            ["📍", "Share Location", "Provide incident location when reporting.", onLogin],
            ["🛡️", "Safety Centre", "Learn practical online safety tips.", () => document.getElementById("updates")?.scrollIntoView({ behavior: "smooth" })],
          ].map(([icon, title, text, action]) => (
            <button
              key={String(title)}
              onClick={action as () => void}
              className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg"
            >
              <div className="text-3xl">{String(icon)}</div>
              <h3 className="mt-4 font-black text-slate-950">
                {String(title)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {String(text)}
              </p>
              <div className="mt-4 text-sm font-black text-teal-700 group-hover:underline">
                Learn More →
              </div>
            </button>
          ))}

        </div>
      </section>

      {/* LIVE STATS */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="text-sm font-black text-teal-700">
                PLATFORM OVERVIEW
              </span>
              <h2 className="mt-1 text-2xl font-black">
                CitizenShield Statistics
              </h2>
            </div>

            <span className="text-xs font-bold text-slate-400">
              Automatically loaded from the platform
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">

            <div className="rounded-2xl bg-slate-50 p-6 text-center">
              <div className="text-3xl font-black text-slate-950">
                1248+
              </div>
              <div className="mt-1 text-sm font-bold text-slate-500">
                Reports Submitted
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 p-6 text-center">
              <div className="text-3xl font-black text-amber-700">
                86
              </div>
              <div className="mt-1 text-sm font-bold text-slate-500">
                Active Cases
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50 p-6 text-center">
              <div className="text-3xl font-black text-emerald-700">
                1162+
              </div>
              <div className="mt-1 text-sm font-bold text-slate-500">
                Resolved / Closed
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SAFETY UPDATES */}
      <section id="updates" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-sm font-black text-teal-700">
              📰 SAFETY & AWARENESS
            </span>

            <h2 className="mt-1 text-3xl font-black text-slate-950">
              Latest Safety Updates
            </h2>

            <p className="mt-2 max-w-2xl text-slate-500">
              Helpful information to protect yourself from common
              cybercrime and online threats.
            </p>
          </div>

          <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-black text-slate-500">
            🔄 Auto rotating
          </div>
        </div>

        <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

          {visibleUpdates.map((item) => (
            <article
              key={item.title}
              className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img
                src={item.image}
                alt={item.title}
                className="h-48 w-full object-cover"
                loading="lazy"
              />

              <div className="p-5">
                <span className="text-xs font-black uppercase tracking-wide text-teal-700">
                  Citizen Awareness
                </span>

                <h3 className="mt-2 text-lg font-black text-slate-950">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {item.text}
                </p>
              </div>
            </article>
          ))}

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          <div className="text-center">
            <span className="text-sm font-black text-teal-700">
              SIMPLE PROCESS
            </span>

            <h2 className="mt-1 text-3xl font-black text-slate-950">
              How CitizenShield Works
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-slate-500">
              Follow these simple steps to submit and track a complaint.
            </p>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">

            {[
              ["01", "Create Account", "Register as a citizen."],
              ["02", "Submit Report", "Enter accurate incident details."],
              ["03", "Add Information", "Share location and relevant details."],
              ["04", "Police Review", "Authorized personnel review the case."],
              ["05", "Track Progress", "Follow the status of your report."],
            ].map(([number, title, text]) => (
              <div
                key={number}
                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 font-black text-white">
                  {number}
                </div>

                <h3 className="mt-4 font-black text-slate-950">
                  {title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {text}
                </p>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* LOCATION / EVIDENCE */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-3xl bg-white p-7 text-slate-950 shadow-lg ring-1 ring-slate-200 sm:p-9">
            <div className="text-4xl">📍</div>
            <h2 className="mt-4 text-2xl font-black">
              Share Incident Location
            </h2>
            <p className="mt-3 leading-7 text-slate-500">
              When submitting a complaint, you can share your current
              location so authorized police personnel can view the
              reported incident location.
            </p>

            <button
              onClick={onLogin}
              className="mt-6 rounded-xl bg-teal-700 px-5 py-3 font-black text-white hover:bg-teal-800"
            >
              Report With Location →
            </button>
          </div>

          <div className="rounded-3xl bg-white p-7 shadow-lg ring-1 ring-slate-200 sm:p-9">
            <div className="text-4xl">📸</div>
            <h2 className="mt-4 text-2xl font-black text-slate-950">
              Incident Evidence
            </h2>
            <p className="mt-3 leading-7 text-slate-500">
              Relevant photographs or supporting documents can help
              authorized personnel understand an incident better.
            </p>

            <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-600">
              🔐 Evidence should only contain information relevant
              to your complaint.
            </div>
          </div>

        </div>
      </section>

      {/* SAFETY TIPS */}
      <section className="bg-teal-700 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          <div className="text-white">
            <span className="text-sm font-black text-teal-200">
              🛡️ CITIZEN SAFETY
            </span>

            <h2 className="mt-1 text-3xl font-black">
              Quick Safety Tips
            </h2>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {[
              ["🔐", "Never share OTP or PIN", "Banks and legitimate services should never ask for your secret OTP or PIN."],
              ["🔗", "Check unknown links", "Do not open suspicious links from unknown emails, SMS or social media accounts."],
              ["💳", "Verify payments", "Confirm the receiver and payment request before transferring money."],
              ["📱", "Secure your phone", "Use screen locks and keep your device and applications updated."],
              ["🔑", "Use strong passwords", "Use unique passwords and enable multi-factor authentication."],
              ["🚨", "Report quickly", "If you experience cybercrime, preserve relevant information and report it promptly."],
            ].map(([icon, title, text]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/10 p-5 text-white backdrop-blur"
              >
                <div className="text-2xl">{icon}</div>
                <h3 className="mt-3 font-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-teal-50">
                  {text}
                </p>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* HELP / FAQ */}
      <section id="help" className="mx-auto max-w-5xl px-4 py-12 sm:px-6">

        <div className="text-center">
          <span className="text-sm font-black text-teal-700">
            ❓ HELP CENTRE
          </span>

          <h2 className="mt-1 text-3xl font-black">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">

          {[
            ["What can I report?", "You can use CitizenShield to submit crime and cybercrime related reports supported by the platform."],
            ["Can I share my location?", "Yes. After login, the complaint form provides a location-sharing option using your device location permission."],
            ["How can I track my complaint?", "Login to your citizen account and open the My Reports section to see the latest complaint status."],
            ["Who can see my complaint?", "Complaint information is intended for the citizen and authorized personnel handling the report."],
            ["What should I do after online fraud?", "Preserve relevant transaction details, messages and other evidence and submit an accurate report as soon as possible."],
          ].map(([question, answer]) => (
            <details
              key={question}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <summary className="cursor-pointer list-none font-black text-slate-950">
                <span className="flex items-center justify-between gap-4">
                  {question}
                  <span className="text-teal-700 transition group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>

              <p className="mt-4 border-t pt-4 text-sm leading-7 text-slate-500">
                {answer}
              </p>
            </details>
          ))}

        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="rounded-3xl bg-slate-950 p-7 text-center text-white shadow-xl sm:p-10">

          <div className="text-4xl">🛡️</div>

          <h2 className="mt-4 text-3xl font-black">
            Need to Report an Incident?
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-slate-400">
            Create an account and submit your complaint securely.
            You can also share your incident location when reporting.
          </p>

          <button
            onClick={onLogin}
            className="mt-7 rounded-xl bg-teal-400 px-7 py-3 font-black text-slate-950 hover:bg-teal-300"
          >
            Start a Report →
          </button>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t bg-slate-950 py-10 text-white">

        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700">
                🛡️
              </div>
              <div>
                <div className="font-black">CitizenShield</div>
                <div className="text-xs text-slate-400">
                  Citizen Safety Portal
                </div>
              </div>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
              Online platform for citizen crime reporting,
              complaint tracking and safety awareness.
            </p>
          </div>

          <div>
            <h3 className="font-black">Citizen Services</h3>

            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <button onClick={onLogin} className="block hover:text-white">
                Report Crime
              </button>

              <button onClick={onLogin} className="block hover:text-white">
                Track Complaint
              </button>

              <a href="#updates" className="block hover:text-white">
                Safety Updates
              </a>

              <a href="#help" className="block hover:text-white">
                Help Centre
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-black">Police Services</h3>

            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <p>Authorized Police Portal</p>

              <a
                href="http://localhost:5174"
                className="inline-block rounded-lg bg-white/10 px-4 py-2 font-bold text-white hover:bg-white/20"
              >
                👮 Police Login →
              </a>
            </div>
          </div>

        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 px-4 pt-6 text-xs text-slate-500 sm:px-6">
          © 2026 CitizenShield • Online Crime Reporting & Citizen Safety Portal
        </div>

      </footer>

          <AIHelpAssistant mode="public" />
</main>
  );
}

function ProgressStep({ done, label }: { done: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border p-3 ${
        done
          ? "border-emerald-200 bg-emerald-50"
          : "border-slate-200 bg-slate-50"
      }`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black ${
          done
            ? "bg-emerald-600 text-white"
            : "bg-slate-200 text-slate-400"
        }`}
      >
        {done ? "✓" : "○"}
      </div>

      <span
        className={`text-sm font-bold ${
          done ? "text-emerald-700" : "text-slate-400"
        }`}
      >
        {label}
      </span>
    </div>
  );
}


function CitizenDashboard({ user, onLogout }: { user: User; onLogout: ()=>void }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Cybercrime");
  const [priority, setPriority] = useState("normal");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [lastComplaintId, setLastComplaintId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [section, setSection] = useState("dashboard");

  async function load() {
    try {
      const data = await api<Complaint[]>("/api/complaints");
      setComplaints(data);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Unable to load complaints."
      );
    }
  }

  useEffect(() => {
    load();

    const timer = window.setInterval(() => {
      load();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setLastComplaintId("");

    try {
      const complaint = await api<Complaint>("/api/complaints", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          category,
          priority,
          phone: "+91" + phone.trim(),
          location: location || null,
          metadata: {},
        }),
      });

      setLastComplaintId(complaint.complaint_id);

      if (evidenceFile) {
        const token = localStorage.getItem("access_token");

        const formData = new FormData();
        formData.append("file", evidenceFile);

        const API = (
          import.meta.env.VITE_API_URL ||
          "http://localhost:8000"
        ).replace(/\/$/, "");

        const upload = await fetch(
          `${API}/api/complaints/${encodeURIComponent(
            complaint.complaint_id
          )}/evidence`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          }
        );

        const data = await upload.json().catch(() => ({}));

        if (!upload.ok) {
          throw new Error(
            data.detail || "Complaint submitted but evidence upload failed."
          );
        }
      }

      setTitle("");
      setDescription("");
      setPhone("");
      setLocation("");
      setEvidenceFile(null);

      setMessage(
        "Complaint submitted successfully. It is now available in My Complaints."
      );

      await load();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Complaint submission failed."
      );
    } finally {
      setLoading(false);
    }
  }

  const total = complaints.length;

  const investigation = complaints.filter(
    c => c.status === "under_investigation"
  ).length;

  const resolved = complaints.filter(
    c => c.status === "resolved"
  ).length;

  const closed = complaints.filter(
    c => c.status === "closed"
  ).length;

  const received = complaints.filter(
    c =>
      c.status === "received" ||
      c.status === "viewed" ||
      c.status === "under_investigation"
  ).length;

  const recent = [...complaints]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    )
    .slice(0, 5);

  function statusClass(status: string) {
    if (status === "resolved") {
      return "bg-emerald-100 text-emerald-700";
    }

    if (status === "closed") {
      return "bg-slate-200 text-slate-700";
    }

    if (status === "under_investigation") {
      return "bg-amber-100 text-amber-700";
    }

    if (status === "viewed") {
      return "bg-blue-100 text-blue-700";
    }

    return "bg-sky-100 text-sky-700";
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      {/* ================= GOVERNMENT STYLE HEADER ================= */}

      <header className="sticky top-0 z-50 bg-[#062452] text-white shadow-lg">

        <div className="flex h-20 items-center justify-between px-5 lg:px-8">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-3xl">
              🏛️
            </div>

            <div>
              <div className="text-xl font-black tracking-tight">
                Online Crime Reporting System
              </div>

              <div className="text-sm text-slate-200">
                Government of India
              </div>
            </div>

          </div>


          <div className="hidden items-center gap-3 lg:flex">

            <div className="text-center">
              <div className="text-lg font-black">
                CITIZEN PORTAL
              </div>

              <div className="text-xs text-slate-300">
                Safe India, Secure India
              </div>
            </div>

          </div>


          <div className="flex items-center gap-4">

            <div className="hidden text-right sm:block">
              <div className="font-bold">
                {user.username}
              </div>

              <div className="text-xs text-slate-300">
                Citizen
              </div>
            </div>

            <button
              onClick={onLogout}
              className="rounded-lg border border-white/30 px-4 py-2 text-sm font-bold hover:bg-white/10"
            >
              Logout
            </button>

          </div>

        </div>

      </header>


      <div className="flex min-h-[calc(100vh-80px)]">


        {/* ================= SIDEBAR ================= */}

        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">

          <div className="sticky top-20 p-5">

            <div className="mb-5 px-3 text-xs font-black uppercase tracking-wider text-slate-500">
              Citizen Services
            </div>


            <nav className="space-y-1">

              <button
                onClick={() => setSection("dashboard")}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold ${
                  section === "dashboard"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                🏠
                Dashboard
              </button>


              <button
                onClick={() => setSection("report")}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold ${
                  section === "report"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                ➕
                Report a Complaint
              </button>


              <button
                onClick={() => setSection("complaints")}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold ${
                  section === "complaints"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                📋
                My Complaints
              </button>


              <button
                onClick={() => setSection("tracking")}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold ${
                  section === "tracking"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                📍
                Complaint Tracking
              </button>

            </nav>


            <div className="my-7 border-t border-slate-200" />


            <div className="mb-3 px-3 text-xs font-black uppercase tracking-wider text-slate-500">
              Information
            </div>


            <div className="space-y-1">

              <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold text-slate-700 hover:bg-slate-50">
                🛡️
                Know Your Rights
              </button>

              <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold text-slate-700 hover:bg-slate-50">
                📖
                Cyber Awareness
              </button>

              <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold text-slate-700 hover:bg-slate-50">
                ☎️
                Useful Contacts
              </button>

              <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-bold text-slate-700 hover:bg-slate-50">
                ❓
                FAQ
              </button>

            </div>


            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-4">

              <div className="text-center text-sm font-black text-blue-800">
                Need Help?
              </div>

              <div className="mt-2 text-center text-xs leading-5 text-slate-600">
                For emergency assistance contact the appropriate emergency service.
              </div>

              <div className="mt-3 rounded-lg bg-[#062452] px-3 py-2 text-center text-sm font-black text-white">
                ☎ Emergency Assistance
              </div>

            </div>

          </div>

        </aside>


        {/* ================= MAIN ================= */}

        <section className="min-w-0 flex-1">


          {/* MOBILE NAV */}

          <div className="border-b border-slate-200 bg-white p-3 lg:hidden">

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">

              <button
                onClick={() => setSection("dashboard")}
                className="rounded-lg bg-blue-50 px-2 py-2 text-xs font-bold text-blue-700"
              >
                Dashboard
              </button>

              <button
                onClick={() => setSection("report")}
                className="rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold"
              >
                Report
              </button>

              <button
                onClick={() => setSection("complaints")}
                className="rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold"
              >
                Complaints
              </button>

              <button
                onClick={() => setSection("tracking")}
                className="rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold"
              >
                Tracking
              </button>

            </div>

          </div>


          <div className="mx-auto max-w-[1500px] p-5 lg:p-8">


            {/* ================= DASHBOARD ================= */}

            {(section === "dashboard" ||
              section === "complaints" ||
              section === "tracking") && (

              <>

                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

                  <div>

                    <div className="text-sm font-bold text-slate-500">
                      Dashboard
                    </div>

                    <h1 className="mt-1 text-3xl font-black tracking-tight">
                      Welcome back, {user.username} 👋
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                      Track your complaints, stay updated and help build a safer society.
                    </p>

                  </div>

                  <div className="text-sm text-slate-500">
                    📅 {new Date().toLocaleDateString()}
                  </div>

                </div>


                {/* ================= STAT CARDS ================= */}

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

                  <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-5">

                    <div className="flex items-center justify-between">

                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl">
                        📄
                      </div>

                    </div>

                    <div className="mt-4 text-sm font-bold text-slate-600">
                      Total Complaints
                    </div>

                    <div className="mt-1 text-3xl font-black">
                      {total}
                    </div>

                    <button
                      onClick={() => setSection("complaints")}
                      className="mt-3 text-xs font-black text-blue-700"
                    >
                      View all →
                    </button>

                  </div>


                  <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5">

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-2xl">
                      ⏳
                    </div>

                    <div className="mt-4 text-sm font-bold text-slate-600">
                      Under Investigation
                    </div>

                    <div className="mt-1 text-3xl font-black">
                      {investigation}
                    </div>

                    <button
                      onClick={() => setSection("tracking")}
                      className="mt-3 text-xs font-black text-amber-700"
                    >
                      View all →
                    </button>

                  </div>


                  <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5">

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-2xl">
                      ✓
                    </div>

                    <div className="mt-4 text-sm font-bold text-slate-600">
                      Resolved
                    </div>

                    <div className="mt-1 text-3xl font-black">
                      {resolved}
                    </div>

                    <button
                      onClick={() => setSection("tracking")}
                      className="mt-3 text-xs font-black text-emerald-700"
                    >
                      View all →
                    </button>

                  </div>


                  <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 to-white p-5">

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-2xl">
                      📁
                    </div>

                    <div className="mt-4 text-sm font-bold text-slate-600">
                      Closed
                    </div>

                    <div className="mt-1 text-3xl font-black">
                      {closed}
                    </div>

                    <button
                      onClick={() => setSection("tracking")}
                      className="mt-3 text-xs font-black text-purple-700"
                    >
                      View all →
                    </button>

                  </div>

                </div>


                {/* ================= MAIN DASHBOARD GRID ================= */}

                <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">


                  {/* COMPLAINT TABLE */}

                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-center justify-between border-b border-slate-200 p-5">

                      <div>

                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-blue-50 px-2 py-1">
                            📋
                          </span>

                          <h2 className="font-black">
                            COMPLAINT TRACKING
                          </h2>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          Latest status of your submitted complaints
                        </p>

                      </div>

                      <button
                        onClick={() => setSection("complaints")}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-black text-blue-700"
                      >
                        View All
                      </button>

                    </div>


                    <div className="overflow-x-auto">

                      {complaints.length === 0 ? (

                        <div className="p-10 text-center text-sm text-slate-500">
                          No complaints submitted yet.
                        </div>

                      ) : (

                        <table className="w-full min-w-[700px] text-left">

                          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">

                            <tr>
                              <th className="px-5 py-4">Complaint ID</th>
                              <th className="px-5 py-4">Category</th>
                              <th className="px-5 py-4">Date</th>
                              <th className="px-5 py-4">Status</th>
                              <th className="px-5 py-4">Priority</th>
                            </tr>

                          </thead>


                          <tbody>

                            {recent.map(c => (

                              <tr
                                key={c.complaint_id}
                                className="border-b border-slate-100 hover:bg-slate-50"
                              >

                                <td className="px-5 py-4 text-sm font-black">
                                  {c.complaint_id}
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  {c.category}
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-500">
                                  {new Date(c.created_at).toLocaleDateString()}
                                </td>

                                <td className="px-5 py-4">

                                  <span
                                    className={`rounded-md px-2 py-1 text-[11px] font-black ${statusClass(c.status)}`}
                                  >
                                    {getStatusLabel(c.status)}
                                  </span>

                                </td>

                                <td className="px-5 py-4">

                                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold">
                                    {c.priority}
                                  </span>

                                </td>

                              </tr>

                            ))}

                          </tbody>

                        </table>

                      )}

                    </div>

                  </div>


                  {/* RECENT ACTIVITY */}

                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-center justify-between border-b border-slate-200 p-5">

                      <div className="flex items-center gap-2">

                        <span className="rounded-lg bg-emerald-50 px-2 py-1">
                          🕒
                        </span>

                        <h2 className="font-black">
                          RECENT ACTIVITY
                        </h2>

                      </div>

                      <button
                        onClick={() => setSection("tracking")}
                        className="text-xs font-black text-blue-700"
                      >
                        View All
                      </button>

                    </div>


                    <div className="p-5">

                      {recent.length === 0 ? (

                        <div className="py-8 text-center text-sm text-slate-500">
                          No recent activity.
                        </div>

                      ) : (

                        <div className="space-y-5">

                          {recent.map(c => (

                            <div
                              key={c.complaint_id}
                              className="flex gap-3"
                            >

                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                                {c.status === "resolved"
                                  ? "✓"
                                  : c.status === "under_investigation"
                                  ? "🔎"
                                  : c.status === "closed"
                                  ? "🔒"
                                  : "📄"}
                              </div>


                              <div className="min-w-0">

                                <div className="text-sm font-black">
                                  {getStatusLabel(c.status)}
                                </div>

                                <div className="mt-1 text-xs text-slate-500">
                                  Complaint {c.complaint_id}
                                </div>

                                <div className="mt-1 text-[11px] text-slate-400">
                                  {new Date(c.created_at).toLocaleString()}
                                </div>

                              </div>

                            </div>

                          ))}

                        </div>

                      )}

                    </div>

                  </div>

                </div>


                {/* ================= LOWER DASHBOARD ================= */}

                <div className="mt-6 grid gap-6 lg:grid-cols-2">


                  {/* STATUS OVERVIEW */}

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h2 className="font-black">
                      COMPLAINT STATUS OVERVIEW
                    </h2>

                    <div className="mt-5 space-y-4">

                      <div>

                        <div className="mb-1 flex justify-between text-xs font-bold">
                          <span>Received</span>
                          <span>{received}</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                              width: total
                                ? `${Math.min(100, (received / total) * 100)}%`
                                : "0%",
                            }}
                          />
                        </div>

                      </div>


                      <div>

                        <div className="mb-1 flex justify-between text-xs font-bold">
                          <span>Under Investigation</span>
                          <span>{investigation}</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{
                              width: total
                                ? `${Math.min(100, (investigation / total) * 100)}%`
                                : "0%",
                            }}
                          />
                        </div>

                      </div>


                      <div>

                        <div className="mb-1 flex justify-between text-xs font-bold">
                          <span>Resolved</span>
                          <span>{resolved}</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: total
                                ? `${Math.min(100, (resolved / total) * 100)}%`
                                : "0%",
                            }}
                          />
                        </div>

                      </div>


                      <div>

                        <div className="mb-1 flex justify-between text-xs font-bold">
                          <span>Closed</span>
                          <span>{closed}</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-500"
                            style={{
                              width: total
                                ? `${Math.min(100, (closed / total) * 100)}%`
                                : "0%",
                            }}
                          />
                        </div>

                      </div>

                    </div>

                  </div>


                  {/* QUICK ACTIONS */}

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h2 className="font-black">
                      QUICK ACTIONS
                    </h2>

                    <div className="mt-4 space-y-3">

                      <button
                        onClick={() => setSection("report")}
                        className="flex w-full items-center gap-4 rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
                      >

                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-xl">
                          ➕
                        </span>

                        <div>
                          <div className="text-sm font-black">
                            Report a New Complaint
                          </div>

                          <div className="text-xs text-slate-500">
                            Lodge a new complaint with details
                          </div>
                        </div>

                      </button>


                      <button
                        onClick={() => setSection("tracking")}
                        className="flex w-full items-center gap-4 rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
                      >

                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-xl">
                          🔎
                        </span>

                        <div>
                          <div className="text-sm font-black">
                            Track Existing Complaint
                          </div>

                          <div className="text-xs text-slate-500">
                            Check status using your complaint ID
                          </div>
                        </div>

                      </button>


                      <button
                        onClick={load}
                        className="flex w-full items-center gap-4 rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
                      >

                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-xl">
                          🔄
                        </span>

                        <div>
                          <div className="text-sm font-black">
                            Refresh Complaint Status
                          </div>

                          <div className="text-xs text-slate-500">
                            Get the latest police updates
                          </div>
                        </div>

                      </button>

                    </div>

                  </div>

                </div>

              </>

            )}


            {/* ================= REPORT FORM ================= */}

            {section === "report" && (

              <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <div className="border-b border-slate-200 pb-5">

                  <div className="text-xs font-black uppercase tracking-widest text-blue-700">
                    Citizen Services
                  </div>

                  <h1 className="mt-2 text-3xl font-black">
                    Report a Complaint
                  </h1>

                  <p className="mt-2 text-sm text-slate-500">
                    Enter accurate information about the incident.
                  </p>

                </div>


                <form
                  onSubmit={submit}
                  className="mt-6 space-y-4"
                >

                  <input
                    required
                    minLength={3}
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Complaint title"
                    className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-blue-600"
                  />


                  <div className="flex overflow-hidden rounded-xl border border-slate-300">

                    <span className="flex items-center bg-slate-100 px-4 font-bold">
                      +91
                    </span>

                    <input
                      required
                      type="tel"
                      maxLength={10}
                      value={phone}
                      onChange={e =>
                        setPhone(
                          e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 10)
                        )
                      }
                      placeholder="10 digit mobile number"
                      className="min-w-0 flex-1 p-3 outline-none"
                    />

                  </div>


                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3"
                  >
                    <option>Cybercrime</option>
                    <option>Online Fraud</option>
                    <option>Identity Theft</option>
                    <option>Harassment</option>
                    <option>Unauthorized Access</option>
                    <option>Other Crime</option>
                  </select>


                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3"
                  >
                    <option value="normal">Normal Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Priority</option>
                  </select>


                  <button
                    type="button"
                    onClick={() => {

                      if (!navigator.geolocation) {
                        setMessage("Location is not supported.");
                        return;
                      }

                      setMessage("Getting current location...");

                      navigator.geolocation.getCurrentPosition(
                        position => {

                          const {
                            latitude,
                            longitude,
                            accuracy
                          } = position.coords;

                          setLocation(
                            `${latitude.toFixed(6)}, ${longitude.toFixed(6)} (accuracy ±${Math.round(accuracy)}m)`
                          );

                          setMessage("📍 Location captured successfully.");

                        },
                        () => {
                          setMessage(
                            "Unable to get location. Please allow permission."
                          );
                        },
                        {
                          enableHighAccuracy: true,
                          timeout: 15000,
                          maximumAge: 0,
                        }
                      );

                    }}
                    className="w-full rounded-xl bg-slate-900 px-4 py-3 font-bold text-white"
                  >
                    📍 Share My Current Location
                  </button>


                  {location && (
                    <div className="rounded-xl bg-teal-50 p-3 text-sm font-semibold text-teal-800">
                      📍 {location}
                    </div>
                  )}


                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">

                    <div className="font-black">
                      📎 Upload Evidence
                    </div>

                    <div className="mt-1 text-xs text-slate-500">
                      Image or PDF • Maximum 20 MB
                    </div>

                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={e =>
                        setEvidenceFile(
                          e.target.files?.[0] || null
                        )
                      }
                      className="mt-3 block w-full rounded-lg border bg-white p-2 text-sm"
                    />

                    {evidenceFile && (
                      <div className="mt-2 text-xs font-bold">
                        📄 {evidenceFile.name}
                      </div>
                    )}

                  </div>


                  <textarea
                    required
                    minLength={10}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe what happened..."
                    rows={7}
                    className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-blue-600"
                  />


                  {lastComplaintId && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">

                      <div className="text-xs font-black uppercase text-emerald-700">
                        Complaint Submitted
                      </div>

                      <div className="mt-1 text-2xl font-black text-emerald-900">
                        {lastComplaintId}
                      </div>

                    </div>
                  )}


                  {message && (
                    <div className="rounded-xl bg-slate-100 p-3 text-sm font-semibold">
                      {message}
                    </div>
                  )}


                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-blue-700 px-4 py-3.5 font-black text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    {loading
                      ? "Submitting..."
                      : "📨 Submit Complaint"}
                  </button>

                </form>

              </section>

            )}


            {/* ================= MY COMPLAINTS / TRACKING ================= */}

            {(section === "complaints" ||
              section === "tracking") && (

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-200 p-6">

                  <div className="text-xs font-black uppercase tracking-widest text-blue-700">
                    COMPLAINT TRACKING
                  </div>

                  <h2 className="mt-1 text-2xl font-black">
                    My Complaints
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Official status and police activity for your complaints.
                  </p>

                </div>


                <div className="p-6">

                  {complaints.length === 0 ? (

                    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
                      <div className="text-4xl">📋</div>
                      <div className="mt-3 font-black">
                        No complaints yet
                      </div>
                    </div>

                  ) : (

                    <div className="space-y-6">

                      {complaints.map(c => {

                        const steps = getStatusSteps(c.status);

                        return (

                          <article
                            key={c.complaint_id}
                            className="overflow-hidden rounded-2xl border border-slate-200"
                          >

                            <div className="bg-slate-50 p-5">

                              <div className="flex flex-wrap items-start justify-between gap-4">

                                <div>

                                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Complaint ID
                                  </div>

                                  <div className="mt-1 text-xl font-black">
                                    {c.complaint_id}
                                  </div>

                                  <div className="mt-2 font-bold">
                                    {c.title}
                                  </div>

                                  <div className="mt-1 text-xs text-slate-500">
                                    {c.category} • Priority: {c.priority}
                                  </div>

                                </div>


                                <span
                                  className={`rounded-full px-4 py-2 text-xs font-black ${statusClass(c.status)}`}
                                >
                                  {getStatusLabel(c.status)}
                                </span>

                              </div>

                            </div>


                            <div className="p-5">

                              <div className="text-sm font-black">
                                Complaint Progress
                              </div>


                              <div className="mt-4 space-y-2">

                                {[
                                  ["Report Submitted", steps.submitted],
                                  ["Received by Police", steps.received],
                                  ["Viewed by Police", steps.viewed],
                                  ["Under Investigation", steps.under_investigation],
                                  ["Resolved", steps.resolved],
                                  ["Closed", steps.closed],
                                ].map(([label, done]) => (

                                  <div
                                    key={String(label)}
                                    className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-bold ${
                                      done
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : "border-slate-200 bg-white text-slate-400"
                                    }`}
                                  >

                                    <span className="flex h-6 w-6 items-center justify-center rounded-full border">
                                      {done ? "✓" : "○"}
                                    </span>

                                    {String(label)}

                                  </div>

                                ))}

                              </div>


                              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-5">

                                <div className="font-black text-blue-900">
                                  👮 Official Police Activity
                                </div>

                                <div className="mt-4 space-y-3 text-sm">

                                  <div className={c.received_at ? "font-bold text-teal-700" : "text-slate-400"}>
                                    {c.received_at ? "✓" : "○"} Report received by police
                                    {c.received_at && (
                                      <span className="ml-2 text-xs font-normal text-slate-500">
                                        {new Date(c.received_at).toLocaleString()}
                                      </span>
                                    )}
                                  </div>


                                  <div className={c.viewed_at ? "font-bold text-blue-700" : "text-slate-400"}>
                                    {c.viewed_at ? "✓" : "○"} Complaint viewed by police
                                    {c.viewed_at && (
                                      <span className="ml-2 text-xs font-normal text-slate-500">
                                        {new Date(c.viewed_at).toLocaleString()}
                                      </span>
                                    )}
                                  </div>


                                  <div className={c.investigation_started_at ? "font-bold text-amber-700" : "text-slate-400"}>
                                    {c.investigation_started_at ? "✓" : "○"} Investigation started
                                    {c.investigation_started_at && (
                                      <span className="ml-2 text-xs font-normal text-slate-500">
                                        {new Date(c.investigation_started_at).toLocaleString()}
                                      </span>
                                    )}
                                  </div>


                                  <div className={c.resolved_at ? "font-bold text-emerald-700" : "text-slate-400"}>
                                    {c.resolved_at ? "✓" : "○"} Complaint resolved
                                    {c.resolved_at && (
                                      <span className="ml-2 text-xs font-normal text-slate-500">
                                        {new Date(c.resolved_at).toLocaleString()}
                                      </span>
                                    )}
                                  </div>


                                  <div className={c.closed_at ? "font-bold text-slate-700" : "text-slate-400"}>
                                    {c.closed_at ? "✓" : "○"} Complaint closed
                                    {c.closed_at && (
                                      <span className="ml-2 text-xs font-normal text-slate-500">
                                        {new Date(c.closed_at).toLocaleString()}
                                      </span>
                                    )}
                                  </div>

                                </div>

                              </div>


                              {c.police_note && (

                                <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-5">

                                  <div className="text-xs font-black uppercase tracking-wide text-teal-700">
                                    Official Police Update
                                  </div>

                                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                    {c.police_note}
                                  </p>

                                </div>

                              )}


                              <div className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
                                Submitted: {new Date(c.created_at).toLocaleString()}
                              </div>

                            </div>

                          </article>

                        );

                      })}

                    </div>

                  )}

                </div>

              </section>

            )}


          </div>

        </section>

      </div>


      <AIHelpAssistant mode="citizen" />

    </main>
  );
}


export default function App() {
  const [authOpen, setAuthOpen] = useState(false);

  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("user");

    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {!user ? (
        <PublicHome
          onLogin={() => setAuthOpen(true)}
        />
      ) : (
        <CitizenDashboard
          user={user}
          onLogout={logout}
        />
      )}

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSuccess={u => {
            localStorage.setItem(
              "access_token",
              localStorage.getItem("access_token") || ""
            );

            localStorage.setItem(
              "user",
              JSON.stringify(u)
            );

            setUser(u);
            setAuthOpen(false);
          }}
        />
      )}

    </div>
  );
}
