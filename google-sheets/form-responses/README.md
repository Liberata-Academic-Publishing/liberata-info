# Form responses sheet

Keeps a Google Sheet level with everything people send through the site's contact and beta forms:
one tab per form, one row per response, old ones included.

```
Google Sheet ──every 5 minutes──▶ form-responses (Edge Function) ──▶ contact_messages, beta_signups
```

The sheet asks and the function answers. Each run fetches every response and adds the ones the sheet
does not have, matched by the ID column, so an outage on either side delays a response and never loses
one. The sync only ever adds rows: sorting, filtering, correcting a cell and adding columns are all
safe. A question added to a form later arrives by itself, in a new column at the right.

The sheet holds names, addresses and messages. Keep it private, share it with named people, and keep
its link out of this repository.

## Setting it up

In the Google account that should own the sheet:

1. Create a spreadsheet, open **Extensions > Apps Script** and paste in `Code.gs`. If Google answers
   "Page Not Found", the browser is signed in to several accounts: use a window with only this one.
2. Run `setUp` and allow the access it asks for: this spreadsheet, calling the function, and running
   on a schedule. It prints `SHEET_KEY_SHA256 = …`. If it answers "An unknown error has occurred"
   and asks for nothing, reload the editor and run it again.
3. Put that value into `supabase/functions/form-responses/index.ts` and deploy the function (see its
   README). It is a fingerprint of the sheet's key, not the key, so it is safe to commit.
4. In the sheet, choose **Liberata > Sync now**.

After a change to `Code.gs` here, paste it into the script editor again. Nothing deploys it.

## Checking it works

The **About** tab says when the sheet last caught up and what went wrong if it did not. Google also
e-mails the owner when a scheduled run fails.

| The About tab says | What to do |
|---|---|
| answered 401 | The function does not know this sheet's key. Run `setUp` again and compare the value it prints with the one in the function. |
| answered 502 | The function could not read the database. It catches up by itself once that works. |
| has no "ID" header | Someone renamed or deleted that header. Put it back. |

## Looking after it

- **Replace the key**, for example after someone who could open the script has left: delete `KEY` under
  **Project Settings > Script properties**, then repeat steps 2 and 3. The old key stops working with
  the deploy.
- **Move it to another account:** run `setUp` there, and delete the old account's triggers under
  **Triggers** in its script editor. Triggers belong to the person who made them.
- **Remove a person's data:** delete their row in the database first, then in the sheet. A row that is
  only deleted in the sheet comes back.
