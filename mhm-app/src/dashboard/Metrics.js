import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "./PageHeader";
import { COLUMNS, DATE_WINDOWS } from "./ReferralLookup";
import {
  FUNNEL,
  REFERRAL_TYPES,
  daysAgoISO,
  focusLabel,
  matchesFocus,
  percent,
  referralCategory,
  referralDay,
} from "./referrals";

const ALL_TIME = "All time";
const RANGES = [...Object.keys(DATE_WINDOWS), ALL_TIME];

const PREVIEW_COLUMNS = COLUMNS.filter((c) =>
  [
    "clientId",
    "provider",
    "organization",
    "date",
    "appointment",
    "status",
  ].includes(c.key),
);

const PREVIEW_ROWS = 6;

// A referral with no known date only counts toward "All time".
function inWindow(r, days) {
  return days === null || referralDay(r) > daysAgoISO(days);
}

function inPriorWindow(r, days) {
  const day = referralDay(r);
  return day > daysAgoISO(days * 2) && day <= daysAgoISO(days);
}

export default function Metrics({
  referrals,
  status = "ready",
  onBack,
  onDrillDown,
}) {
  const [range, setRange] = useState("Last 90 days");
  const [selected, setSelected] = useState(null);

  const days = range === ALL_TIME ? null : DATE_WINDOWS[range];
  const current = useMemo(
    () => referrals.filter((r) => inWindow(r, days)),
    [referrals, days],
  );
  // The previous period of the same length, for the change indicators. Only
  // used when the data reaches back over all of it; a partly empty period
  // would make every number look like a huge jump.
  const prior = useMemo(() => {
    if (days === null) return [];
    // Undated referrals don't show how far back the data goes.
    const earliest = referrals.reduce((min, r) => {
      const day = referralDay(r);
      return day && day < min ? day : min;
    }, "9999-12-31");
    if (earliest > daysAgoISO(days * 2)) return [];
    return referrals.filter((r) => inPriorWindow(r, days));
  }, [referrals, days]);
  const total = current.length;

  function toggle(key) {
    setSelected((s) => (s === key ? null : key));
  }

  const detail = selected && (
    <MetricDetail
      key={selected + range}
      focus={selected}
      referrals={current}
      total={total}
      onClose={() => setSelected(null)}
      onOpenLookup={() =>
        onDrillDown({
          key: selected === "all" ? null : selected,
          range: days === null ? null : range,
        })
      }
    />
  );

  return (
    <div>
      <PageHeader title="Metrics" onBack={onBack} />

      <div className="range-bar" role="group" aria-label="Time range">
        {RANGES.map((r) => (
          <button
            key={r}
            className={"range-option" + (range === r ? " is-selected" : "")}
            onClick={() => {
              setRange(r);
              setSelected(null);
            }}
            aria-pressed={range === r}
          >
            {r}
          </button>
        ))}
      </div>

      {status === "loading" ? (
        <p className="privacy-note" role="status">
          Loading referrals…
        </p>
      ) : status === "error" && referrals.length === 0 ? (
        <p className="privacy-note">
          Referrals couldn't be loaded. See the message above.
        </p>
      ) : total === 0 ? (
        <p className="privacy-note">
          No referrals in this time range. Try a longer range.
        </p>
      ) : (
        <>
          <section className="summary" aria-label="Connecting patients to care">
            <h2 className="summary-heading">Connecting patients to care</h2>
            <FunnelCards
              current={current}
              prior={prior}
              days={days}
              selected={selected}
              onSelect={toggle}
            />
            {FUNNEL.some((s) => s.key === selected) && detail}
          </section>

          <section className="summary" aria-label="Type of referral">
            <h2 className="summary-heading">Type of referral</h2>
            <TypeBreakdown
              referrals={current}
              selected={selected}
              onSelect={toggle}
            />
            {REFERRAL_TYPES.includes(selected) && detail}
          </section>
        </>
      )}
    </div>
  );
}

// One card per funnel step; each is a share of all referrals in the range.
function FunnelCards({ current, prior, days, selected, onSelect }) {
  const total = current.length;
  const priorTotal = prior.length;

  return (
    <div className="summary-cells is-funnel">
      {FUNNEL.map((step) => {
        const n = current.filter(step.match).length;
        const isTotal = step.key === "all";
        const pct = percent(n, total);

        let delta = null;
        if (days !== null && priorTotal > 0) {
          const priorN = prior.filter(step.match).length;
          // Referrals made: change in count. Rates: the difference between
          // the two rates, e.g. 30% -> 36% shows as up 6%.
          delta = isTotal
            ? percent(n - priorTotal, priorTotal)
            : pct - percent(priorN, priorTotal);
        }

        return (
          <button
            key={step.key}
            className={
              "summary-cell" + (selected === step.key ? " is-active" : "")
            }
            onClick={() => onSelect(step.key)}
            aria-expanded={selected === step.key}
          >
            <span className="summary-label">{step.label}</span>
            <span className="summary-value">
              {isTotal ? n : pct + "%"}
            </span>
            <Delta
              delta={delta}
              days={days}
              lowerIsBetter={step.lowerIsBetter}
            />
            <span className="summary-sub">
              {isTotal ? "total referrals" : n + " of " + total + " referrals"}
            </span>
            {!isTotal && (
              <span className="summary-bar" aria-hidden="true">
                <span className="summary-bar-fill" style={{ width: pct + "%" }} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Percent change vs the previous period, with an up/down arrow. The arrow
// shows direction; the color shows good (is-up) or bad (is-down), which flip
// for metrics where lower is better.
function Delta({ delta, days, lowerIsBetter = false }) {
  if (delta === null) return <span className="delta" />;
  const up = delta > 0;
  const flat = delta === 0;
  const good = up !== lowerIsBetter;
  return (
    <span className={"delta" + (flat ? "" : good ? " is-up" : " is-down")}>
      {!flat && (
        <svg className="delta-arrow" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d={
              up
                ? "M8 13V3M3.5 7.5 8 3l4.5 4.5"
                : "M8 3v10M3.5 8.5 8 13l4.5-4.5"
            }
          />
        </svg>
      )}
      <span className="sr-only">
        {flat ? "No change" : up ? "Up" : "Down"}{" "}
      </span>
      {Math.abs(delta)}%<span className="delta-vs"> vs prior {days} days</span>
    </span>
  );
}

// Slice colors follow the type, never its size (checked with the dataviz
// palette validator for colorblind separation).
const TYPE_COLORS = {
  "Health care": "#2a7fae",
  "Social service": "#eb6834",
  Other: "#1baf7a",
};
// Donut of the referral type split. Each slice opens its drill-down.
function TypeDonut({ types, total, selected, onSelect }) {
  const [hover, setHover] = useState(null);

  const slices = types
    .filter((t) => t.count > 0)
    .map((t) => ({
      key: t.type,
      label: t.type,
      count: t.count,
      color: TYPE_COLORS[t.type],
    }));

  const size = 180;
  const r = 80;
  const inner = 52;
  const c = size / 2;
  let angle = -Math.PI / 2;

  function arc(start, end) {
    const large = end - start > Math.PI ? 1 : 0;
    const p = (rad, ang) => [c + rad * Math.cos(ang), c + rad * Math.sin(ang)];
    const [x1, y1] = p(r, start);
    const [x2, y2] = p(r, end);
    const [x3, y3] = p(inner, end);
    const [x4, y4] = p(inner, start);
    return `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${inner},${inner} 0 ${large} 0 ${x4},${y4} Z`;
  }

  const active = slices.find((s) => s.key === hover);

  return (
    <div className="type-chart">
      <svg
        className="donut"
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={
          "Referral types: " +
          slices
            .map((s) => s.label + " " + percent(s.count, total) + "%")
            .join(", ")
        }
      >
        {slices.map((s) => {
          const sweep = (s.count / total) * Math.PI * 2;
          // A full circle can't be drawn as one arc, so stop just short.
          const d = arc(angle, angle + Math.min(sweep, Math.PI * 2 - 0.0001));
          angle += sweep;
          return (
            <path
              key={s.key}
              d={d}
              fill={s.color}
              className={
                "donut-slice" +
                (hover === s.key || selected === s.key ? " is-hover" : "")
              }
              tabIndex={0}
              role="button"
              aria-label={s.label + ", " + percent(s.count, total) + "%"}
              onMouseEnter={() => setHover(s.key)}
              onMouseLeave={() => setHover(null)}
              // Keyboard focus only: a mouse click shouldn't leave it stuck on.
              onFocus={(e) =>
                e.target.matches(":focus-visible") && setHover(s.key)
              }
              onBlur={() => setHover(null)}
              onClick={() => onSelect(s.key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(s.key);
                }
              }}
            />
          );
        })}
        <text className="donut-value" x={c} y={c + 2} textAnchor="middle">
          {active ? percent(active.count, total) + "%" : total}
        </text>
        <text className="donut-label" x={c} y={c + 20} textAnchor="middle">
          {active ? active.label : "referrals"}
        </text>
      </svg>

      <ul className="donut-legend">
        {slices.map((s) => (
          <li key={s.key}>
            <span className="donut-swatch" style={{ background: s.color }} />
            <span className="donut-legend-name">{s.label}</span>
            <span className="donut-legend-pct">{percent(s.count, total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TypeBreakdown({ referrals, selected, onSelect }) {
  const total = referrals.length;

  const types = useMemo(
    () =>
      REFERRAL_TYPES.map((type) => {
        const ofType = referrals.filter((r) => r.type === type);
        const c = {};
        ofType.forEach((r) => {
          const name = referralCategory(r);
          c[name] = (c[name] || 0) + 1;
        });
        return {
          type,
          count: ofType.length,
          providers: Object.entries(c)
            .sort((a, b) => b[1] - a[1])
            .map(([name, n]) => ({ name, n })),
        };
      }),
    [referrals],
  );

  return (
    <>
      <TypeDonut
        types={types}
        total={total}
        selected={selected}
        onSelect={onSelect}
      />
      <div className="summary-cells">
        {types.map(({ type, count, providers }) => (
          <button
            key={type}
            className={"summary-cell" + (selected === type ? " is-active" : "")}
            onClick={() => onSelect(type)}
            aria-expanded={selected === type}
          >
            <span className="summary-label">{type}</span>
            <span className="summary-value">
              {percent(count, total) + "%"}
            </span>
            <span className="summary-sub">
              {count + " of " + total + " referrals"}
            </span>
            {/* Spans, not a list: buttons only allow inline content */}
            <span className="summary-providers">
              {providers.map((p) => (
                <span key={p.name} className="summary-provider">
                  <span className="summary-provider-name">{p.name}</span>
                  <span className="summary-provider-pct">
                    {percent(p.n, count) + "%"}
                  </span>
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

// Expands under the clicked metric with a preview of the matching referrals.
function MetricDetail({ focus, referrals, total, onClose, onOpenLookup }) {
  const ref = useRef(null);
  const rows = referrals
    .filter((r) => matchesFocus(r, focus))
    .sort((a, b) => referralDay(b).localeCompare(referralDay(a)));
  const shown = rows.slice(0, PREVIEW_ROWS);

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  return (
    <div className="metric-detail" ref={ref}>
      <div className="metric-detail-head">
        <h3>
          {focusLabel(focus)}
          <span className="metric-detail-count">
            {rows.length} referrals · {percent(rows.length, total)}% of all
          </span>
        </h3>
        <button
          className="icon-btn"
          onClick={onClose}
          aria-label="Close details"
        >
          ×
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="privacy-note">No referrals in this group.</p>
      ) : (
        <div className="sheet-scroll">
          <table className="sheet-table metric-preview">
            <thead>
              <tr>
                {PREVIEW_COLUMNS.map((c) => (
                  <th key={c.key} scope="col">
                    <span className="preview-th">{c.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  {PREVIEW_COLUMNS.map((c) => (
                    <td key={c.key} className={"col-" + c.key}>
                      {c.render ? c.render(r) : c.value(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="metric-detail-foot">
        {rows.length > shown.length && (
          <span className="field-help">
            Showing {shown.length} of {rows.length}
          </span>
        )}
        <button className="btn btn-secondary" onClick={onOpenLookup}>
          View in Referral Lookup →
        </button>
      </div>
    </div>
  );
}
