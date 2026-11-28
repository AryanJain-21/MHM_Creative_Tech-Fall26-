import { useCallback, useEffect, useState } from "react";
import "./dashboard.css";
import "./site.css";
import "./login.css";
import {
  EMPTY_REFERRAL,
  SAMPLE_REFERRALS,
  nextClientId,
  todayISO,
} from "./referrals";
import * as api from "../sheets/sheetsService";
import Login from "./Login";
import SiteHeader from "./SiteHeader";
import Home from "./Home";
import ReferralForm from "./ReferralForm";
import ReferralLookup from "./ReferralLookup";
import Metrics from "./Metrics";

// Placeholder until sign-in exists.
const CURRENT_USER = "Jane Doe";

// Banner under the header saying where the data comes from.
function DataStatus({ state, error, onRetry }) {
  if (state === "ready") return null;
  if (state === "loading") {
    return (
      <p className="data-status" role="status">
        Loading referrals…
      </p>
    );
  }
  if (state === "error") {
    return (
      <div className="data-status is-error" role="alert">
        <span>Couldn't load referrals. {error}</span>
        <button type="button" className="data-status-btn" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <p className="data-status is-sample">
      {process.env.NODE_ENV === "production"
        ? "Demo mode: showing sample data. Changes aren't saved."
        : "Showing sample data. Set REACT_APP_SHEET_API_URL in mhm-app/.env to use the Google Sheet."}
    </p>
  );
}

export default function Dashboard() {
  const [signedIn, setSignedIn] = useState(false);
  const [referrals, setReferrals] = useState(
    api.isApiConfigured ? [] : SAMPLE_REFERRALS
  );
  // "loading" | "ready" | "error" | "sample"
  const [dataState, setDataState] = useState(
    api.isApiConfigured ? "loading" : "sample"
  );
  const [loadError, setLoadError] = useState("");
  // { page: "home" | "form" | "lookup" | "metrics", ...page options }
  const [view, setView] = useState({ page: "home" });

  const loadReferrals = useCallback(async () => {
    setDataState("loading");
    try {
      setReferrals(await api.listReferrals());
      setDataState("ready");
    } catch (err) {
      setLoadError(err.message);
      setDataState("error");
    }
  }, []);

  useEffect(() => {
    if (signedIn && api.isApiConfigured) loadReferrals();
  }, [signedIn, loadReferrals]);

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

  // Throws if the server rejects the save; ReferralForm shows the message.
  async function saveReferral(updated) {
    const isNew = updated.id === null;
    let saved;
    if (api.isApiConfigured) {
      saved = isNew
        ? await api.createReferral(updated)
        : await api.updateReferral(updated);
    } else {
      saved = isNew ? { ...updated, id: Date.now() } : updated;
    }
    setReferrals((list) =>
      isNew ? [...list, saved] : list.map((r) => (r.id === saved.id ? saved : r))
    );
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
    <div className={view.page === "home" ? "mhm mhm-home" : "mhm"}>
      <SiteHeader userName={CURRENT_USER} onHome={goHome} />
      <DataStatus state={dataState} error={loadError} onRetry={loadReferrals} />

      {view.page === "home" && (
        <Home
          userName={CURRENT_USER}
          referrals={referrals}
          loading={dataState === "loading"}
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
