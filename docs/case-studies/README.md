# Case studies

Where write-ups of shipped work live. One file per piece of work, three beats
each, no exceptions.

## Adding the next case

**Where it goes:** `docs/case-studies/<slug>.md`, linked from the root
[`README.md`](../../README.md#case-studies).

**Steps, about 20 minutes:**

1. Copy [`_template.md`](./_template.md) to `<slug>.md`.
2. Fill the three beats, one short paragraph each:
   - **Problem** — what was broken, for whom, and what it cost them.
   - **What I did** — the two or three decisions that mattered, plus one thing
     that went wrong and what caught it.
   - **What came of it** — a number or a link: a score, a duration, a test
     count, a deployed URL.
3. Add a row to the table below.
4. Commit as `docs(case): <title>`.
5. Link it from the root README's Case studies section.

**The rule:** if beat 3 has no number and no link, the case is not finished.

**The reminder:** import [`../reminders/next-case.ics`](../reminders/next-case.ics)
— first Monday of every month, 10:00, 30 minutes, with a 15-minute alert.
Proof it is actually in the calendar, not just in the repo:
[`reminder-imported.png`](../reminders/reminder-imported.png).

## Next up

**Multi-page results view** — `/results` shows the one page you submitted,
while the audit API already handles up to 10. Target: mid-January 2027.

Done when:

- `/results` renders every audited page with its own score
- the worst-performing page is called out
- screenshots in `docs/screenshots/` are refreshed
- the "Single-page UI" row is gone from the README decisions table
- this folder has a new file

## Cases

| Case | Shipped | Result |
|---|---|---|
| *(next)* Multi-page results view | — | — |
