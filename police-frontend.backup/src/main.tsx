import React, { FormEvent, useState } from "react";
import { createRoot } from "react-dom/client";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

type Officer = {
  id: number;
  username: string;
  name: string;
  email: string;
  role: string;
};

type LoginResponse = {
  access_token: string;
  user: Officer;
};

function PoliceLogin({
  onLogin,
}: {
  onLogin: (data: LoginResponse) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/police/login?username=${encodeURIComponent(
          username
        )}&password=${encodeURIComponent(password)}`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Invalid police username or password"
        );
      }

      localStorage.setItem("police_token", data.access_token);
      localStorage.setItem("police_user", JSON.stringify(data.user));

      onLogin(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Police login failed"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleLogin}>
        <div className="police-icon">👮</div>

        <h1>Police Portal</h1>

        <p className="subtitle">
          Authorized Police Personnel Only
        </p>

        <label>Police Username</label>

        <input
          type="text"
          value={username}
          onChange={(event) =>
            setUsername(event.target.value)
          }
          placeholder="Enter police username"
          autoComplete="username"
          required
        />

        <label>Password</label>

        <input
          type="password"
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          placeholder="Enter police password"
          autoComplete="current-password"
          required
        />

        {error && (
          <div className="error-box">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Police Login"}
        </button>

        <p className="security-note">
          Police accounts are created by an authorized administrator.
        </p>
      </form>
    </div>
  );
}

type Case = {
  complaint_id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
};

function PoliceDashboard({
  officer,
  onLogout,
}: {
  officer: Officer;
  onLogout: () => void;
}) {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCases() {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("police_token");
      const response = await fetch(`${API_URL}/api/police/cases`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Unable to load cases");
      setCases(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load cases");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCases(); }, []);

  return (
    <div className="dashboard">

      <header className="topbar">
        <div>
          <h2>Police Investigation Portal</h2>
          <span>
            Authorized Officer Dashboard
          </span>
        </div>

        <div className="officer-area">
          <div>
            <strong>{officer.username}</strong>
            <small>{officer.name}</small>
          </div>

          <button
            className="logout-button"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">

        <section className="welcome-card">
          <h1>
            Welcome, {officer.name}
          </h1>

          <p>
            Manage citizen crime reports,
            review evidence and update
            investigation status.
          </p>
        </section>

        <section className="stats">

          <div className="stat-card">
            <span>New Reports</span>
            <strong>{cases.filter(c => c.status === "submitted").length}</strong>
          </div>

          <div className="stat-card">
            <span>Under Investigation</span>
            <strong>{cases.filter(c => c.status === "under_investigation").length}</strong>
          </div>

          <div className="stat-card">
            <span>High Priority</span>
            <strong>{cases.filter(c => c.priority === "high" || c.priority === "urgent").length}</strong>
          </div>

          <div className="stat-card">
            <span>Closed Cases</span>
            <strong>{cases.filter(c => c.status === "closed").length}</strong>
          </div>

        </section>

        <section className="reports-card">

          <div className="section-header">
            <div>
              <h2>Citizen Crime Reports</h2>
              <p>
                Reports assigned to your
                station will appear here.
              </p>
            </div>

            <button className="refresh-button" onClick={loadCases}>
              Refresh
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}
          {loading ? (
            <div className="empty-state"><h3>Loading reports...</h3></div>
          ) : cases.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><h3>No reports yet</h3><p>New citizen complaints will appear here.</p></div>
          ) : (
            <div className="case-list">
              {cases.map((item) => (
                <article className="case-row" key={item.complaint_id}>
                  <div><strong>{item.title}</strong><p>{item.complaint_id} • {item.category}</p></div>
                  <div className="case-meta"><span>{item.priority}</span><span>{item.status}</span></div>
                </article>
              ))}
            </div>
          )}

        </section>

      </main>
    </div>
  );
}

function App() {
  const [officer, setOfficer] =
    useState<Officer | null>(() => {
      const saved =
        localStorage.getItem("police_user");

      if (!saved) {
        return null;
      }

      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    });

  function logout() {
    localStorage.removeItem("police_token");
    localStorage.removeItem("police_user");

    setOfficer(null);
  }

  if (!officer) {
    return (
      <PoliceLogin
        onLogin={(data) => {
          setOfficer(data.user);
        }}
      />
    );
  }

  return (
    <PoliceDashboard
      officer={officer}
      onLogout={logout}
    />
  );
}

const css = `
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family:
    Inter,
    Arial,
    sans-serif;
  background: #f1f5f9;
  color: #0f172a;
}

button,
input {
  font: inherit;
}

.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    linear-gradient(
      135deg,
      #020617,
      #0f172a,
      #164e63
    );
}

.login-card {
  width: 100%;
  max-width: 430px;
  padding: 36px;
  border-radius: 24px;
  background: white;
  box-shadow:
    0 25px 70px rgba(0, 0, 0, 0.35);
}

.police-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 18px;
  border-radius: 18px;
  background: #0f172a;
  font-size: 32px;
}

.login-card h1 {
  margin: 0;
  text-align: center;
  font-size: 30px;
}

.subtitle {
  margin: 8px 0 28px;
  text-align: center;
  color: #64748b;
}

.login-card label {
  display: block;
  margin: 16px 0 7px;
  font-weight: 700;
  font-size: 14px;
}

.login-card input {
  width: 100%;
  padding: 13px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 11px;
  outline: none;
}

.login-card input:focus {
  border-color: #0f766e;
  box-shadow:
    0 0 0 3px rgba(15, 118, 110, 0.12);
}

.login-card button {
  width: 100%;
  margin-top: 22px;
  padding: 14px;
  border: 0;
  border-radius: 11px;
  background: #0f766e;
  color: white;
  font-weight: 800;
  cursor: pointer;
}

.login-card button:hover {
  background: #115e59;
}

.login-card button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-box {
  margin-top: 16px;
  padding: 12px;
  border-radius: 10px;
  background: #fee2e2;
  color: #991b1b;
  font-size: 14px;
  font-weight: 600;
}

.security-note {
  margin-top: 20px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

.dashboard {
  min-height: 100vh;
  background: #f1f5f9;
}

.topbar {
  min-height: 78px;
  padding: 16px 28px;
  background: #020617;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.topbar h2 {
  margin: 0 0 4px;
}

.topbar span {
  color: #94a3b8;
  font-size: 13px;
}

.officer-area {
  display: flex;
  align-items: center;
  gap: 18px;
}

.officer-area div {
  text-align: right;
}

.officer-area small {
  display: block;
  color: #94a3b8;
  margin-top: 3px;
}

.logout-button {
  padding: 10px 16px;
  border: 0;
  border-radius: 9px;
  background: #dc2626;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.dashboard-main {
  width: min(1200px, 100%);
  margin: auto;
  padding: 30px;
}

.welcome-card,
.reports-card {
  background: white;
  border-radius: 18px;
  padding: 26px;
  box-shadow:
    0 8px 30px rgba(15, 23, 42, 0.06);
}

.welcome-card h1 {
  margin: 0 0 8px;
}

.welcome-card p,
.reports-card p {
  color: #64748b;
}

.stats {
  display: grid;
  grid-template-columns:
    repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 20px 0;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 22px;
  box-shadow:
    0 8px 30px rgba(15, 23, 42, 0.06);
}

.stat-card span {
  color: #64748b;
  font-size: 14px;
}

.stat-card strong {
  display: block;
  margin-top: 8px;
  font-size: 32px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-header h2 {
  margin-bottom: 0;
}

.refresh-button {
  padding: 10px 16px;
  border: 0;
  border-radius: 9px;
  background: #0f766e;
  color: white;
  font-weight: 700;
}

.case-list { display: grid; gap: 10px; margin-top: 18px; }\n.case-row { display:flex; justify-content:space-between; gap:16px; padding:16px; border:1px solid #e2e8f0; border-radius:12px; background:#f8fafc; }\n.case-row p { margin:5px 0 0; color:#64748b; font-size:13px; }\n.case-meta { display:flex; align-items:center; gap:8px; }\n.case-meta span { padding:5px 8px; border-radius:999px; background:#e2e8f0; font-size:11px; font-weight:700; }\n.empty-state {
  margin-top: 22px;
  padding: 55px 20px;
  border-radius: 14px;
  background: #f8fafc;
  text-align: center;
}

.empty-icon {
  font-size: 42px;
}

.empty-state h3 {
  margin-bottom: 5px;
}

@media (max-width: 800px) {
  .stats {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }

  .topbar {
    flex-direction: column;
    align-items: flex-start;
  }

  .officer-area {
    width: 100%;
    justify-content: space-between;
  }
}

@media (max-width: 500px) {
  .stats {
    grid-template-columns: 1fr;
  }

  .dashboard-main {
    padding: 16px;
  }

  .login-card {
    padding: 25px;
  }
}
`;

const style = document.createElement("style");
style.textContent = css;
document.head.appendChild(style);

createRoot(
  document.getElementById("root")!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
