"use client";

import { useMemo, useState } from "react";
import PhoneFrame from "@/components/PhoneFrame";
import { mockCases, mockVisitDraft, mockWorker } from "@/lib/mockData";
import {
  IconAlert,
  IconClipboard,
  IconHome,
  IconLocation,
  IconMap,
  IconPersonAdd,
  IconRupee,
  IconSettings,
  IconShield,
} from "./Icons";

type Tab = "home" | "cases" | "earnings";

export default function WorkerAppPhone() {
  const [tab, setTab] = useState<Tab>("home");
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({
    c2: true,
  });
  const [draft, setDraft] = useState(mockVisitDraft);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");

  const activeCase = useMemo(
    () => mockCases.find((c) => c.id === activeCaseId) || null,
    [activeCaseId]
  );

  const assigned = mockCases.length;
  const critical = mockCases.filter((c) => c.priority === "HIGH").length;
  const done = 1;
  const pending = Math.max(0, assigned - done);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 1600);
  };

  const dateLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <PhoneFrame label="ASHA · Worker App">
      <div className="wa-root">
        <div className="phone-status light">
          <span>9:41</span>
          <span className="phone-status-right">●●● 5G ▮</span>
        </div>
        {toast ? <div className="phone-toast">{toast}</div> : null}

        {!activeCase && tab === "home" ? (
          <div className="wa-scroll">
            <div className="wa-hero">
              <div className="wa-hero-blobs" aria-hidden />
              <div className="wa-hero-top">
                <div>
                  <p className="wa-greet">Good evening · {dateLabel}</p>
                  <p className="wa-name">{mockWorker.fullName}</p>
                  <div className="wa-badges">
                    <span>
                      <IconShield size={11} color="#5EEAD4" />
                      ID: {mockWorker.workerId}
                    </span>
                    <span>
                      <IconLocation size={11} color="#A5F3FC" />
                      {mockWorker.serviceArea}
                    </span>
                  </div>
                </div>
                <div className="wa-avatar-wrap">
                  <div className="wa-avatar">H</div>
                  <span className="wa-settings">
                    <IconSettings />
                  </span>
                </div>
              </div>

              <div className="wa-progress">
                <div className="wa-progress-row">
                  <span>
                    {done} of {assigned} household visits recorded
                  </span>
                  <strong>50%</strong>
                </div>
                <div className="wa-track">
                  <div className="wa-fill" style={{ width: "50%" }} />
                </div>
              </div>

              <div className="wa-glass">
                <button type="button" className="wa-g-stat" onClick={() => setTab("cases")}>
                  <strong>{assigned}</strong>
                  <span>Assigned</span>
                </button>
                <div className="wa-g-div" />
                <div className="wa-g-stat">
                  <strong className="crit">{critical}</strong>
                  <span>Critical</span>
                </div>
                <div className="wa-g-div" />
                <div className="wa-g-stat">
                  <strong className="pend">{pending}</strong>
                  <span>Pending</span>
                </div>
                <div className="wa-g-div" />
                <button type="button" className="wa-g-stat" onClick={() => setTab("earnings")}>
                  <strong className="done">{done}</strong>
                  <span>Done</span>
                </button>
              </div>
            </div>

            <div className="wa-actions">
              <button type="button" className="wa-action" onClick={() => setTab("cases")}>
                <span className="ico teal">
                  <IconMap size={18} color="#0F766E" />
                </span>
                <strong>Today&apos;s Route</strong>
                <small>{assigned} Stops</small>
              </button>
              <button
                type="button"
                className="wa-action"
                onClick={() => {
                  setTab("cases");
                  flash("High priority queue");
                }}
              >
                <span className="ico red">
                  <IconAlert size={18} color="#DC2626" />
                </span>
                <strong>Critical</strong>
                <small>{critical} Urgent</small>
              </button>
              <button
                type="button"
                className="wa-action"
                onClick={() => flash("Add patient · Worker App")}
              >
                <span className="ico green">
                  <IconPersonAdd size={18} color="#059669" />
                </span>
                <strong>Add Patient</strong>
                <small>New Family</small>
              </button>
            </div>

            <div className="wa-section-head">
              <div>
                <p className="wa-section-title">Priority queue</p>
                <p className="wa-section-sub">Tap to open visit form</p>
              </div>
            </div>

            {mockCases.map((c) => (
              <button
                key={c.id}
                type="button"
                className="wa-case"
                onClick={() => {
                  setActiveCaseId(c.id);
                  setSaved(false);
                }}
              >
                <div className="wa-case-top">
                  <strong>{c.name}</strong>
                  <span className={c.priority === "HIGH" ? "tag high" : "tag"}>
                    {c.priority}
                  </span>
                </div>
                <p>{c.reason}</p>
                <p className="muted">
                  {c.shortCode} · {c.household}&apos;s home · Due {c.preferredDate}
                </p>
              </button>
            ))}
          </div>
        ) : null}

        {!activeCase && tab === "cases" ? (
          <div className="wa-scroll">
            <div className="wa-subhead">
              <h3>Cases</h3>
              <p>Assigned household visits</p>
            </div>
            {mockCases.map((c) => (
              <div key={c.id} className="wa-case-block">
                <button
                  type="button"
                  className="wa-case"
                  onClick={() => {
                    setActiveCaseId(c.id);
                    setSaved(false);
                  }}
                >
                  <div className="wa-case-top">
                    <strong>{c.name}</strong>
                    <span className={c.priority === "HIGH" ? "tag high" : "tag"}>
                      {c.priority}
                    </span>
                  </div>
                  <p>{c.reason}</p>
                  <p className="muted">
                    {confirmed[c.id] ? "Confirmed" : c.status} · {c.preferredDate}
                  </p>
                </button>
                {!confirmed[c.id] ? (
                  <button
                    type="button"
                    className="wa-confirm"
                    onClick={() => {
                      setConfirmed((prev) => ({ ...prev, [c.id]: true }));
                      flash("Confirmed · Pratik notified");
                    }}
                  >
                    Confirm visit
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}

        {!activeCase && tab === "earnings" ? (
          <div className="wa-scroll">
            <div className="wa-subhead">
              <h3>Earnings</h3>
              <p>Incentive ledger</p>
            </div>
            <div className="wa-earn-card">
              <p className="label">This period</p>
              <p className="amt">₹ 105</p>
              <p className="sub">1 verified visit · eligible</p>
            </div>
            <div className="wa-earn-row">
              <span>Routine household</span>
              <strong>₹50</strong>
            </div>
            <div className="wa-earn-row">
              <span>Child nutrition screen</span>
              <strong>₹20</strong>
            </div>
            <div className="wa-earn-row">
              <span>GPS verified</span>
              <strong>₹35</strong>
            </div>
          </div>
        ) : null}

        {activeCase ? (
          <div className="wa-scroll">
            <button
              type="button"
              className="wa-back"
              onClick={() => setActiveCaseId(null)}
            >
              ← Cases
            </button>
            <div className="wa-visit-head">
              <h3>{activeCase.name}</h3>
              <p>
                {activeCase.household}&apos;s home · {activeCase.reason}
              </p>
              <span className={activeCase.priority === "HIGH" ? "tag high" : "tag"}>
                {activeCase.priority}
              </span>
            </div>

            <p className="wa-field-label">Vitals</p>
            <div className="wa-grid">
              {(
                [
                  ["temperature", "Temp °F"],
                  ["pulse", "Pulse"],
                  ["spo2", "SpO₂ %"],
                  ["weight", "Weight kg"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="wa-field">
                  <span>{label}</span>
                  <input
                    value={draft[key]}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, [key]: e.target.value }))
                    }
                  />
                </label>
              ))}
            </div>

            {activeCase.id === "c1" ? (
              <>
                <p className="wa-field-label">Child nutrition</p>
                <div className="wa-grid">
                  <label className="wa-field">
                    <span>Length cm</span>
                    <input
                      value={draft.lengthCm}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, lengthCm: e.target.value }))
                      }
                    />
                  </label>
                  <label className="wa-field">
                    <span>MUAC cm</span>
                    <input
                      value={draft.muacCm}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, muacCm: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <label className="wa-field full">
                  <span>Feeding</span>
                  <input
                    value={draft.feedingHistory}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, feedingHistory: e.target.value }))
                    }
                  />
                </label>
                <div className="wa-follow-pills">
                  {["None", "3 Days", "1 Week", "2 Weeks"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={draft.followUp === opt ? "on" : ""}
                      onClick={() => setDraft((d) => ({ ...d, followUp: opt }))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <button
              type="button"
              className="wa-save"
              onClick={() => {
                setSaved(true);
                flash(
                  draft.followUp !== "None" && activeCase.id === "c1"
                    ? `Saved · follow-up ${draft.followUp} → Harsh`
                    : "Visit saved · sync to admin"
                );
              }}
            >
              {saved ? "Saved ✓" : "Save visit"}
            </button>
          </div>
        ) : null}

        {!activeCase ? (
          <nav className="wa-tabs">
            {(
              [
                ["home", "Home", IconHome],
                ["cases", "Cases", IconClipboard],
                ["earnings", "Earn", IconRupee],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                className={tab === id ? "active" : ""}
                onClick={() => setTab(id)}
              >
                <Icon size={18} color={tab === id ? "#0F766E" : "#94A3B8"} />
                {label}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
    </PhoneFrame>
  );
}
