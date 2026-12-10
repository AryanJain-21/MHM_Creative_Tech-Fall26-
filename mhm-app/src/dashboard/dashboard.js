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
import * as api from "../forms/formsService";
import { supabase } from "../supabaseClient";
import Login from "./Login";
import SiteHeader from "./SiteHeader";
import Home from "./Home";
import ReferralForm from "./ReferralForm";
import ReferralLookup from "./ReferralLookup";
import Metrics from "./Metrics";

// Who is signed in when the dashboard runs on sample data (demo mode).
const DEMO_USER = { id: "demo", name: "Jane Doe" };

function userFromSession(session) {
  if (!session) return null;
  const { id, email, user_metadata: meta = {} } = session.user;
  return { id, name: meta.full_name || meta.name || email };
}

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
        : "Showing sample data. Set REACT_APP_EXPRESS_API_URL and the REACT_APP_SUPABASE_* values in mhm-app/.env to use the database."}
    </p>
  );
}

export default function Dashboard() {
  // { id, name } of the signed-in user, or null for the login page.
  const [user, setUser] = useState(null);
  // With Supabase, wait for the stored session before choosing a page.
  const [authReady, setAuthReady] = useState(!api.isApiConfigured);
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

  // Follows Supabase sign-in, sign-out and token refreshes. The first event
  // (INITIAL_SESSION) restores a session saved by an earlier visit.
  useEffect(() => {
    if (!api.isApiConfigured) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(userFromSession(session));
      setAuthReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!api.isApiConfigured) return;
    if (userId) {
      loadReferrals();
    } else {
      // Signed out: don't leave another user's referrals in memory.
      setReferrals([]);
      setDataState("loading");
      setView({ page: "home" });
    }
  }, [userId, loadReferrals]);

  async function signOut() {
    if (api.isApiConfigured) {
      await supabase.auth.signOut(); // onAuthStateChange clears the user
    } else {
      setUser(null);
      setView({ page: "home" });
    }
  }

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

  // `listState` is the Lookup's filters, search and sort, kept so Back from
  // the referral returns to the same list.
  function openReferral(referral, listState) {
    const from = listState ? { ...view, listState } : view;
    setView({ page: "form", from, referral });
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

  if (!authReady) {
    return (
      <div className="mhm">
        <p className="data-status" role="status">
          Checking sign-in…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mhm">
        <Login
          onLogin={(session) =>
            setUser(session ? userFromSession(session) : DEMO_USER)
          }
        />
      </div>
    );
  }

  return (
    <div className={view.page === "home" ? "mhm mhm-home" : "mhm"}>
      <SiteHeader userName={user.name} onHome={goHome} onSignOut={signOut} />
      <DataStatus state={dataState} error={loadError} onRetry={loadReferrals} />

      {/* The graph-paper grid starts here, under the header and banner, so
          page text can sit on its lines (see .mhm-canvas in dashboard.css). */}
      <div className="mhm-canvas">
        {view.page === "home" && (
          <Home
            userName={user.name}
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
              status={dataState}
              initialFocus={view.focus || null}
              savedState={view.listState}
              onBack={goHome}
              onOpen={openReferral}
            />
          </main>
        )}

        {view.page === "metrics" && (
          <main className="mhm-main">
            <Metrics
              referrals={referrals}
              status={dataState}
              onBack={goHome}
              onDrillDown={(focus) => setView({ page: "lookup", focus })}
            />
          </main>
        )}
      </div>
    </div>
  );
}
