import { useState } from "react";
import "./dashboard.css";
import "./site.css";
import "./login.css";
import {
  EMPTY_REFERRAL,
  SAMPLE_REFERRALS,
  nextClientId,
  todayISO,
} from "./referrals";
import Login from "./Login";
import SiteHeader from "./SiteHeader";
import Home from "./Home";
import ReferralForm from "./ReferralForm";
import ReferralLookup from "./ReferralLookup";
import Metrics from "./Metrics";

// Placeholder until sign-in exists.
const CURRENT_USER = "Jane Doe";

export default function Dashboard() {
  const [signedIn, setSignedIn] = useState(false);
  const [referrals, setReferrals] = useState(SAMPLE_REFERRALS);
  // { page: "home" | "form" | "lookup" | "metrics", ...page options }
  const [view, setView] = useState({ page: "home" });

  function goHome() {
    setView({ page: "home" });
  }

  function openNew() {
    setView({
      page: "form",
      from: view,
      referral: {
        ...EMPTY_REFERRAL,
        clientId: nextClientId(referrals),
        date: todayISO(),
      },
    });
  }

  function openReferral(referral) {
    setView({ page: "form", from: view, referral });
  }

  function saveReferral(updated) {
    if (updated.id === null) {
      setReferrals((list) => [...list, { ...updated, id: Date.now() }]);
    } else {
      setReferrals((list) =>
        list.map((r) => (r.id === updated.id ? updated : r))
      );
    }
    setView(view.from || { page: "home" });
  }

  if (!signedIn) {
    return (
      <div className="mhm">
        <Login onLogin={() => setSignedIn(true)} />
      </div>
    );
  }

  return (
    <div className="mhm">
      <SiteHeader userName={CURRENT_USER} onHome={goHome} />

      {view.page === "home" && (
        <Home
          userName={CURRENT_USER}
          referrals={referrals}
          onNew={openNew}
          onLookup={() => setView({ page: "lookup" })}
          onMetrics={() => setView({ page: "metrics" })}
          onOpen={openReferral}
        />
      )}

      {view.page === "form" && (
        <ReferralForm
          key={view.referral.id ?? "new"}
          referral={view.referral}
          onBack={() => setView(view.from || { page: "home" })}
          onSave={saveReferral}
        />
      )}

      {view.page === "lookup" && (
        <main className="mhm-main">
          <ReferralLookup
            referrals={referrals}
            initialFocus={view.focus || null}
            onBack={goHome}
            onOpen={openReferral}
          />
        </main>
      )}

      {view.page === "metrics" && (
        <main className="mhm-main">
          <Metrics
            referrals={referrals}
            onBack={goHome}
            onDrillDown={(focus) => setView({ page: "lookup", focus })}
          />
        </main>
      )}
    </div>
  );
}
