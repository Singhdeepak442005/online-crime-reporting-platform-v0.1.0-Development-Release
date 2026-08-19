import React, { FormEvent, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const API_URL = (import.meta.env.VITE_API_URL || "https://asking-adrian-live-composer.trycloudflare.com").replace(/\/$/, "");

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

type Case = {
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
  viewed_by?: number | null;
  investigation_started_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  police_note?: string | null;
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
        `${API_URL}/api/police/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Invalid police username or password");
      }

      localStorage.setItem("police_token", data.access_token);
      localStorage.setItem("police_user", JSON.stringify(data.user));

      onLogin(data);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Police login failed"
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
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Enter police username"
          autoComplete="username"
          required
        />

        <label>Password</label>

        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter police password"
          autoComplete="current-password"
          required
        />

        {error && <div className="error-box">{error}</div>}

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Police Login"}
        </button>

        <p className="security-note">
          Police accounts are created by an authorized administrator.
        </p>
      </form>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) return "Not yet";
  return new Date(value).toLocaleString();
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    submitted: "Submitted",
    received: "Received",
    under_investigation: "Under Investigation",
    resolved: "Resolved",
    closed: "Closed",
  };

  return labels[status] || status;
}

function PoliceDashboard({
  officer,
  onLogout,
}: {
  officer: Officer;
  onLogout: () => void;
}) {
  const [cases, setCases] = useState<Case[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [noteValues, setNoteValues] = useState<Record<string, string>>({});

  async function loadCases() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("police_token");

      const response = await fetch(`${API_URL}/api/police/cases`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load cases");
      }

      setCases(data);

      const notes: Record<string, string> = {};
      data.forEach((item: Case) => {
        notes[item.complaint_id] = item.police_note || "";
      });
      setNoteValues(notes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load cases");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCases();
  }, []);

  async function updateCase(
    complaintId: string,
    action: "view" | "investigate" | "resolve" | "close"
  ) {
    setBusy(`${action}-${complaintId}`);
    setError("");

    try {
      const token = localStorage.getItem("police_token");

      if (action === "view") {
        const response = await fetch(
          `${API_URL}/api/police/cases/${encodeURIComponent(complaintId)}/view`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to mark case as viewed"
          );
        }

        setCases((previous) =>
          previous.map((item) =>
            item.complaint_id === complaintId ? data : item
          )
        );

        return;
      }

      const statusMap = {
        investigate: "under_investigation",
        resolve: "resolved",
        close: "closed",
      } as const;

      const response = await fetch(
        `${API_URL}/api/police/cases/${encodeURIComponent(complaintId)}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: statusMap[action],
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update case"
        );
      }

      const updatedCase = data.complaint || data;

      setCases((previous) =>
        previous.map((item) =>
          item.complaint_id === complaintId
            ? {
                ...item,
                ...updatedCase,
              }
            : item
        )
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Action failed"
      );
    } finally {
      setBusy("");
    }
  }

  async function saveNote(complaintId: string) {
    setBusy(`note-${complaintId}`);
    setError("");

    try {
      const token = localStorage.getItem("police_token");
      const note = noteValues[complaintId] || "";

      const response = await fetch(
        `${API_URL}/api/police/cases/${encodeURIComponent(complaintId)}/note`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            note,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save police note");
      }

      setCases((previous) =>
        previous.map((item) =>
          item.complaint_id === complaintId
            ? {
                ...item,
                ...data,
                police_note: data.police_note ?? note,
              }
            : item
        )
      );

      setNoteValues((previous) => ({
        ...previous,
        [complaintId]: data.police_note ?? note,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save note");
    } finally {
      setBusy("");
    }
  }

  const filteredCases = cases.filter((item) => {
    const q = searchQuery.trim().toLowerCase();

    if (!q) return true;

    return (
      item.complaint_id.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q)
    );
  });

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h2>Police Investigation Portal</h2>
          <span>Authorized Officer Dashboard</span>
        </div>

        <div className="officer-area">
          <div>
            <strong>{officer.username}</strong>
            <small>{officer.name}</small>
          </div>

          <button className="logout-button" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="welcome-card">
          <h1>Welcome, {officer.name}</h1>

          <p>
            Manage citizen crime reports, contact citizens and update
            investigation status.
          </p>
        </section>

        <section className="stats">
          <div className="stat-card">
            <span>New Reports</span>
            <strong>
              {cases.filter(
                (c) => c.status === "submitted" || c.status === "received"
              ).length}
            </strong>
          </div>

          <div className="stat-card">
            <span>Under Investigation</span>
            <strong>
              {
                cases.filter(
                  (c) => c.status === "under_investigation"
                ).length
              }
            </strong>
          </div>

          <div className="stat-card">
            <span>High Priority</span>
            <strong>
              {
                cases.filter(
                  (c) => c.priority === "high" || c.priority === "urgent"
                ).length
              }
            </strong>
          </div>

          <div className="stat-card">
            <span>Closed Cases</span>
            <strong>
              {cases.filter((c) => c.status === "closed").length}
            </strong>
          </div>
        </section>

        <section className="reports-card">
          <div className="section-header">
            <div>
              <h2>Citizen Crime Reports</h2>
              <p>
                Review reports and update their investigation status.
              </p>
            </div>

            <button className="refresh-button" onClick={loadCases}>
              Refresh
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}

          {loading ? (
            <div className="empty-state">
              <h3>Loading reports...</h3>
            </div>
          ) : cases.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No reports yet</h3>
              <p>New citizen complaints will appear here.</p>
            </div>
          ) : (
            <div className="case-list">
              <div className="complaint-search">
              <div className="complaint-search-title">
                🔎 Search Complaint
              </div>

              <div className="complaint-search-row">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter Complaint ID e.g. CR-D59E0AAC01"
                  className="complaint-search-input"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="complaint-search-clear"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="complaint-search-help">
                Search by Complaint ID, title, category or status.
              </div>

              {searchQuery && (
                <div className="complaint-search-count">
                  {filteredCases.length} complaint(s) found
                </div>
              )}
            </div>

            {filteredCases.length === 0 ? (
              <div className="empty-search-result">
                <div className="empty-search-icon">🔍</div>
                <strong>No complaint found</strong>
                <span>
                  No complaint matches "{searchQuery}".
                </span>
              </div>
            ) : (
              filteredCases.map((item) => (
                <article className="case-card" key={item.complaint_id}>
                  <div className="case-header">
                    <div>
                      <h3>{item.title}</h3>
                      <p>
                        {item.complaint_id} • {item.category}
                      </p>
                    </div>

                    <div className="case-meta">
                      <span>{item.priority}</span>
                      <span>{statusLabel(item.status)}</span>
                    </div>
                  </div>

                  <div className="contact-box">
                    <strong>📞 Citizen Contact</strong>

                    {item.phone ? (
                      <a href={`tel:${item.phone}`} className="phone-link">
                        {item.phone}
                      </a>
                    ) : (
                      <span className="missing-phone">
                        Phone number not provided
                      </span>
                    )}
                  </div>

                  <div className="contact-box">
                    <strong>📍 Citizen Location</strong>

                    {item.location ? (
                      <>
                        <span>{item.location}</span>

                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location.split(" (accuracy")[0])}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="phone-link"
                        >
                          🗺️ Open in Google Maps
                        </a>
                      </>
                    ) : (
                      <span className="missing-phone">
                        Location not provided
                      </span>
                    )}
                  </div>

                  <div className="timeline">
                    <div className={item.received_at ? "done" : ""}>
                      <strong>Report Received</strong>
                      <small>{formatDate(item.received_at)}</small>
                    </div>

                    <div className={item.viewed_at ? "done" : ""}>
                      <strong>Viewed by Police</strong>
                      <small>{formatDate(item.viewed_at)}</small>
                    </div>

                    <div
                      className={
                        item.investigation_started_at ? "done" : ""
                      }
                    >
                      <strong>Investigation Started</strong>
                      <small>
                        {formatDate(item.investigation_started_at)}
                      </small>
                    </div>

                    <div className={item.resolved_at ? "done" : ""}>
                      <strong>Resolved</strong>
                      <small>{formatDate(item.resolved_at)}</small>
                    </div>

                    <div className={item.closed_at ? "done" : ""}>
                      <strong>Closed</strong>
                      <small>{formatDate(item.closed_at)}</small>
                    </div>
                  </div>

                  <div className="action-row">
                    {!item.viewed_at && (
                      <button
                        onClick={() =>
                          updateCase(item.complaint_id, "view")
                        }
                        disabled={busy === `view-${item.complaint_id}`}
                      >
                        {busy === `view-${item.complaint_id}`
                          ? "Updating..."
                          : "👁 Mark as Viewed"}
                      </button>
                    )}

                    {!item.investigation_started_at &&
                      item.status !== "closed" &&
                      item.status !== "resolved" && (
                        <button
                          onClick={() =>
                            updateCase(
                              item.complaint_id,
                              "investigate"
                            )
                          }
                          disabled={
                            busy === `investigate-${item.complaint_id}`
                          }
                        >
                          {busy ===
                          `investigate-${item.complaint_id}`
                            ? "Updating..."
                            : "🔎 Start Investigation"}
                        </button>
                      )}

                    {item.status !== "resolved" &&
                      item.status !== "closed" && (
                        <button
                          className="resolve-button"
                          onClick={() =>
                            updateCase(item.complaint_id, "resolve")
                          }
                          disabled={
                            busy === `resolve-${item.complaint_id}`
                          }
                        >
                          {busy === `resolve-${item.complaint_id}`
                            ? "Updating..."
                            : "✅ Mark Resolved"}
                        </button>
                      )}

                    {item.status === "resolved" && (
                      <button
                        className="close-button"
                        onClick={() =>
                          updateCase(item.complaint_id, "close")
                        }
                        disabled={
                          busy === `close-${item.complaint_id}`
                        }
                      >
                        {busy === `close-${item.complaint_id}`
                          ? "Updating..."
                          : "🔒 Close Case"}
                      </button>
                    )}
                  </div>


                </article>
              ))
            )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function App() {
  const [officer, setOfficer] = useState<Officer | null>(() => {
    const saved = localStorage.getItem("police_user");

    if (!saved) return null;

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
  font-family: Inter, Arial, sans-serif;
  background: #f1f5f9;
  color: #0f172a;
}

button,
input,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(135deg, #020617, #0f172a, #164e63);
}

.login-card {
  width: 100%;
  max-width: 430px;
  padding: 36px;
  border-radius: 24px;
  background: white;
  box-shadow: 0 25px 70px rgba(0, 0, 0, 0.35);
}


.complaint-search {
  margin: 20px 0;
  padding: 18px;
  background: #ffffff;
  border: 1px solid #dbe3ef;
  border-radius: 14px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
}

.complaint-search-title {
  margin-bottom: 10px;
  color: #0f172a;
  font-size: 15px;
  font-weight: 800;
}

.complaint-search-row {
  display: flex;
  gap: 10px;
}

.complaint-search-input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 14px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  outline: none;
  background: #f8fafc;
  color: #0f172a;
  font-size: 14px;
}

.complaint-search-input:focus {
  border-color: #2563eb;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.10);
}

.complaint-search-clear {
  height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  background: #0f172a;
  color: #ffffff;
  font-weight: 700;
  cursor: pointer;
}

.complaint-search-help {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}

.complaint-search-count {
  margin-top: 10px;
  color: #1d4ed8;
  font-size: 13px;
  font-weight: 700;
}

.empty-search-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 40px 20px;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  color: #64748b;
}

.empty-search-icon {
  margin-bottom: 5px;
  font-size: 32px;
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
  box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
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
}

.login-card button:disabled {
  opacity: 0.6;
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
  box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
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
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 20px 0;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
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
  gap: 20px;
}

.section-header h2 {
  margin-bottom: 0;
}

.refresh-button,
.note-button {
  padding: 10px 16px;
  border: 0;
  border-radius: 9px;
  background: #0f766e;
  color: white;
  font-weight: 700;
}

.case-list {
  display: grid;
  gap: 18px;
  margin-top: 20px;
}

.case-card {
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  background: #f8fafc;
}

.case-header {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.case-header h3 {
  margin: 0;
  font-size: 20px;
}

.case-header p {
  margin: 6px 0 0;
  font-size: 13px;
}

.case-meta {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.case-meta span {
  padding: 6px 10px;
  border-radius: 999px;
  background: #e2e8f0;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

.contact-box {
  margin-top: 18px;
  padding: 15px;
  border-radius: 12px;
  background: white;
  border: 1px solid #e2e8f0;
}

.contact-box strong {
  display: block;
  margin-bottom: 7px;
}

.phone-link {
  color: #0f766e;
  font-weight: 800;
  text-decoration: none;
}

.missing-phone {
  color: #dc2626;
  font-size: 13px;
}

.timeline {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-top: 18px;
}

.timeline div {
  padding: 12px;
  border-radius: 10px;
  background: #e2e8f0;
  opacity: 0.7;
}

.timeline div.done {
  background: #ccfbf1;
  opacity: 1;
}

.timeline strong {
  display: block;
  font-size: 12px;
}

.timeline small {
  display: block;
  margin-top: 5px;
  color: #64748b;
  font-size: 10px;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 18px;
}

.action-row button {
  padding: 10px 13px;
  border: 0;
  border-radius: 9px;
  background: #0f766e;
  color: white;
  font-weight: 700;
}

.action-row button:disabled,
.note-button:disabled {
  opacity: 0.55;
}

.action-row .resolve-button {
  background: #16a34a;
}

.action-row .close-button {
  background: #475569;
}

.note-box {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid #e2e8f0;
}

.note-box label {
  display: block;
  margin-bottom: 8px;
  font-weight: 800;
}

.note-box textarea {
  width: 100%;
  min-height: 90px;
  resize: vertical;
  padding: 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  outline: none;
}

.note-button {
  margin-top: 9px;
}

.empty-state {
  margin-top: 22px;
  padding: 55px 20px;
  border-radius: 14px;
  background: #f8fafc;
  text-align: center;
}

.empty-icon {
  font-size: 42px;
}

@media (max-width: 900px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .timeline {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 700px) {
  .topbar,
  .case-header,
  .section-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .officer-area {
    width: 100%;
    justify-content: space-between;
  }

  .officer-area div {
    text-align: left;
  }

  .dashboard-main {
    padding: 16px;
  }
}

@media (max-width: 500px) {
  .stats {
    grid-template-columns: 1fr;
  }

  .timeline {
    grid-template-columns: 1fr;
  }

  .login-card {
    padding: 25px;
  }
}
`;

const style = document.createElement("style");
style.textContent = css;
document.head.appendChild(style);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
