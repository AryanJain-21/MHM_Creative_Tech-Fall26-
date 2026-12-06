-- Brings public."FORM_RESPONSES" in line with the referral dashboard (mhm-app/src/dashboard).
--
-- * Adds the two fields the dashboard form has that the table didn't.
-- * Uses the dashboard's follow-up statuses (New, Contacted, Scheduled, Completed)
--   plus Cancelled. Existing "Created" rows become "New".
-- * Lets phone preference hold both choices ("Call, Text").
-- * Allows blanks for questions the form skips (see clearSkippedFields in
--   mhm-app/src/dashboard/referrals.js).
--
-- Works whether the status / phone-preference columns are currently enums or text:
-- both are converted to text with a check constraint.
-- Run it once in the Supabase SQL editor, or with `supabase db push`.

begin;

-- 1. New columns
alter table public."FORM_RESPONSES"
  add column if not exists "referralOtherDescription" text,
  add column if not exists "followupNotes" text;

-- 2. Drop any existing check constraints on the two columns we're redefining
do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public."FORM_RESPONSES"'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%referralStatus%'
        or pg_get_constraintdef(oid) ilike '%phoneNumberPreferredContactMethod%')
  loop
    execute format('alter table public."FORM_RESPONSES" drop constraint %I', c.conname);
  end loop;
end $$;

-- 3. Referral status
alter table public."FORM_RESPONSES"
  alter column "referralStatus" drop default,
  alter column "referralStatus" type text using "referralStatus"::text;

update public."FORM_RESPONSES"
  set "referralStatus" = 'New'
  where "referralStatus" is null or "referralStatus" = 'Created';

alter table public."FORM_RESPONSES"
  alter column "referralStatus" set default 'New',
  alter column "referralStatus" set not null,
  add constraint form_responses_referral_status_check
    check ("referralStatus" in ('New', 'Contacted', 'Scheduled', 'Completed', 'Cancelled'));

-- 4. Phone preference: '', 'Call', 'Text' or 'Call, Text'
alter table public."FORM_RESPONSES"
  alter column "phoneNumberPreferredContactMethod" drop default,
  alter column "phoneNumberPreferredContactMethod" type text
    using "phoneNumberPreferredContactMethod"::text,
  add constraint form_responses_phone_preference_check
    check ("phoneNumberPreferredContactMethod" is null
      or "phoneNumberPreferredContactMethod" in ('Call', 'Text', 'Call, Text'));

-- 5. Questions the form can skip are allowed to be blank
alter table public."FORM_RESPONSES"
  alter column "clientId" drop not null,
  alter column "referralDate" drop not null,
  alter column "preferredLanguage" drop not null,
  alter column "healthcareProviderType" drop not null,
  alter column "socialServiceProviderType" drop not null,
  alter column "organizationName" drop not null,
  alter column "referralOutcomeConsent" drop not null,
  alter column "contactMethod" drop not null,
  alter column "phoneNumber" drop not null,
  alter column "phoneNumberPreferredContactMethod" drop not null,
  alter column "followupEmail" drop not null,
  alter column "otherContactInfo" drop not null,
  alter column "appointmentMade" drop not null,
  alter column "appointmentDate" drop not null;

-- 6. Who created the row defaults to the signed-in user
alter table public."FORM_RESPONSES"
  alter column "createdBy" set default auth.uid(),
  alter column "createdDate" set default now();

commit;

-- After running: confirm in Authentication > Policies that FORM_RESPONSES has RLS
-- enabled with select / insert / update / delete policies for authenticated users.
