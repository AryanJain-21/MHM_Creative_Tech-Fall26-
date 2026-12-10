import { referralCategory, referralDay } from "./referrals";
import {
  LookupIcon,
  MetricsIcon,
  NewReferralIcon,
  ProfileIcon,
} from "./icons";

const RECENT_COUNT = 10;

export default function Home({
  userName,
  referrals,
  loading = false,
  onNew,
  onLookup,
  onMetrics,
  onOpen,
}) {
  const recent = [...referrals]
    .sort((a, b) => referralDay(b).localeCompare(referralDay(a)))
    .slice(0, RECENT_COUNT);

  return (
    <main className="dashboard">
      <section className="dash-left">
        <h1 className="greeting">Hello, {userName.toUpperCase()}</h1>

        <nav className="tiles" aria-label="Dashboard actions">
          <button className="tile tile-crimson" onClick={onNew}>
            <span className="tile-label">
              New
              <br />
              Referral
            </span>
            <NewReferralIcon className="tile-icon" />
          </button>
          <button className="tile tile-teal" onClick={onLookup}>
            <span className="tile-label">
              Referral
              <br />
              Lookup
            </span>
            <LookupIcon className="tile-icon" />
          </button>
          <button className="tile tile-black" onClick={onMetrics}>
            <span className="tile-label">Metrics</span>
            <MetricsIcon className="tile-icon" />
          </button>
        </nav>
      </section>

      <section className="dash-right" aria-labelledby="activity-title">
        <h2 id="activity-title" className="activity-title">
          Recent Activity
        </h2>
        <ul className="activity-panel">
          {recent.length === 0 && (
            <li className="activity-empty">
              {loading ? "Loading…" : "No referrals yet"}
            </li>
          )}
          {/* Client ID rather than name, so names stay off the home screen. */}
          {recent.map((r) => (
            <li key={r.id}>
              <button className="activity-card" onClick={() => onOpen(r)}>
                <ProfileIcon className="avatar" />
                <span>
                  <span className="activity-name">{r.clientId}</span>
                  <span className="activity-info">
                    {r.status} · {referralCategory(r)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
