// Lookup and Metrics fed rows shaped like the Supabase "FORM_RESPONSES"
// table, converted by the same fromDbForm the live dashboard uses. No server
// or Supabase account needed: this checks how the two pages handle what real
// rows look like (true/false answers, empty dates, "None" providers,
// timestamps, Cancelled).
import { fireEvent, render, screen, within } from "@testing-library/react";
import { fromDbForm } from "../forms/formsService";
import Metrics from "./Metrics";
import ReferralLookup from "./ReferralLookup";
import { daysAgoISO, referralCategory } from "./referrals";

// jsdom has no scrollIntoView; Metrics calls it when a card opens.
beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

// Full timestamp, the way Postgres sends createdDate.
function timestampDaysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString();
}

let nextId = 1;

// One database row, with the defaults the table would hold.
function dbRow(fields = {}) {
  const id = nextId++;
  return {
    formId: id,
    clientId: "FV-" + (20000 + id),
    referralDate: daysAgoISO(id),
    patientName: "Test Patient " + id,
    preferredLanguage: "English",
    referralType: "Health Care",
    healthcareProviderType: "Primary Care",
    socialServiceProviderType: "None",
    referralOtherDescription: null,
    organizationName: "Test Health Center",
    referralReason: "Test reason",
    referralOutcomeConsent: true,
    contactMethod: "Phone",
    phoneNumber: "617-555-0100",
    phoneNumberPreferredContactMethod: "Call",
    followupEmail: null,
    otherContactInfo: null,
    appointmentMade: false,
    appointmentDate: null,
    referralStatus: "New",
    followupNotes: null,
    createdBy: "00000000-0000-0000-0000-000000000000",
    createdDate: timestampDaysAgo(id),
    updatedBy: null,
    updatedDate: null,
    ...fields,
  };
}

// 13 rows. 12 fall in the last 30 days, one of them only through its
// createdDate (no referral date). The 13th has no date at all, so it only
// counts in "All time".
//   Okay to follow up: 7 of 12   Appointment booked: 5 of 12
//   Cancelled: 5 of 12           Type: 6 health care, 6 social service
function buildRows() {
  nextId = 1;
  const social = {
    referralType: "Social Service",
    healthcareProviderType: "None",
    socialServiceProviderType: "Food",
    organizationName: "Test Food Bank",
  };
  return [
    dbRow({ appointmentMade: true, referralStatus: "Scheduled" }),
    dbRow({ appointmentMade: true, referralStatus: "Completed" }),
    dbRow({ appointmentMade: true }),
    dbRow({ referralStatus: "Cancelled" }),
    dbRow({ referralStatus: "Cancelled" }),
    dbRow({ referralStatus: "Contacted" }),
    dbRow({ ...social, appointmentMade: true }),
    dbRow({ ...social, appointmentMade: true, referralOutcomeConsent: false }),
    dbRow({ ...social, referralOutcomeConsent: false, referralStatus: "Cancelled" }),
    dbRow({ ...social, referralOutcomeConsent: false, referralStatus: "Cancelled" }),
    dbRow({ ...social, referralOutcomeConsent: false, referralStatus: "Cancelled" }),
    // Referral date left empty: falls back to when the row was entered.
    dbRow({ ...social, referralDate: null, referralOutcomeConsent: false }),
    // No date at all.
    dbRow({ referralDate: null, createdDate: null, referralOutcomeConsent: null }),
  ];
}

function referrals() {
  return buildRows().map(fromDbForm);
}

// The funnel card whose label starts with `label`, e.g. "Cancelled".
function card(label) {
  return screen.getByRole("button", { name: new RegExp("^" + label) });
}

describe("fromDbForm", () => {
  test("turns database values into what the pages expect", () => {
    const list = referrals();
    const first = list[0];
    expect(first.okToContact).toBe("Yes");
    expect(first.appointmentMade).toBe("Yes");
    // "None" (a skipped provider in older rows) becomes blank.
    expect(first.socialProvider).toBe("");
    expect(referralCategory(first)).toBe("Primary care");
    expect(list[7].okToContact).toBe("No");
    expect(list[12].okToContact).toBe("");
    expect(list[3].status).toBe("Cancelled");
    expect(list[11].date).toBe("");
  });
});

describe("Metrics with database rows", () => {
  test("counts every referral, including cancelled ones", () => {
    render(<Metrics referrals={referrals()} onBack={() => {}} onDrillDown={() => {}} />);
    // Default range is the last 90 days: everything but the undated row.
    expect(within(card("Referrals made")).getByText("12")).toBeInTheDocument();
    expect(within(card("Okay to follow up")).getByText("58%")).toBeInTheDocument();
    expect(within(card("Appointment booked")).getByText("42%")).toBeInTheDocument();
    expect(within(card("Cancelled")).getByText("42%")).toBeInTheDocument();
    expect(within(card("Cancelled")).getByText("5 of 12 referrals")).toBeInTheDocument();
  });

  test("an empty referral date falls back to the created date", () => {
    render(<Metrics referrals={referrals()} onBack={() => {}} onDrillDown={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Last 30 days" }));
    expect(within(card("Referrals made")).getByText("12")).toBeInTheDocument();
  });

  test("a row with no date at all only counts in All time", () => {
    render(<Metrics referrals={referrals()} onBack={() => {}} onDrillDown={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "All time" }));
    expect(within(card("Referrals made")).getByText("13")).toBeInTheDocument();
  });

  test("the Cancelled card drills down to cancelled referrals", () => {
    const onDrillDown = jest.fn();
    render(<Metrics referrals={referrals()} onBack={() => {}} onDrillDown={onDrillDown} />);
    fireEvent.click(card("Cancelled"));
    fireEvent.click(screen.getByRole("button", { name: /view in referral lookup/i }));
    expect(onDrillDown).toHaveBeenCalledWith({ key: "cancelled", range: "Last 90 days" });
  });

  test("small groups show their real numbers and rows", () => {
    // 8 of 9 said okay to follow up; the 1 who didn't is the only "Other"
    // referral. Nothing is hidden, however small.
    nextId = 1;
    const rows = [
      ...Array.from({ length: 8 }, () => dbRow()),
      dbRow({
        referralType: "Other",
        healthcareProviderType: "None",
        referralOutcomeConsent: false,
      }),
    ].map(fromDbForm);
    render(<Metrics referrals={rows} onBack={() => {}} onDrillDown={() => {}} />);
    expect(within(card("Okay to follow up")).getByText("8 of 9 referrals")).toBeInTheDocument();
    expect(screen.queryByText("<5")).not.toBeInTheDocument();
    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();

    // The "Other" type has 1 referral; clicking it lists that patient.
    fireEvent.click(screen.getByRole("button", { name: /^Other\s*\d/ }));
    expect(screen.getByText("1 referrals · 11% of all")).toBeInTheDocument();
    expect(screen.getByText("FV-20009")).toBeInTheDocument();
  });

  test("shows loading instead of zeros while data loads", () => {
    render(<Metrics referrals={[]} status="loading" onBack={() => {}} onDrillDown={() => {}} />);
    expect(screen.getByText("Loading referrals…")).toBeInTheDocument();
    expect(screen.queryByText("Referrals made")).not.toBeInTheDocument();
  });
});

describe("Referral Lookup with database rows", () => {
  function renderLookup(props = {}) {
    const onOpen = jest.fn();
    const utils = render(
      <ReferralLookup referrals={referrals()} onBack={() => {}} onOpen={onOpen} {...props} />,
    );
    return { ...utils, onOpen };
  }

  test("lists every row with IDs only, no names", () => {
    renderLookup();
    expect(screen.getByText("13 of 13 rows")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "FV-20001" })).toBeInTheDocument();
    expect(screen.queryByText(/Test Patient/)).not.toBeInTheDocument();
    expect(screen.queryByText(/617-555/)).not.toBeInTheDocument();
  });

  test("rows without a referral date show a dash", () => {
    renderLookup();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  test("a Metrics drill-down on Cancelled shows only cancelled rows", () => {
    renderLookup({ initialFocus: { key: "cancelled", range: "Last 90 days" } });
    expect(screen.getByText("5 of 13 rows")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remove filter status: cancelled/i })).toBeInTheDocument();
  });

  test("filters and search survive opening a referral and coming back", () => {
    const { onOpen, unmount } = renderLookup();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "FV-20004" } });
    expect(screen.getByText("1 of 13 rows")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "FV-20004" }));

    const [opened, listState] = onOpen.mock.calls[0];
    expect(opened.clientId).toBe("FV-20004");
    unmount();

    renderLookup({ savedState: listState });
    expect(screen.getByRole("searchbox")).toHaveValue("FV-20004");
    expect(screen.getByText("1 of 13 rows")).toBeInTheDocument();
  });

  test("shows loading instead of 'no matches' while data loads", () => {
    renderLookup({ referrals: [], status: "loading" });
    expect(screen.getByText("Loading referrals…")).toBeInTheDocument();
    expect(screen.queryByText(/no referrals match/i)).not.toBeInTheDocument();
  });
});
