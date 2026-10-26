"use client";

import { useMemo, useState } from "react";
import PhoneFrame from "@/components/PhoneFrame";
import {
  mockFamily,
  mockHousehold,
  mockUserVisit,
} from "@/lib/mockData";
import {
  IconCalendar,
  IconCall,
  IconCheck,
  IconChevron,
  IconGlobe,
  IconHeart,
  IconHome,
  IconLocation,
  IconPeople,
  IconShield,
  IconTime,
} from "./Icons";

type Tab = "home" | "family" | "visits";
type Lang = "en" | "hi" | "mr";

const copy = {
  en: {
    namaste: "Namaste",
    family: "Family",
    visits: "Visits",
    home: "Home",
    maternal: "Maternal",
    emergency: "24×7 Emergency",
    emergencySub: "Ambulance · Police · Fire",
    call108: "Call 108",
    assigned: "Health worker assigned",
    viewBadge: "View worker badge",
    cancel: "Cancel",
    roster: "Family roster",
    book: "Book doorstep visit",
  },
  hi: {
    namaste: "नमस्ते",
    family: "परिवार",
    visits: "भेंट",
    home: "होम",
    maternal: "मातृ",
    emergency: "24×7 आपात",
    emergencySub: "एम्बुलेंस · पुलिस · अग्नि",
    call108: "108 कॉल",
    assigned: "स्वास्थ्य कर्मी नियुक्त",
    viewBadge: "कर्मी बैज देखें",
    cancel: "रद्द",
    roster: "परिवार सूची",
    book: "घर पर भेंट बुक करें",
  },
  mr: {
    namaste: "नमस्कार",
    family: "कुटुंब",
    visits: "भेट",
    home: "मुख्य",
    maternal: "मातृ",
    emergency: "24×7 आपत्कालीन",
    emergencySub: "रुग्णवाहिका · पोलिस · अग्नि",
    call108: "108 कॉल",
    assigned: "आरोग्य कर्मचारी नेमले",
    viewBadge: "कर्मचारी बॅज",
    cancel: "रद्द",
    roster: "कुटुंब यादी",
    book: "घरी भेट बुक करा",
  },
} as const;

export default function UserAppPhone() {
  const [tab, setTab] = useState<Tab>("home");
  const [lang, setLang] = useState<Lang>("en");
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const t = copy[lang];

  const member = useMemo(
    () => mockFamily.find((m) => m.id === selectedMember) || null,
    [selectedMember]
  );

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 1600);
  };

  return (
    <PhoneFrame label="Citizen · User App">
      <div className="ua-root">
        <div className="phone-status">
          <span>9:41</span>
          <span className="phone-status-right">●●● 5G ▮</span>
        </div>
        {toast ? <div className="phone-toast">{toast}</div> : null}

        {tab === "home" && !member ? (
          <div className="ua-scroll">
            <div className="ua-hero">
              <div className="ua-hero-blobs" aria-hidden />
              <div className="ua-hero-top">
                <div className="ua-avatar-wrap">
                  <div className="ua-avatar">P</div>
                  <span className="ua-online" />
                </div>
                <div className="ua-hero-text">
                  <p className="ua-greet">{t.namaste}</p>
                  <p className="ua-name">
                    {mockHousehold.fullName}
                    <IconCheck size={15} color="#5EEAD4" />
                  </p>
                  <p className="ua-loc">
                    <IconLocation size={11} color="#99F6E4" />
                    {mockHousehold.village}
                  </p>
                </div>
                <button
                  type="button"
                  className="ua-lang"
                  onClick={() =>
                    setLang((p) => (p === "en" ? "hi" : p === "hi" ? "mr" : "en"))
                  }
                >
                  <IconGlobe size={13} color="#5EEAD4" />
                  {lang === "en" ? "EN" : lang === "hi" ? "हिन्दी" : "मराठी"}
                </button>
              </div>

              <div className="ua-stats">
                <button type="button" className="ua-stat" onClick={() => setTab("family")}>
                  <span className="ua-stat-row">
                    <IconPeople size={13} color="#5EEAD4" />
                    <strong>{mockFamily.length}</strong>
                  </span>
                  <span>{t.family}</span>
                </button>
                <div className="ua-stat-div" />
                <button type="button" className="ua-stat" onClick={() => setTab("visits")}>
                  <span className="ua-stat-row">
                    <IconCalendar size={13} color="#5EEAD4" />
                    <strong>1</strong>
                  </span>
                  <span>{t.visits}</span>
                </button>
                <div className="ua-stat-div" />
                <div className="ua-stat">
                  <span className="ua-stat-row">
                    <IconHeart size={13} color="#FDE047" />
                    <strong className="ua-stat-amber">0</strong>
                  </span>
                  <span>{t.maternal}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="ua-emergency"
              onClick={() => flash("108 · demo only")}
            >
              <span className="ua-em-icon">
                <IconCall size={14} color="#DC2626" />
              </span>
              <span className="ua-em-text">
                <strong>{t.emergency}</strong>
                <small>{t.emergencySub}</small>
              </span>
              <span className="ua-em-btn">
                <IconCall size={10} color="#DC2626" />
                {t.call108}
              </span>
            </button>

            <div className="ua-active">
              <div className="ua-badge-row">
                <span className="ua-badge-ok">
                  <IconShield size={11} color="#059669" />
                  {t.assigned}
                </span>
                <span className="ua-prio">{mockUserVisit.priority}</span>
              </div>
              <p className="ua-active-title">
                {mockUserVisit.familyMemberName} · {mockUserVisit.services[0]}
              </p>
              <div className="ua-worker">
                <div className="ua-w-av">H</div>
                <div>
                  <p className="ua-w-name">
                    {mockUserVisit.worker.fullName}
                    <IconCheck size={13} color="#0F766E" />
                  </p>
                  <p className="ua-w-id">
                    ID: {mockUserVisit.worker.workerId} · {mockUserVisit.worker.designation}
                  </p>
                  <p className="ua-w-time">
                    <IconTime size={12} color="#64748B" />
                    {mockUserVisit.preferredDate} · {mockUserVisit.preferredTimeSlot}
                  </p>
                </div>
              </div>
              <div className="ua-active-actions">
                <button type="button" className="ua-btn-primary" onClick={() => setTab("visits")}>
                  {t.viewBadge}
                </button>
                <button
                  type="button"
                  className="ua-btn-ghost"
                  onClick={() => flash("Cancel is demo-only")}
                >
                  {t.cancel}
                </button>
              </div>
            </div>

            <p className="ua-section-label">{t.roster}</p>
            {mockFamily.map((m) => (
              <button
                key={m.id}
                type="button"
                className="ua-member"
                onClick={() => setSelectedMember(m.id)}
              >
                <div className="ua-m-av">{m.fullName.charAt(0)}</div>
                <div className="ua-m-meta">
                  <strong>{m.fullName}</strong>
                  <span>
                    {m.relationship} · {m.age}
                    {"memberCategory" in m && m.memberCategory === "NEWBORN"
                      ? " · Newborn"
                      : ""}
                  </span>
                </div>
                <IconChevron size={16} color="#94A3B8" />
              </button>
            ))}

            <button
              type="button"
              className="ua-cta"
              onClick={() => flash("Opens in real User App")}
            >
              {t.book}
            </button>
          </div>
        ) : null}

        {tab === "family" && !member ? (
          <div className="ua-scroll">
            <div className="ua-subhead">
              <h3>{t.family}</h3>
              <p>Household health roster</p>
            </div>
            {mockFamily.map((m) => (
              <button
                key={m.id}
                type="button"
                className="ua-member"
                onClick={() => setSelectedMember(m.id)}
              >
                <div className="ua-m-av">{m.fullName.charAt(0)}</div>
                <div className="ua-m-meta">
                  <strong>{m.fullName}</strong>
                  <span>
                    {m.relationship} · {m.age}
                  </span>
                </div>
                <IconChevron size={16} color="#94A3B8" />
              </button>
            ))}
          </div>
        ) : null}

        {tab === "visits" && !member ? (
          <div className="ua-scroll">
            <div className="ua-subhead">
              <h3>{t.visits}</h3>
              <p>Active doorstep care</p>
            </div>
            <div className="ua-visit-card">
              <span className="ua-badge-ok">ASSIGNED</span>
              <p className="ua-visit-name">{mockUserVisit.familyMemberName}</p>
              <p className="ua-visit-svc">{mockUserVisit.services.join(" · ")}</p>
              <p className="ua-w-time">
                <IconTime size={12} color="#64748B" />
                {mockUserVisit.preferredDate} · {mockUserVisit.preferredTimeSlot}
              </p>
              <div className="ua-worker" style={{ marginTop: 10 }}>
                <div className="ua-w-av">H</div>
                <div>
                  <p className="ua-w-name">{mockUserVisit.worker.fullName}</p>
                  <p className="ua-w-id">{mockUserVisit.worker.workerId}</p>
                </div>
              </div>
              <button
                type="button"
                className="ua-btn-primary"
                style={{ marginTop: 12, width: "100%" }}
                onClick={() => flash(`Call ${mockUserVisit.worker.phone} · demo`)}
              >
                Call Harsh
              </button>
            </div>
          </div>
        ) : null}

        {member ? (
          <div className="ua-scroll">
            <button
              type="button"
              className="ua-back"
              onClick={() => setSelectedMember(null)}
            >
              ← Back
            </button>
            <div className="ua-detail-hero">
              <div className="ua-m-av lg">{member.fullName.charAt(0)}</div>
              <h3>{member.fullName}</h3>
              <p>
                {member.relationship} · {member.age} · {member.gender}
              </p>
            </div>
            {"healthId" in member && member.healthId ? (
              <div className="ua-info-row">
                <span>ABHA</span>
                <strong>{member.healthId}</strong>
              </div>
            ) : null}
            {"lastWeightKg" in member ? (
              <>
                <div className="ua-info-row">
                  <span>Weight / length</span>
                  <strong>
                    {member.lastWeightKg} kg / {member.lastLengthCm} cm
                  </strong>
                </div>
                <div className="ua-info-row">
                  <span>Feeding</span>
                  <strong>{member.feedingType}</strong>
                </div>
                <div className="ua-info-row">
                  <span>Next checkup</span>
                  <strong>{member.nextCheckupDue}</strong>
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        <nav className="ua-tabs">
          {(
            [
              ["home", t.home, IconHome],
              ["family", t.family, IconPeople],
              ["visits", t.visits, IconCalendar],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={tab === id && !member ? "active" : ""}
              onClick={() => {
                setSelectedMember(null);
                setTab(id);
              }}
            >
              <Icon
                size={18}
                color={tab === id && !member ? "#0F766E" : "#94A3B8"}
              />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </PhoneFrame>
  );
}
