# Minibus site clone — design

**Date:** 2026-10-14
**Status:** Approved for planning
**Source project:** `everydaystravel` (this repo)
**Target project:** `everydays-minibus` (new sibling repository)

---

## 1. Purpose and scope

Create a second website, in its own repository, that sells the same business —
Everydays Travel — as a **minibus** operator rather than a coach operator.

The new site is a content fork, not a product fork. Every component, layout,
style token and interaction stays byte-identical except where a copy string or
a data pick lives inside a component file. What changes is text, imagery, the
fleet it advertises, and the domain it canonicalises to.

### Decisions taken

| Question | Decision |
|---|---|
| Fleet scope | **Luxury Minibuses + Chauffeur Cars.** Executive Coaches removed. |
| Brand | **Same Everydays Travel entity** — same legal name, NAP, logo, socials, opening hours. New domain only. |
| Imagery | **Lead with the V-Class.** The 16-seater, 16-seater VIP and 19-seater keep the existing `PH` placeholder. |
| Repo creation | **Local clone, full history**, remote removed. |
| Domain | **Single placeholder constant**, swapped later by the owner. |
| Duplicate V-Class pages | **Keep both** (`chauffeur-cars/mercedes-v-class` and `luxury-minibuses/7-seater-mpv-v-class`). |
| Directory name | `everydays-minibus` |
| Everything else | **Retained.** All 9 service pages, all 5 chauffeur cars, all legal pages, `/gallery`, `/reviews`, `/faqs`, `/book`, `/about`, `/contact`. |

### Out of scope

- Any change to UI, layout, styling, or `components/ui/*`.
- Centralising the ~70 hardcoded brand strings into a config module. The brand
  name does not change, so only `siteUrl` needs to move. A brand-config
  refactor would restructure working code for no gain here.
- Creating or pushing to a GitHub remote.
- Deploying, or creating a Vercel project.
- Photographing the three unphotographed minibuses.

---

## 2. Known risk: SEO cannibalisation

Two sites under one brand, sharing one legal entity, one address, one phone
number and one set of social profiles, with overlapping subject matter.

The shared NAP and `sameAs` block are **not** the problem — that is the correct
schema signal for one business operating two web properties, and both sites
should keep it. The risk sits entirely in **prose overlap**. Google will
plausibly pick one property and suppress the other, and the coach site already
has ranking history.

This is why §5 specifies a rewrite rather than a find-and-replace. The two deep
service documents and the V-Class vehicle document must differ in wording *and*
in structure — not be reworded versions of the same paragraphs.

This mitigates the risk; it does not eliminate it. The owner has accepted it
knowingly.

A second, smaller instance of the same risk is internal: the V-Class is listed
twice in the fleet under two slugs with identical photography. The owner has
chosen to keep both, on the grounds that they catch different search intent
("V-Class chauffeur hire" vs "7 seater minibus hire"). The mitigation is that
their long-form copy must stay sharply differentiated — see §5.3.

---

## 3. Repository creation

```sh
git clone /Users/karthiksmac/Documents/Everydaystravel-parent/everydaystravel \
          /Users/karthiksmac/Documents/Everydaystravel-parent/everydays-minibus
cd /Users/karthiksmac/Documents/Everydaystravel-parent/everydays-minibus
git remote remove origin
npm install
```

**`git remote remove origin` is mandatory and immediate.** A fresh clone's
`origin` points at `https://github.com/Karthik-2110/everydaystravel.git`. Left
in place, a single reflexive `git push` would land minibus commits on the live
coach site's repository. Removing it makes that mistake impossible. The owner
adds the real remote once the GitHub repo exists.

Also required:

- Copy `.env.local` across by hand — it is gitignored and does not travel with
  the clone. Same `GOOGLE_MAPS_API_KEY` and `RESEND_API_KEY` values.
- `package.json` → `"name": "everydays-minibus"`.
- `node_modules/`, `.next/` and `tsconfig.tsbuildinfo` are gitignored and absent
  from the clone, as intended.

The wrapping directory `Everydaystravel-parent/` contains an empty accidental
`git init` — no remote, no commits, nothing tracked. Leave it alone.

---

## 4. Fleet data — the one structural change

### 4.1 `app/data/fleet.ts`

- Delete the `EXECUTIVE_COACHES` array (4 vehicles).
- Delete the four photo constants it alone used: `TURAS_35_IMAGE`,
  `COACH_49_IMAGES`, `COACH_53_IMAGES`, `COACH_55_IMAGES`.
- `FLEET_CATEGORIES` becomes two entries, **minibuses first**:
  1. `luxury-minibuses` — "Luxury Minibuses"
  2. `chauffeur-cars` — "Chauffeur Cars"
- `CHAUFFEUR_CARS` keeps all five vehicles. `LUXURY_MINIBUSES` keeps all four.
- `S_CLASS_IMAGES`, `V_CLASS_IMAGES`, `V_CLASS_VIDEOS` and `PH` all stay.
- Both surviving category `description` strings are rewritten: the minibus one
  currently reads "7 to 19 seat luxury transfers" (keep the substance, lead the
  phrasing on minibuses), the car one "Executive & prestige vehicles". These
  render in the nav dropdown and on `/fleet`.

`ALL_VEHICLE_OPTIONS` derives from `FLEET_CATEGORIES` and needs no edit.

### 4.2 Call sites that break loudly

These import the deleted export. Without them the build fails, so they belong
in the same commit:

| File | Change |
|---|---|
| `app/components/VehicleList.tsx` | remove `EXECUTIVE_COACHES` from the re-export block |
| `app/components/booking/VehiclePicker.tsx` | remove the `executive-coaches` group row |
| `app/api/quote/route.ts` | remove from the `ALL_VEHICLES` spread |
| `app/gallery/page.tsx` | remove the `[EXECUTIVE_COACHES, 'executive-coaches']` pair |

### 4.3 Call sites that break *silently* — the dangerous ones

Neither of these throws. Both degrade quietly, which is why they are called out
rather than left to be discovered:

- **`app/components/HomeServices.tsx`** — `vehiclePhoto(category, vehicle)` ends
  in `?? PH`. Three of the six homepage cards (`group-travel`, `school-trips`,
  `sports-team-travel`) point at coach slugs and would silently fall back to the
  grey placeholder. Repoint all three at minibuses.
- **`app/components/FleetCarousel.tsx`** — `HIGHLIGHTS` is resolved with
  `flatMap` and `if (!found) return []`. Two of its four entries are coaches, so
  the homepage carousel would silently shrink to two cards. Rebuild `HIGHLIGHTS`
  as four minibus/car picks.

### 4.4 Routes deleted

- `app/fleet/executive-coaches/page.tsx`
- `app/fleet/executive-coaches/[slug]/page.tsx`

Five URLs leave the site: the category page and its four vehicle pages. The
catch-all in `app/[...slug]/page.tsx` already redirects unknown paths home, so
nothing 404s.

`app/components/Navbar.tsx` needs **no edit** — its fleet dropdown regenerates
from `FLEET_CATEGORIES`, and its only brand strings are the company name, which
is unchanged.

---

## 5. Text rewrite

### 5.1 How much long-form copy actually exists

Tracing the content modules before planning changed the size of this job
substantially:

- `SERVICE_CONTENT` has entries for **two** services only: `airport-transfers`
  and `corporate`. The other seven service pages render the plain template from
  their `ServiceList.tsx` entry.
- `VEHICLE_CONTENT` has entries for **two** vehicles — `mercedes-v-class` and
  `7-seater-mpv-v-class` — and **contains no coach references at all**. The
  other seven vehicles render the plain template from their `fleet.ts` entry.
- The 9 service page files are six-line wrappers — metadata plus
  `<ServiceDetail slug="…" />`. Only their two metadata strings change.

So the deep rewrite is **two documents**: the `airport-transfers` and
`corporate` service entries.

> **Corrected 2026-10-14.** An earlier draft of this spec claimed
> `VEHICLE_CONTENT` held one entry and that a `7-seater-mpv-v-class` entry had
> to be written. Both claims were wrong: the grep behind them used `[a-z-]+`,
> which cannot match a key beginning with a digit. The entry already exists, and
> `vehicle-content.ts`'s own header comment already sets out the
> two-directions-on-one-vehicle rationale that §2 asks for — the chauffeur-cars
> page answers "Mercedes V-Class chauffeur hire", the minibuses page answers
> "7-seater MPV hire". That work was done in commit `5e43469`. The
> duplicate-V-Class mitigation is therefore **already in place and needs
> verification, not authoring.**

### 5.2 Metadata and titles

Rewrite the title/description pair in: `app/layout.tsx` (plus its `keywords`
array and OpenGraph block), `app/fleet/page.tsx`, `app/services/page.tsx`,
`app/book/page.tsx`, `app/contact/page.tsx`, `app/about/page.tsx`,
`app/conditions-of-hire/page.tsx`, `app/gallery/page.tsx`, and all 9 service
page wrappers.

Current `layout.tsx` title — "Everydays Travel | Luxury Coach & Minibus Hire
Across the UK" — becomes minibus-led.

### 5.3 Long-form copy

- **`app/data/service-content.ts`** — rewrite both entries as fresh minibus
  prose. Repoint `V_CLASS_PHOTO` / `S_CLASS_PHOTO` usage; delete the orphaned
  `TURAS_35_PHOTO` and `CORPORATE_FLEET_PHOTO` coach constants.
- **`app/data/vehicle-content.ts`** — **no rewrite required.** Both V-Class
  entries already exist, are already differentiated along exactly the axis §2
  asks for, and contain zero coach references. Action is limited to *verifying*
  that: confirm neither entry references a coach, a luggage hold or an onboard
  WC, and confirm they still read as two different documents. Do not rewrite
  working copy for its own sake.
- **`app/data/fleet.ts`** — rewrite all 9 `description`, `features` and
  `idealFor` values minibus-first.
- **`app/components/ServiceList.tsx`** — the `corporate` description ("to
  full-team coaches") and the `group-travel` description and features ("Large
  luggage hold", "Onboard WC on coaches") are false on this site.

### 5.4 `app/data/faqs.ts` — factual corrections, not just tone

Seven answers are coach-specific and would be **wrong** on a 19-seat-maximum
site. These are corrections, not rewording:

- One answer promises "up to 35, 49, 53 and 55-seat coaches". Capacity claims
  must cap at 19.
- One describes luggage "on a coach with a luggage hold"; no minibus in this
  fleet has a hold.
- One offers "a WC on the larger coaches".
- One cites "the larger coaches go first" on availability.
- Plus three further mentions in the pricing, capacity and standing answers.

### 5.5 Homepage and small strings

- `app/page.tsx` — hero lines ("for coach hire in London" → minibus), and the
  three hero video sources (see §6).
- `app/components/Hero.tsx` — default `badge` ("Luxury Coach & Minibus Hire"),
  default heading lines, and the background image `alt`.
- `app/components/HomeServices.tsx` — section heading ("Coach hire for every
  kind of journey"), all six card descriptions, three repointed photos.
- `app/components/FleetCarousel.tsx` — heading ("Our luxury coach fleet") and
  `HIGHLIGHTS`.
- `app/fleet/page.tsx` — the `FLEET` array drops to two cards. This also retires
  a stale claim: it currently advertises "53 and 70 seater executive coaches",
  and no 70-seater has ever existed in `fleet.ts`.
- `app/components/Footer.tsx` — the "Coach and minibus hire across London and
  the UK" tagline.
- `app/components/ServicesGrid.tsx` — default `subtext`.
- `app/contact/page.tsx` — the "premium coaches" line in the page body.
- `app/about/page.tsx` — the `MISSION_PHOTO` alt text, "An Everydays Travel
  coach at a wedding venue".

`app/globals.css` has one "Everydays Travel" hit and it is a section comment.
No CSS change.

### 5.6 Explicitly not rewritten

**`app/data/reviews.ts` quotes stay verbatim.** Six entries are real, named
customer testimonials that say "coach", "bus" and "Everydays Luxury Coach
Travel". They are legitimately publishable — same company — but a customer's
words are not ours to edit, and editing them would be fabricating reviews.
Action is limited to **reordering** so minibus-relevant reviews lead.

**`app/components/legal/hire-terms.ts`** — `LUGGAGE_ALLOWANCE` is "one suitcase
of up to 20kg and one small item of hand luggage", commented as the allowance
for "a coach with a hold". That is unrealistic on a minibus where cases share
the passenger space. It is a **commercial term**, not copy, so it is flagged for
the owner to set rather than silently changed. `DRAFT = true` already keeps
`/conditions-of-hire` out of the sitemap and shows a "being finalised" notice,
so nothing misleading is published in the meantime. The stale "coach with a
hold" comment is corrected either way.

---

## 6. Imagery

> **Rewritten 2026-10-14 after viewing every image.** §6 was first written from
> filenames and code comments. Downloading and looking at the nine in-use photos
> overturned two of its assumptions. Both findings below change what ships.

### 6.0 What the photos actually show

| Constant | Subject | Verdict |
|---|---|---|
| `AIRPORT_TRANSFER_IMAGES[0]` (`IMG_6170`) | **A line of black Mercedes Sprinter minibuses on an airport apron, aircraft taking off** | **Keep — the strongest minibus asset on the site** |
| `AIRPORT_TRANSFER_IMAGES[1]` = `AIRPORT_FLEET_PHOTO` = about `PROMISE_PHOTO` | Branded Neoplan coach at a terminal kerb | Repoint |
| about `MISSION_PHOTO` (`IMG_6138`) | Depot line-up: Sprinters centre, coaches at right | Repoint |
| `DEFAULT_HERO_IMAGE` = about `HERO_PHOTO` (`DSC09063`) | Three full-size coaches | Repoint |
| `/fleet` hero = about `VISION_PHOTO` (`DSC09031`) | Three coaches — **`everydaystravel.co.uk` legible on the windscreen** | Repoint |
| `CORPORATE_FLEET_PHOTO` = `CORPORATE_IMAGES[1]` (`IMG_8109`) | Coach interior — old phone number and domain on the glass | Repoint |
| `CORPORATE_IMAGES[0]` (`IMG_0419`) | Two coaches at a country venue | Repoint |
| `CORPORATE_IMAGES[2]` | Mercedes S-Class | Keep |
| **`PH`** (`IMG_0938`) | **A blue full-size coach, branded, old domain and phone visible** | **See §6.2 — this is not a neutral placeholder** |

**Finding 1 — `PH` is a coach.** The spec and the decision behind it assumed
`PH` was a neutral stand-in. It is a photograph of a liveried full-size coach on
a London street at night. On the coach site that is reasonable. On a minibus
site it means the 16-seater, the 16-seater VIP and the 19-seater would each be
illustrated with the one vehicle class the site claims not to operate — and so
would the Lamborghini. That is worse than a grey box, and it is not shippable as
is.

**Finding 2 — real minibus photography exists.** `IMG_6170` is a genuine
Everydays Travel photograph of the Sprinter minibus fleet, at an airport, in
good light. It is the correct class, it is on-brand, and nothing on the current
site leads with it. It becomes this site's primary hero image.

Three images also carry the **old domain or phone number** legibly
(`DSC09031`, `IMG_8109`, `IMG_0938`). Those must not appear on a site
canonicalised to a different domain, independent of the coach question.

### 6.1 Repointed to assets that already exist

Usable real assets, in full: `IMG_6170` (Sprinter minibuses, apron),
`V_CLASS_IMAGES` ×5 (exterior + cabin), `V_CLASS_VIDEOS` ×3 (walkaround),
`S_CLASS_IMAGES` ×5. Eleven distinct frames plus three clips — enough to fill
every lead slot without a placeholder.

| Slot | From | To |
|---|---|---|
| Homepage hero video | 3 coach clips incl. `white_bus` | `V_CLASS_VIDEOS` (the 3-clip walkaround) |
| Homepage hero still (`DEFAULT_HERO_IMAGE`) | `DSC09063` (coaches) | **`IMG_6170`** (Sprinter minibuses) |
| `/fleet` hero image | `DSC09031` (coaches, old domain) | **`IMG_6170`** |
| `/fleet` category cards | `PLACEHOLDER` ×3 | V-Class exterior (minibuses), S-Class (cars) |
| `about` HERO_PHOTO | `DSC09063` (coaches) | **`IMG_6170`** |
| `about` VISION_PHOTO | `DSC09031` (coaches, old domain) | V-Class exterior |
| `about` MISSION_PHOTO | `IMG_6138` (mixed depot) | V-Class cabin |
| `about` PROMISE_PHOTO | branded coach | S-Class |
| `AIRPORT_TRANSFER_IMAGES` | apron minibuses + coach | `IMG_6170` + V-Class exterior |
| `CORPORATE_IMAGES` | 2 coaches + S-Class | S-Class ×2 frames + V-Class cabin |
| `AIRPORT_FLEET_PHOTO` | branded coach | `IMG_6170` |
| `CORPORATE_FLEET_PHOTO` | coach interior, old phone | V-Class cabin |
| `businessSchema.image` | `/images/hero.JPG` (7 MB original) | `IMG_6170` via Cloudinary |
| `HomeServices` 6 cards | 3 resolve to coaches | 6 distinct real frames, below |

`businessSchema.image` currently points at `public/images/hero.JPG` — a 7 MB,
5712×4284 iPhone original. Repointing it to a Cloudinary URL with `f_auto,q_auto`
fixes a real problem regardless of the minibus change.

`HomeServices` resolves three of its six cards through
`vehiclePhoto(category, vehicle)`, which returns only a vehicle's lead frame and
falls back to `PH`. Importing `V_CLASS_IMAGES` and `S_CLASS_IMAGES` directly
gives six *distinct* real frames for six cards and retires the helper. These are
service cards, not vehicle cards, so illustrating "School Transport" with our
own V-Class is accurate. The helper and its `PH` import become dead code and are
removed in the same edit.

### 6.2 The placeholder — changed, not retained

The approved decision was "lead with the V-Class, keep `PH` on the rest", taken
on the understanding that `PH` was neutral. It is a coach (§6.0). Carried over
unchanged it would put a full-size coach on three minibus pages.

**`PH` is repointed to `IMG_6170`**, the Sprinter minibus apron photograph. For
the three unphotographed minibuses that is the correct vehicle class, a real
company photograph, and a strict improvement.

**One problem is left unresolved, and flagged rather than hidden.** `PH` is also
the image for three chauffeur cars that have never been photographed — the
Lamborghini Huracán, the BMW X7 and the Mercedes E-Class — and the card renders
it with `alt={vehicle.name}`. After this change those pages illustrate a car
with a minibus; before it, with a coach. Both misrepresent. The honest fixes are
to supply photographs or to delist the three; both are the owner's call, so
neither is taken here. All six slots go in the §6.3 manifest, with these three
marked wrong-class and needing a decision.

### 6.2.1 `/gallery` — two corrections

An earlier draft said `/gallery` "needs no edit". Reading
`app/gallery/page.tsx` disproves both halves of that.

**It does not exclude by the `PH` constant.** `collectGallery()` drops any
source whose URL `includes('dckyndryf')` — the *Cloudinary cloud name* of the
placeholder, not its identity. Repointing `PH` to `IMG_6170` on the
`dp4cbs8c2` cloud therefore stops the exclusion firing, and the photo starts
appearing in the gallery. That outcome is fine — it is a real company
photograph and deserves a tile — but it is a consequence, not a no-op, and the
`// placeholder image` comment beside the test becomes wrong and is updated.

**It hardcodes four lead tiles, and all four are coaches.** `HERO_SHOTS` opens
the gallery with `DSC09063`, `DSC09031`, `IMG_6138` and the branded-coach
terminal shot — the gallery's first impression is four coach photographs. All
four are repointed per §6.1.

**Tile ordering matters once `PH` is a real photo.** `collectGallery()` dedupes
by filename and keeps the *first* push, and its local `categories` array lists
`CHAUFFEUR_CARS` first. Unchanged, the Sprinter photograph would enter the
gallery labelled "Lamborghini Huracán" and linked to the Lamborghini page. The
array is reordered to put `LUXURY_MINIBUSES` first, so the tile is labelled with
a minibus and links to a minibus page.

### 6.3 Deliverable: photo manifest

A markdown manifest in the new repo listing, for each of the six empty slots:
the vehicle, the file and constant to edit, the aspect ratio the component
renders it at, and how many frames the gallery expects. A future shoot should
drop in as one line per vehicle.

---

## 7. SEO, schema and sitemap

All in `app/lib/seo.ts` unless noted.

- **`siteUrl`** — a single, clearly-marked placeholder constant. Canonicals,
  `sitemapEntries`, `robots.ts`, OpenGraph and every schema `@id` already derive
  from it, so the swap is one line in one file.
- **`sitemapEntries`** — remove `/fleet/executive-coaches` and its four vehicle
  paths. Promote the minibus paths above the car paths in `priority`. All 9
  service paths, and every other page, stay.
- **`serviceNames`** — the 20-entry offer catalogue drops its coach terms
  ("Large coach hire London", "Luxury mini coach hire", "Wedding coach hire
  London", "European coach tours", "Windsor Castle coach tour") and gains
  minibus equivalents.
- **`businessSchema`** — rewrite `description`; review `alternateName`
  ("Everydays Luxury Travel" is fine and stays); regenerate `hasOfferCatalog`
  from the new `serviceNames`.
- **Unchanged on purpose:** `address`, `geo`, `serviceArea`,
  `openingHoursSpecification`, `areaServed`, `sameAs`, `telephone`, `email`,
  `logo`, `priceRange`, `@id`. Same business, same facts.
- **`app/layout.tsx` `keywords`** — minibus-led.
- **`contentUpdated`** — set to the date the new site's copy is written.

---

## 8. What "no UI changes" means, concretely

### Untouched

`components/ui/*` (all 5 primitives), `app/globals.css`, every `className` and
inline style block in the project, `Navbar`, `QuoteForm`, `BookingForm`,
`VehicleDetail`, `VehicleImageGallery`, `StatBand`, `TrustBar`, `Testimonials`,
`ReviewCard`, `FloatingContactBar`, `CookieConsent`, `DatePickerField`,
`TimePickerField`, `PlacesAutocompleteField`, `SiteLink`, `LegalPage`,
`form-fields`, all of `components/service/*`, all of `components/vehicle/*`,
`components/contact/*`, `components/about/SplitSection`, `lib/*`.

### Touched — copy strings and data picks only, no markup or styling

`Hero` (defaults), `HomeServices`, `FleetCarousel`, `ServicesGrid` (default
subtext), `Footer` (tagline), `VehicleList` (re-export list), `VehiclePicker`
(group list).

These are component *files*, but the edits are string literals and array
members. No element, attribute, class or style changes.

---

## 9. Tests

Baseline measured in the clone on 2026-10-14: **28 test files, 305 tests, all
passing.**

Nine of those 28 files assert coach copy and **will fail**. Updating them is
part of the work, not an afterthought:

| File | Coach references |
|---|---|
| `__tests__/seo.test.ts` | 10 |
| `__tests__/VehicleDetail.test.tsx` | 7 |
| `__tests__/Navbar.test.tsx` | 4 |
| `__tests__/vehicle-content.test.ts` | 2 |
| `__tests__/Hero.test.tsx` | 2 |
| `__tests__/BookingForm.test.tsx` | 2 |
| `__tests__/ServiceSections.test.tsx` | 1 |
| `__tests__/HomeServices.test.tsx` | 1 |
| `__tests__/FleetCarousel.test.tsx` | 1 |

These are content assertions, not behaviour assertions. They are **updated to
the minibus equivalents, not deleted** — a test that asserted the carousel shows
four named vehicles should still assert that, with the new four.

---

## 10. Verification

Baselines below were measured in the clone on 2026-10-14, before any content
change. Criteria are stated against those baselines, not against an idealised
clean slate.

1. **`npm test` — green across all 28 files, 305 tests.** This is the real
   gate. Baseline is green, so any failure is ours.
2. **`npm run lint` — no *new* errors against the baseline of 17 errors and 157
   warnings.** The baseline is **not** clean and cannot be made clean by this
   work: 15 of the 17 errors are `@typescript-eslint/no-explicit-any` (mostly
   Google Maps typings) and 2 are `react-hooks/set-state-in-effect`. All sit in
   code §8 lists as untouched. Fixing them is a separate job; an earlier draft
   of this spec wrongly claimed lint would be clean.
3. **`npm run build` — currently blocked, and not by this work.**
   `RESEND_API_KEY` is **empty** in `.env.local`, so `next build` fails at
   "Collecting page data" for `/api/contact` with `Missing API key`. Verified
   identical in the source repo, so the clone is faithful. A real Resend key is
   a **prerequisite** for using the build as a gate — see §11.
4. `grep -rin coach app/ __tests__/` — returns nothing but deliberate
   comparisons. This is the check that catches missed copy, and it is the reason
   §5 enumerates files rather than trusting a sweep.
5. Dev-server smoke test. Baseline: `/`, `/fleet`, `/fleet/luxury-minibuses`,
   `/fleet/chauffeur-cars`, `/fleet/executive-coaches`,
   `/services/airport-transfers`, `/gallery` and `/book` all returned 200.
   After the change, the same list must return 200 except
   `/fleet/executive-coaches`, which must redirect home via the catch-all.

A manual pass over `/`, `/fleet`, `/fleet/luxury-minibuses`,
`/fleet/luxury-minibuses/7-seater-mpv-v-class`,
`/fleet/chauffeur-cars/mercedes-v-class`, `/services/airport-transfers`,
`/services/corporate`, `/gallery` and `/book` confirms no placeholder leaked
into a lead position and the two V-Class pages read differently.

---

## 11. Open items for the owner

These do not block implementation. Each is noted where it lands.

1. **The domain.** Until supplied, `siteUrl` holds a marked placeholder.
2. **The GitHub remote.** Not created or pushed to by this work. The clone has
   **no remotes at all** — add one when the repo exists.
3. **A real `RESEND_API_KEY`.** The copied `.env.local` has an empty value, so
   `npm run build` cannot pass in either repo until a key is supplied. Nothing
   in this spec depends on it, and `npm test` plus the dev-server smoke test
   cover the work meanwhile — but the build gate is unavailable until it is set,
   and a deploy would fail for the same reason.
4. **`LUGGAGE_ALLOWANCE`** in `hire-terms.ts` — a commercial figure to set, see
   §5.6. `DRAFT = true` keeps the page out of the sitemap meanwhile.
5. **Minibus photography** for the three unphotographed minibuses, per the §6.3
   manifest.
6. **A Vercel project** for the new repo, with its own env vars.

---

## 12. Base setup — completed 2026-10-14

§3 is done. Recorded here so the implementation plan starts from a known state.

- Cloned to `/Users/karthiksmac/Documents/Everydaystravel-parent/everydays-minibus`
  with full history — **91 commits**, `main` checked out.
- **`origin` removed.** The clone has zero remotes, so no push can reach the
  coach site's repository.
- `.env.local` copied (gitignored, does not travel with a clone). Maps key
  present; Resend key empty, see §11.3.
- This spec copied in (it was untracked in the source, so it did not travel).
- `package.json` `name` → `everydays-minibus`.
- `npm install` run — npm, not bun. `node_modules/.package-lock.json` in the
  source confirms npm built that tree, despite the presence of `bun.lock` and
  the bun-specific `ignoreScripts` / `trustedDependencies` keys in
  `package.json`. Those two keys are inert under npm and are left alone.
- Baselines captured: 28 test files / 305 tests green; lint 17 errors + 157
  warnings; build red on the empty Resend key; 8 routes serving 200.
- Source repo left untouched apart from this spec file.

Uncommitted in the clone: `package.json`, `package-lock.json`, and this spec.
