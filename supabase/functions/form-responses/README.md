# form-responses

Hands every contact message and beta sign-up to the team's Google Sheet. The sheet and its script are
described in [`google-sheets/form-responses`](../../../google-sheets/form-responses/README.md).

Only the sheet can call it: its script sends a random key as `x-sheet-key`, and this function knows the
key's SHA-256 (`SHEET_KEY_SHA256` in `index.ts`). Without a match it answers 401. It needs no secrets
of its own, because Supabase gives every function the database address and key it reads with.

```sh
supabase functions deploy form-responses --no-verify-jwt --project-ref fkoqpbnywedlexlumryt
```

`--no-verify-jwt` is required: the script sends no Supabase token, and its own key is what guards the
endpoint.
