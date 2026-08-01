# Family Quest

> © 2026. All rights reserved. Personal family chore app.
> Not licensed for redistribution — see `LICENSE.txt`.

Five self-contained pages, one shared rotation. Each child gets their own chart;
settings get the Quest Hall.

**Every page is a single standalone file.** Open `index.html` and the whole app is
there — no other file needs to load for it to work. `index.html` asks who is using
the phone the first time it opens, then it *is* that child's chart from then on.

Everything a child ticks stays in their own browser. Nothing is uploaded, there is
no account and no server. When you want to see how someone is going, they send you
a 23-character code.

---

## Putting it on GitHub Pages

1. Make a new repository. Public is fine — no personal data is in these files, and
   the pages carry `noindex` so they stay out of search results.
2. Upload everything in this folder to the root of the repo.
3. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.**
4. A minute later you'll have `https://<you>.github.io/<repo>/`. That's the front
   door, with a link to each page:

   | Who | Address | What it does |
   |---|---|---|
   | Anyone | `…/` | Asks who's using the phone, then becomes their chart |
   | Child 1 | `…/child1.html` | Goes straight to that chart |
   | Child 2 | `…/child2.html` | |
   | Child 3 | `…/child3.html` | |
   | You | `…/parent.html` | The Quest Hall |

   The plain address is usually all you need — hand each child the same link and
   they pick their own shield. The numbered addresses are there if you'd rather
   send each child a link that can't be picked wrong.

5. Open the address on their phone and add it to the home screen —
   **Share → Add to Home Screen** on iPhone, **menu → Install app** on Android.
   Each one installs as its own app with its own icon and colour.

It works with no signal once installed.

---

## How the rotation works

Straight off the paper charts, and verified against them by `test.js`.

**Every day, everyone:** tidy your space · pull 3 weeds · homework and reading.

**Rotating jobs** come in two kinds, and each job can be set to either in the editor.

*Changes every day.* A different child each day, walking on one place a day and
again every Monday. The dog's bowl and the path rocks work this way:

| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|---|
| Dog's food and water 🐕 | 1 | 2 | 3 | 1 | 2 | 3 | 1 |
| Clear the rocks 🪨 | 2 | 3 | 1 | 2 | 3 | 1 | 2 |

Nobody ever gets the same job two days running, and across three weeks every child
has had every weekday.

*Holds a block.* One child takes Mon–Wed, another Thu–Fri, another Sat–Sun. The
bedtime check works this way:

| | Mon–Wed | Thu–Fri | Sat–Sun |
|---|---|---|---|
| Bedtime check 🔒 | Child 3 | Child 2 | Child 1 |

Week 0 is the week of 13 July 2026. **Every Monday everything shifts one child**, so
the cycle comes back around every three weeks and the weekly job counts stay within
one of each other.

**Weekend extras** rotate the same way. Backyard toys goes to all three on
different days; the bathroom and the dishwasher each have a turn where one child
sits it out, which is the "next chore list" note on the paper version. The child's
own page tells them what they're sitting out and that it comes back next time.

**Sunday's dog poo and pig cage** are all three of them together, every week.

To change who starts where, edit the `base` and `slots` arrays in `quest.js` — the
comments there explain the indexing. Run `node test.js` afterwards and it'll tell
you if the rotation stopped being fair.

---

## Asking before doing something

Nothing uses the browser's own confirm box. Installed apps suppress those — and a
suppressed confirm answers "no", so the action silently does nothing while looking
like it worked. Every destructive step asks with a sheet inside the app instead,
and `ui-test-dialogs.js` runs the whole set with dialogs forced off.

## Settings and the passcode

The fourth tab is **Settings**, behind a four-digit code. It ships as **9876** and
unlocks for the session only — closing the app relocks it. The chart, purse and
share screens stay open; only the parts that could be abused are gated.

Be clear-eyed about what this is: the shipped code sits in a file served from
GitHub Pages, so anyone who thinks to view the page source can read it. It stops an
opportunistic tap, not a determined teenager. **Settings → Passcode** sets your own,
which is stored on the device and is genuinely not lookup-able. There is no recovery
if you forget it — clearing the site data is the only way back.

## Reading, and jobs that record a number

Homework and reading are separate jobs. Reading has a **minutes box instead of a
tick**, with − and + steppers, and a meter under the shield tracking the week
against the 60-minute target.

The target is weekly, not daily, so hitting 60 minutes **settles all seven reading
rows at once** — 60 minutes across three evenings shouldn't leave four days looking
missed. Entering minutes is the tick; there is no separate box to check.

Any job can be turned into a minutes job: **Settings → edit a job → weekly minutes
target**. Leave it empty for a plain tick.

## What each row says

The label under a job's name is written to be true of **that row**, not of the week
in general:

| Label | Meaning |
|---|---|
| Your turn today | It's yours and the row is today's |
| Your turn | It's yours, on a different day this week |
| Yours Thu–Fri | A job held for a run of days, naming the run |
| All three of you | Everyone does it together |
| *(no label)* | A fixed daily job — always everyone's, every day |

Everything that rotates uses the same ownership wording, weekend extras included.
Labelling one by *when* it's yours and another only by *what kind of job it is* made
the second read as though it might be somebody else's.

`ui-test-tags.js` checks this by walking every row against its day heading, and a
second pass moves "today" through all seven days to make sure nothing claims a day
that isn't its own.

## Ticking

A job can only be ticked **on its own day**. Tomorrow's jobs show a padlock;
yesterday's show a dash and say a grown-up can open them. Today's tick and untick
freely on a tap — no confirmation, because a mis-tap should cost one tap.

**Settings → Ticking rules → Allow catching up** opens earlier days in the current
week, for when someone did the job but forgot to tick it. Past weeks are always
read-only.

## Shields, crests and money

- Each week is a shield split into **seven plates**, one per day. Finish a day's
  jobs and that plate lights up in the child's house colour.
- A shield seals, and pays **one crest**, on either of two routes: **90% of the
  week's jobs**, or **six of the seven plates lit**. Whichever comes first.

  The second route matters more than it looks. A week is around 32 jobs and Sunday
  alone can be 7 or 9 of them, so 90% leaves only three spare — miss one busy day
  and the week is mathematically lost by Sunday lunchtime. Six full days out of
  seven forgives one whole day off while still refusing a week of scattered
  half-effort.
- Crests are spendable currency, not just a score. A **bonus treat costs 2**, a
  **family reward costs 4**, and spending deducts them.
- **Money quests** run a separate dollar balance. Finishing every single job on the
  chart adds $10 on its own; the reading quests are claimed by tapping.

## Codes

Two kinds, both short enough to text.

**Child → you.** `CQ1.1.5.dmrdmr8.7.45.eu` — the whole week's ticks, crests and
dollars. The child taps **Share → Copy code**. You paste it into the Hall.

**You → child.** `CQD.2.-2.15.0j655.3k` — an adjustment. Build it on the **Adjust**
tab (dock crests, add dollars, mark a payout), give it to the child, they paste it
into their **Share** screen. Each one works exactly once, so a code can't be
applied twice.

Every code carries a checksum, so a mistyped one is refused rather than silently
applying the wrong thing.

## Copyright

Every page carries a notice in its head, a banner at the top of its script, and one
in its manifest. It's also visible to anyone using the app, under **Settings →
About** and in the Hall. `LICENSE.txt` spells out all-rights-reserved and credits
the two typefaces, which are open-licensed.

The year comes from `new Date().getFullYear()` at build time, so rebuilding rolls it
over. There's no name in the notice — add one in `build_pages.js` and `LICENSE.txt`
if you want, but bear in mind a public repo makes it public.

A caveat worth being honest about: this is a deterrent, not a lock. Anything served
from GitHub Pages can be viewed and saved by whoever finds it. The notice tells
people they may not reuse it; it can't stop them. If that matters, make the repo
private and install to the phones another way.

## Nothing private is in this repo

No real name appears in any file here. The three slots ship as **Child 1, Child 2
and Child 3**; the app asks for names once it is installed and keeps them in that
browser's storage. A child typing their name is writing to their own phone, not to
GitHub — pushing an update never carries a name with it, and pulling one never
overwrites what they typed.

Before every push, run:

```
node check-private.js
```

Copy `private-words.example.txt` to `private-words.txt`, put your children's names
in it one per line, and the check fails if any of them appear in a file that would
be uploaded. `private-words.txt` is gitignored, so the list itself is never
published either.

The one place names do travel is inside the **chore-list code**, so you can set up
four phones without typing them four times. That code is pasted phone to phone and
is never uploaded. The weekly progress codes carry ticks and totals only, no names.

## Colour and symbol

Each child picks a **house colour** from eight, and a **symbol** from sixteen — or
types their own emoji. Both are offered during setup, before the app even starts,
and can be changed any time under **Settings → Colour and symbol**. Taps apply
straight away, so they can watch the app recolour while choosing.

The colour drives the whole app: the shield plates, the tab bar, buttons, tags. The
symbol sits as the boss in the middle of the shield and in the header sigil.

Both are stored on that phone only, so two children who both want violet can have
it. The colour is written as inline custom properties, which is why any of the
eight works and not just the three the slots ship with.

## Names

The three slots ship as **Child 1, Child 2 and Child 3**. Nobody's real name is in
any file, which is what makes a public repo safe.

Setup asks for the child's own name **and their brothers'**, because the rotation is
only useful if you can see who has what. Once all three are in, every roster in the
app — the daily grid, the block tables, the weekend extras, the Quest Hall — says
each child's real name rather than "Child 2".

All three can be re-edited any time under **Settings → Everyone's names**, or in the
Hall. Names are stored on the device, shared by all four pages on it.

To save typing them on four phones, names ride along inside the **chore-list code** —
paste that once and a phone has both the jobs and the names. They are deliberately
kept out of the list's stamp, so renaming somebody never makes two phones look out
of step.

Blank names fall back to the numbered labels, so nothing breaks if you skip it.

## Editing the chore list

**Settings** holds a full editor, split into the four kinds of job: every day,
rotating, weekend extras, and all-three-together. Every row can be tapped to edit,
moved with ↑ ↓, or removed with ✕, and each section has an **Add a job** button.
There's a **Put the original chore list back** at the bottom.

Editing a rotating job lets you choose whether it changes every day or holds a
block, and who starts where. Editing a weekend extra lets you set each child's day,
or set one to *sits out* to give them a rest turn.

### Keeping the phones in step

The sync codes are a row of bits in chore-list order, so every device has to agree
about the list. Each list therefore has a four-character **stamp**, shown in
Settings and in the Hall, and it travels inside every week code.

After you change anything, tap **Copy chore-list code** and paste it into the other
phones. If you forget, nothing breaks quietly — the Hall reads the totals but says
plainly that the lists don't match and shows both stamps.

To change the list permanently for any new install, edit `DEFAULT_PLAN` in
`quest.js` and rebuild.

## Files

**Built pages — these are what you actually deploy.** Each is one complete file.

| File | What it is |
|---|---|
| `index.html` | The app. Asks who's using the phone, then becomes their chart |
| `child1.html`, `child2.html`, `child3.html` | The same app, pinned to one slot |
| `parent.html` | Quest Hall |
| `sw.js`, `manifest*.json`, `icon-*.png` | Offline support and home-screen icons |

**Sources — edit these, then rebuild.** They aren't loaded by the pages at runtime;
`build_pages.js` inlines them.

| File | What it is |
|---|---|
| `quest.js` | Rotation, storage, sealing, codes |
| `app.js` | The child app |
| `parent.js` | The Quest Hall |
| `quest.css` | All the styling |
| `build_pages.js` | Inlines the above into the five pages. `node build_pages.js` |
| `make_icons.py` | Regenerates the icons. `python3 make_icons.py` |
| `test.js`, `test-body.js` | Rotation, locking and codes. `node test.js` |
| `ui-test.js` | Drives the built child page in a real DOM. `npm i jsdom && node ui-test.js` |
| `ui-test-parent.js` | Same for the Hall. `node ui-test-parent.js` |
| `ui-test-dialogs.js` | Every destructive action, with native dialogs suppressed |
| `ui-test-theme.js` | Colour and symbol picking, including across a restart |
| `ui-test-review.js` | The bugs found in review: sealing, full storage, stale codes |
| `ui-test-names.js` | Naming all three, and the names reaching every roster |
| `ui-test-privacy.js` | Proves a typed name never leaves the device |
| `check-private.js` | Pre-push scan for anything private. `node check-private.js` |
| `ui-test-legal.js` | Checks the copyright notice is present and visible |
| `ui-test-reading.js` | Reading minutes, the weekly target, and the shield reveal |
| `ui-test-lock.js` | The Settings passcode, including changing it |
| `ui-test-tags.js` | Every row's label is true of the row it's on |
| `LICENSE.txt` | All rights reserved, plus the font licences |

After changing anything, bump `V` in `sw.js` so phones pick up the new version.
