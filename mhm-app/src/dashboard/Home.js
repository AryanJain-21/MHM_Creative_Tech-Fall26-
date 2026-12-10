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

  const name = userName.toUpperCase();
  const at = name.indexOf("@");

  return (
    <main className="dashboard">
      <section className="dash-left">
        {/* --chars lets the CSS shrink a long name or email to fit one line.
            If it still has to wrap, the name moves under "Hello," in one
            piece, and only an email too long even for that breaks at "@". */}
        <h1 className="greeting" style={{ "--chars": name.length + 7 }}>
          <span className="greeting-text">
            Hello,{" "}
            <span className="greeting-name">
              {name.slice(0, at + 1)}
              {at >= 0 && <wbr />}
              {name.slice(at + 1)}
            </span>
          </span>
        </h1>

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
          <button className="tile tile-black tile-wide" onClick={onMetrics}>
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
          {/* Patient ID rather than name, so names stay off the home screen. */}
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
