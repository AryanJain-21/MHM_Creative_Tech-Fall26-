import { EMPTY_REFERRAL, checkReferral, clearSkippedFields } from "./referrals";

const TODAY = "2026-12-10";
const check = (fields) =>
  checkReferral(clearSkippedFields({ ...EMPTY_REFERRAL, ...fields }), TODAY);

const valid = {
  clientId: "MRN-55012",
  patient: "Test Person",
  date: "2026-12-01",
  type: "Health care",
  healthProvider: "Specialist",
  reason: "Eye exam",
};

test("a complete referral passes", () => {
  expect(check(valid)).toEqual({});
});

test("patient ID, reason and provider type are required; name is optional", () => {
  expect(Object.keys(check({ type: "Health care" })).sort()).toEqual([
    "clientId",
    "healthProvider",
    "reason",
  ]);
  expect(check({ ...valid, patient: "" })).toEqual({});
});

test("dates must make sense", () => {
  expect(check({ ...valid, date: "2026-12-11" }).date).toBeTruthy();
  expect(check({ ...valid, appointmentMade: "Yes" }).appointmentDate).toBeTruthy();
  expect(
    check({ ...valid, appointmentMade: "Yes", appointmentDate: "2026-11-30" }).appointmentDate
  ).toBeTruthy();
  expect(check({ ...valid, appointmentMade: "Yes", appointmentDate: "2026-12-20" })).toEqual({});
});

test("contact details are checked for the chosen method only", () => {
  const phone = (p) => check({ ...valid, okToContact: "Yes", contactMethod: "Phone", phone: p });
  expect(phone("617-555-01").phone).toBeTruthy();
  expect(phone("+1 (617) 555-0142")).toEqual({});
  const email = (e) => check({ ...valid, okToContact: "Yes", contactMethod: "Email", email: e });
  expect(email("name@example").email).toBeTruthy();
  expect(email("name@example.com")).toEqual({});
  expect(check({ ...valid, okToContact: "Yes" }).contactMethod).toBeTruthy();
  // Not contactable: leftover contact details are ignored.
  expect(check({ ...valid, okToContact: "No", contactMethod: "Phone", phone: "1" })).toEqual({});
});
