-- Emails the team when a beta_signups row is inserted.
-- Apply only to the info-site project, fkoqpbnywedlexlumryt, in one transaction,
-- after deploying the send-beta-signup-email function.
-- Adds a function and an INSERT trigger; no existing signups are scanned.
-- Roll back with:
--   drop trigger if exists on_beta_signup_created on public.beta_signups;
--   drop function if exists public.notify_beta_signup();
--
-- Same shape as 20260925000000_contact_email_notification: the browser's insert
-- is unchanged, this trigger fires afterwards and calls the Edge Function,
-- which holds the Resend key. The signup is committed before the email is
-- attempted, so a Resend outage costs a notification, never a signup. A
-- duplicate ORCID fails the insert, so it sends nothing.
--
-- Reuses the contact form's Vault secret (contact_webhook_secret) and pg_net,
-- both already present, so there is no new one-time setup.

set local lock_timeout = '5s';
set local statement_timeout = '15s';

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_beta_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  webhook_secret text;
begin
  select decrypted_secret into webhook_secret
  from vault.decrypted_secrets
  where name = 'contact_webhook_secret';

  if webhook_secret is null then
    -- Never block the insert: the signup matters more than the email.
    raise warning 'contact_webhook_secret missing from vault; skipping notification';
    return new;
  end if;

  perform net.http_post(
    url := 'https://fkoqpbnywedlexlumryt.supabase.co/functions/v1/send-beta-signup-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', webhook_secret
    ),
    body := jsonb_build_object('record', to_jsonb(new)),
    timeout_milliseconds := 10000
  );

  return new;
end;
$$;

-- Only the table trigger invokes this definer function; it is not a public RPC.
revoke all on function public.notify_beta_signup()
  from public, anon, authenticated, service_role;

drop trigger if exists on_beta_signup_created on public.beta_signups;

create trigger on_beta_signup_created
after insert on public.beta_signups
for each row execute function public.notify_beta_signup();
