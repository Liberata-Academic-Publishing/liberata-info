# send-beta-signup-email

Emails the team when someone requests early access on the beta signup page.

```
browser ──insert──▶ beta_signups ──trigger──▶ this function ──▶ Resend ──▶ inboxes
```

The same pattern as [`send-contact-email`](../send-contact-email/README.md), and
it reuses that function's setup: the `RESEND_API_KEY`, `RESEND_FROM_EMAIL` and
`CONTACT_WEBHOOK_SECRET` secrets, and the `contact_webhook_secret` Vault entry.
Signups go to `CONTACT_TO_EMAILS` (the contact form's list). Set
`BETA_SIGNUP_TO_EMAILS` only if they should go somewhere else.

## Rollout

Function first, then the trigger, so the trigger never calls a missing endpoint:

```sh
supabase functions deploy send-beta-signup-email --no-verify-jwt --project-ref fkoqpbnywedlexlumryt
```

Then apply `supabase/migrations/20261201003000_beta_signup_email_notification.sql`
in one transaction (see the contact function's README for why not `db push`).

`--no-verify-jwt` is required for the same reason as the contact function: the
trigger sends only the `x-webhook-secret` header.

## Checking it works

Submit the form, or insert a row directly (use a fresh ORCID or none — ORCID is
unique):

```sql
insert into beta_signups (first_name, last_name, institution, institutional_email, discipline, interest)
values ('Test', 'Signup', 'Liberata', 'you@example.com', 'Testing', 'Scriptura');
```

`select status_code, content from net._http_response order by created desc limit 1;`
should show `200` and `{"ok":true}` (pg_net keeps responses for a few hours). A
401 means the Vault secret and `CONTACT_WEBHOOK_SECRET` disagree; a 502 means
Resend rejected the send, and `supabase functions logs send-beta-signup-email`
carries its reason.
