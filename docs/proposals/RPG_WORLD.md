# Personal OS as a fantasy world: design proposal

Status: **direction B chosen on 2026-11-26: an indie-game painted diorama.** The proposal is awaiting the remaining decisions in section 11. No app code has changed.
Backup of the current UI: tag `ui-backup/timetable-2026-11-26` (ecec1b8).
Parked work (Command Centre, AI, Recycle Bin, backup): branch `parked/command-ai-recovery`. It folds into this plan in stage R8.

**Sketches** in `docs/proposals/sketches-rpg/` (each as HTML and PNG):

- `world-dusk` and `world-night`;
- `quest-scroll`;
- `building` (Training Grounds);
- `phone`.

The generators are `diorama.js` and `gen-diorama.js`. The earlier atlas sketches (direction A) are kept in `atlas/`.

---

## 1. The idea in one paragraph

You open the app and arrive in your own **Realm**. It's a hand-drawn atlas whose regions are your sections, and whose buildings are the parts of your life you track.

Every building already exists as a section page today; on the map it gets a place, a look and a state. Lanterns are lit where something is due today, chimney smoke means quests are in progress, and a banner flies over a deadline.

Your day is the **Quest Scroll**, one key away anywhere. The rest of the app becomes the game menus you already know: the Quest Log, the Courier (Inbox), the Satchel (Notes and lists), the Journal, the Character sheet (Analytics), and the Almanac (Calendar).

The world is a **new skin and new navigation on the same data**:

- nothing is removed;
- no data model is replaced;
- every screen stays a readable list or form inside its frame.

## 2. Audit: what the world has to carry

The current app is the source of truth. The tables below cover every screen in it.

**Fixed pages** (from `src/app/nav.ts`): Today, Home (the section map and check-in), All Tasks, Inbox, Projects, Goals, Habits, Focus, Calendar, People, Reviews, Analytics, Notes, Journal, Vault, Settings, Trash.

**Detail routes:**

- section pages `/s/:nodeId`, project, meeting, note, workout and list pages;
- Share;
- the settings sub-pages (sections, tags, parts).

**Your sections** live in the database (`nodes`), so the map is built from them and not hard-coded. These are the defaults:

| Section          | Subsections (module)                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Work             | Research (papers), Thesis, Coursework (courses and assessments), Adviser Meetings, Ideas & Projects, Updates, Work Misc |
| Self-Improvement | Gym & Fitness (routines, workouts, consistency), Health (plan, sleep, meals, routines, check-in), Learning & Skills     |
| Personal Life    | Movies & Series, Places, Trips, Dates & Occasions                                                                       |
| Miscellaneous    | Shopping, Expenses, Household, Documents                                                                                |

**Cross-cutting behaviour that must survive unchanged:**

- **Tasks:** statuses, priorities, repeats, the skip reason, Undo toasts, swipe, deferring and partly-done, `startedAt`.
- **The adaptive day:** "Your day, adjusted", Restore, Re-plan, and the `dayPlans` overlay.
- **Reminders and notifications:** in-app reminders, the push queue and its preferences.
- **Capture and navigation:** quick capture and the composer (N), the command palette (Ctrl K).
- **Sync and storage:** Supabase sync, offline Dexie, the app lock, the Vault and its encryption.
- **Theme and preferences:** light and dark theme, reduced motion.

## 3. Research: what to take and what to avoid

**Reference games** (studied for patterns; nothing is copied, and the art and names are original):

| Reference                                         | Take                                                                                                                       | Leave                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Open-world map screens (Zelda BotW/TotK, Genshin) | A map you read at a glance: regions with their own colour wash, landmark silhouettes, pins with counts, a pan and zoom map | Fog of war: hiding your own life is wrong   |
| MMO HUDs (World of Warcraft, FFXIV)               | An **objective tracker** at the edge of the map; one-letter menu keys; a hotbar of numbered shortcuts                      | Dense HUD clutter and tiny icons            |
| Skyrim / The Witcher                              | Parchment quest journal with tabs; a quiet serif voice; the map as an artefact                                             | Heavy grime and dark fantasy                |
| Solo Leveling "System" windows                    | Short, confident notices ("Quest complete") and a stat sheet built from real numbers                                       | Punishment quests and fake urgency          |
| Persona / Final Fantasy menus                     | Menus that open fast and feel crafted; clear focus states                                                                  | Flashy transitions that slow down daily use |

**Gamified productivity** (Habitica, Finch, Taskoria, Taskadia):

- Points and pet-care loops start fun, then feel like another job.
- Users drop them when the reward replaces the reason for doing the task (the overjustification problem).
- Punishments (losing HP) breed guilt.

The rule for this app follows from that: **the game only reflects real activity, never invents it, and never punishes.**

Patterns from game UI writing worth keeping:

- Quest details link to the map: "Show on map" jumps to the building.
- Map layers can be toggled (quests, deadlines, people).
- Every icon carries a label.
- Buttons and windows stay consistent across all menus.

## 4. Visual directions (three options; one is recommended)

### A. The Cartographer's Atlas (recommended)

- **The world:** a top-down, hand-inked map on warm parchment. Each region has its own watercolour wash. Buildings are fine sepia ink drawings with a single tint, connected by dotted roads, and a compass rose sits in the corner.
- **Menus:** parchment panes framed in thin gold leaf, with ink type.
- **Why recommended:**
  - It looks premium and grown-up, like a map in a fantasy novel.
  - It can be drawn entirely in SVG, so it stays fast, crisp on every screen and easy to change.
  - It works on a phone.
- **Night:** the parchment darkens to moonlit indigo and the lanterns glow.

### B. The Living Diorama

- **The world:** a painted isometric island with lit windows, moving water, and day and night lighting, close to what Genshin does.
- **Strength:** the most immersive option.
- **Costs:**
  - It needs painted art for every building type, from an illustrator or an image-generation pipeline. Code alone can't produce it.
  - It is heavier on the phone.
- **Path:** a possible upgrade later, on the same layout and the same data.

### C. Arcane System

- **The look:** dark slate panes with thin rune-gold lines and soft glow, with "System" notices for quest completion and level changes. It takes the Solo Leveling energy without the sci-fi blue.
- **Recommended use:** as the voice of notifications and the Character sheet inside A, not as a whole world.

**You chose B, in an indie-game style.** The sections below were written for A; where B differs, section 4a below takes precedence.

### 4a. Direction B as it will be built: the floating island

**The world** is a floating isometric island at dusk:

- warm sky and cloud sea;
- grass, stone, sand and earth cliffs;
- a river that ends in a waterfall off the edge;
- flat painted faces lit from the top left, with soft shadows and glowing windows.

The look is in the family of Townscaper, Dorfromantik and Islanders: calm and crafted, not cartoonish. Nothing from those games is copied.

**The island is drawn by code from your data, so no art pipeline is needed.** A small isometric renderer (`diorama.js` in the sketches, about 300 lines):

- lays out regions from your main sections;
- places a building for each subsection by its module;
- adds trees, rocks and paths procedurally.

When you add a section, a new building appears on a free plot. Painted textures could be layered on later if you want them, without changing the layout.

**Regions and buildings:** as in section 7, with one change: Trips is an **Airship Dock** on the cliff edge, which suits a floating island better than a harbour.

**Labels:**

- Each building has a small cream name tag with its plain name underneath, for example "Scriptorium · Thesis".
- A gold rim and lantern dot mean something is due today.
- A red count means overdue.
- A red date chip ("Fri") means a deadline is near.
- The tags move automatically so they never overlap.
- A setting can show tags always, only on hover, or only when something is due.

**Day and night** follow your wake and bed times:

- dusk light in the evening;
- after dark the island goes blue, windows and lanterns glow, and stars come out;
- the tracker offers to move the remaining quests to tomorrow near bedtime.

**Entering a building:** the camera zooms into it. The building fills the top of the screen, and its panels (today's training, the week's routine, records, quests here) rise over it. Esc zooms back out to the map.

**The interface:** clean cream panels with rounded corners and soft shadows, dark ink text, Alegreya for headings and Alegreya Sans for text. The Quest Scroll keeps its wooden rollers. The fantasy lives in the world, while the panels stay calm and readable.

**Performance plan:**

- The island has about 800 shapes. It is drawn once into an image layer and cached, and redrawn only when sections change.
- Labels, states and click targets are a light layer of real buttons above it.
- Smoke, the waterfall and the airship are tiny animated layers. They stop when the tab is hidden and under reduced motion.
- On a phone the island pans and pinch-zooms, and opens zoomed into your most active region.

## 5. Design system (Atlas)

**Colour**

| Token             | Light (day)                                                                         | Dark (night)             | Use                                    |
| ----------------- | ----------------------------------------------------------------------------------- | ------------------------ | -------------------------------------- |
| parchment         | `#EFE3C8`                                                                           | `#1B2230`                | page and map ground                    |
| vellum            | `#F7F0DE`                                                                           | `#232B3A`                | panes, the scroll                      |
| ink               | `#2A2016`                                                                           | `#EDE3CC`                | text and line art                      |
| sepia             | `#6E5236`                                                                           | `#B9A483`                | secondary text, roads                  |
| gold leaf         | `#B07F22`                                                                           | `#E2B25A`                | frames, focus ring, active state       |
| seal red          | `#9E3B2E`                                                                           | `#E07A62`                | overdue, deadlines                     |
| **Region washes** | Academy `#5E70A3`, Highlands `#6F8C58`, Hearthvale `#B5736A`, Market Town `#C39643` | the same washes, lighter | region fills, a building's single tint |

The region colours follow your existing section colours, so Work stays blue-ish, and so on.

**Type**

- Display: **Alegreya SC / Alegreya** for place names, headings and the scroll title. It is literary without looking like a costume.
- Text: **Alegreya Sans** for every task, field and button, with tabular numbers.
- Body text stays 15 to 16 px. Fantasy lettering never sets body text.

**Materials:**

- parchment grain as a tiny SVG noise texture, about 2% opacity;
- a gold-leaf hairline frame;
- wax-seal badges for counts;
- ink line icons, in a custom set of about 24 drawn to match lucide stroke widths.

**Motion:**

- The scroll unrolls (180 ms) and menus fade and rise (150 ms).
- A completed quest gets an ink stamp ("Done", 220 ms) and a small notice at the edge.
- Smoke, lanterns and water move slowly and are pure CSS. They pause when the tab is hidden and under reduced motion.
- No confetti, and nothing longer than 300 ms on a path you use daily.

**Accessibility:**

- The map is real buttons with labels, and Tab moves between buildings.
- Every menu opens as a dialog with a focus trap and closes with Esc.
- Contrast is at least 4.5:1 on parchment.
- A **"Plain view"** toggle in Settings drops the textures and illustrations, keeps the layout, and gives the fastest rendering.

## 6. Navigation model

**Three layers:**

1. **The world:** the map (Home). You pan and zoom, click a building to enter, and hover or focus one for a preview card.
2. **Locations:** a building interior is the existing section page in a location frame: a banner header, its noticeboard, and its quests. Back or Esc returns to the map, which zooms out from that building.
3. **Menus:** the Scroll, Log, Courier, Satchel, Journal, Character and Almanac. They open **over** whatever you're doing, from anywhere, and every one still has its own URL so links and the back button work.

**The HUD on the map and in locations:**

- **Top left:** your crest, name, realm level and today's progress.
- **Top right:** time of day, sync status, the Courier with an unread seal, and Settings.
- **Right edge:** the **quest tracker**, with the next three quests, the next fixed time, and a tick box on each.
- **Bottom:** the **action bar**, with each menu and its key, plus a numbered hotbar (1 to 9) for your pinned buildings.

**Keys** (single letters only work outside text fields; all can be remapped in Settings):

| Key    | Opens                                                                                          | Replaces                   |
| ------ | ---------------------------------------------------------------------------------------------- | -------------------------- |
| Q      | Quest Scroll (today)                                                                           | Today                      |
| L      | Quest Log (all quests, by tab)                                                                 | All Tasks                  |
| M      | World map                                                                                      | Home                       |
| I      | Courier (Inbox)                                                                                | Inbox                      |
| B      | Satchel (Notes, lists, files)                                                                  | Notes and lists            |
| J      | Journal                                                                                        | Journal                    |
| C      | Character sheet                                                                                | Analytics, and progression |
| A      | Almanac                                                                                        | Calendar                   |
| P      | Party                                                                                          | People                     |
| F      | Focus (candle timer)                                                                           | Focus                      |
| N      | New quest (unchanged)                                                                          |                            |
| Ctrl K | Spellbook: search and commands (unchanged)                                                     | Command palette            |
| 1 to 9 | Fast travel to a pinned building                                                               |                            |
| Esc    | Close the top menu; on the map, open the game menu (Settings, Save backup, Lost & Found, Lock) |                            |

**Phone:**

- The map becomes a vertical, scrollable atlas, one region per screen height. Pinch zooms; tapping a building enters it.
- The action bar becomes a five-slot bottom bar: Map, Scroll, Courier, Satchel and Character, with the rest under "More".
- The scroll opens as a full-height sheet that unrolls from the bottom.
- The "+" quest button stays where your thumb is.
- Keys are shown only on desktop.

## 7. Feature-to-world mapping

**Fixed pages**

| Today                         | World                                             | Notes                                                                                                |
| ----------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Today (dashboard)             | **Quest Scroll** (Q)                              | Day strip, schedule, today's tasks, habits due, "Your day, adjusted" notice and Re-plan              |
| Home (section map + check-in) | **World map**                                     | Check-in becomes "Morning at the Inn" when you open the app after waking                             |
| All Tasks                     | **Quest Log** (L)                                 | Tabs: Today, Upcoming, Deadlines, Main quests (long-term), Done, plus every filter that exists today |
| Inbox                         | **Courier** (I)                                   | A satchel of letters; sorting works exactly as now                                                   |
| Projects                      | **Campaigns**, on the war table in the Guild Hall | Milestones become chapters of the campaign; progress stays honest                                    |
| Goals                         | **Main Quests**, at the Citadel                   | Linked projects and habits stay linked                                                               |
| Habits                        | **Vows**, at the Shrine; also feed the Skill tree | Streaks are gentle, with rest days as now                                                            |
| Focus                         | **The Candle** (F)                                | The timer burns a candle; sessions count toward skills                                               |
| Calendar                      | **Almanac** (A)                                   | Same calendar views, framed                                                                          |
| People                        | **Party** (P)                                     | Companions with birthdays and gift ideas                                                             |
| Reviews                       | **Chronicle**, at the Observatory                 | Daily, weekly, monthly, yearly                                                                       |
| Analytics                     | **Character sheet** (C)                           | Stats, heatmaps, planned vs actual                                                                   |
| Notes                         | **Satchel** (B)                                   | Notes and lists as items you carry                                                                   |
| Journal                       | **Journal** (J)                                   | A private, encrypted leather diary                                                                   |
| Vault                         | **Locked chest**, at the Treasury                 | Unlock flow unchanged                                                                                |
| Settings                      | **Game menu** (Esc)                               | All settings, plus Plain view, key mapping, Day/Night                                                |
| Trash                         | **Lost & Found**                                  | Becomes the Recycle Bin of the parked plan                                                           |
| Toasts with Undo              | **Notices** at the edge                           | Undo stays on every one                                                                              |
| Push and reminders            | **The Herald**: same push, ink-styled in-app card | No change to the push queue                                                                          |

**Section buildings.** A building is chosen by the section's module, and you can change it.

| Region (main section)                | Building (subsection or module)                                                                                                                                                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Academy Quarter** (Work)           | Research: Alchemist's Laboratory · Thesis: Scriptorium · Coursework: Lecture Hall (each course a classroom) · Adviser Meetings: Council Chamber · Ideas: Inventor's Workshop · Updates: Herald's Board · Projects: Guild Hall war table · Work Misc: Clerk's Office |
| **The Highlands** (Self-Improvement) | Gym & Fitness: Training Grounds · Health: Healer's Sanctuary (sleep, meals, routines) · Learning & Skills: Tower of Knowledge                                                                                                                                       |
| **Hearthvale** (Personal Life)       | Home: Your Cottage (the Journal lives here) · Movies & Series: Theatre · Places: Watchtower · Trips: Harbour · Dates & Occasions: Rose Pavilion                                                                                                                     |
| **Market Town** (Miscellaneous)      | Shopping: Market Stalls · Expenses: Counting House · Household: Workshop · Documents: Archive                                                                                                                                                                       |
| **Centre of the map**                | Citadel (Goals), Observatory (Reviews), Shrine (Habits), Treasury (Vault)                                                                                                                                                                                           |

- A section you add later gets a plot in its region and one of about 16 building types.
- A new main section becomes a new region, placed on a free edge of the map.
- Hidden sections are not drawn.

**Building states** come only from real data:

| State             | Meaning                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| Lantern lit       | Something is due today                                                       |
| Banner            | A deadline within 3 days                                                     |
| Red seal          | Overdue                                                                      |
| Chimney smoke     | A task in progress (`startedAt`)                                             |
| Scaffold          | An active project                                                            |
| Quiet (no lights) | Nothing pending. This is neutral: no decay or ruin art, nothing that shames. |

## 8. Progression, honestly

- **Experience comes only from things that really happened:**
  - completed tasks (skipped, cancelled and deferred give nothing);
  - habit days logged as done;
  - focus minutes;
  - workouts logged;
  - writing logs;
  - reviews done.
- **Levels are calculated, not stored.** They come from the records on demand, so Undo and Restore remove the experience automatically and sync cannot drift. There is no shop, no currency and no loss of health.
- **Each region has a level, and so does the realm.** The Character sheet shows six attributes tied to real sources:
  - Strength: workouts;
  - Vitality: sleep and health;
  - Intellect: research, thesis, coursework;
  - Wisdom: reviews and journal;
  - Focus: focus minutes;
  - Bonds: people and occasions.
- **The Skill tree** grows from habits and Learning & Skills records. A node lights up only when its real criteria are met.
- **Achievements** are milestones you'd actually be proud of, for example:
  - first chapter drafted;
  - 4 gym weeks in a row on plan;
  - 30 days of journaling;
  - a paper read and summarised every week for a month.

  They are recomputed from data, so they can't be farmed.

- **An off switch:** Settings can turn off experience and levels and keep only the world.

## 9. Architecture changes (the minimum)

All of this is a presentation layer on the existing data.

| Change                                                                                                       | Why                                                                                                                                                                         | Cost                             |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `SectionNode.config.world = { building, x, y }`                                                              | Remembers each building's type and position on the map. It uses the existing `config` field, so there is **no schema migration** and it syncs as today.                     | Small                            |
| `src/core/domain/progress.ts` (pure, tested)                                                                 | Calculates experience, levels, attributes and achievements from existing tables                                                                                             | Medium, no new tables            |
| Key registry in `ui-store` plus remapping in profile settings                                                | One place for the Q/L/M/… keys, honouring text fields (the N and Ctrl K logic already does this)                                                                            | Small                            |
| Overlay menus                                                                                                | Today, Tasks, Inbox and the other pages render inside a menu frame when opened by a key, and as normal pages from their URL. The page components are reused, not rewritten. | Medium                           |
| `src/features/world/`                                                                                        | The SVG map renderer (no game engine: plain SVG plus CSS transforms for pan and zoom, so under 30 kB), building symbols, HUD, tracker, action bar                           | Large; this is the main new work |
| New design tokens in `index.css` and two font packages (`@fontsource/alegreya`, `@fontsource/alegreya-sans`) | The Atlas look                                                                                                                                                              | Small                            |

**Not needed:**

- Phaser, Pixi or three.js;
- new tables or a database migration;
- changes to sync, push, the adaptive engine or the Vault.

## 10. Stages (each one a PR you approve)

| Stage                                  | What ships                                                                                                                                          | What stays the same        |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| **R1. Atlas tokens and type**          | Parchment and ink theme, fonts, frames, Plain view                                                                                                  | Every screen layout        |
| **R2. Keys and menus**                 | Key registry and overlay frame; Q opens today as the Quest Scroll, L the Log, I the Courier, and so on                                              | All page content           |
| **R3. World map**                      | The map built from your sections, buildings by module, real states, tracker, action bar; Home becomes the map                                       | The section pages          |
| **R4. Locations**                      | Building interiors: banner header, noticeboard, enter and leave transitions                                                                         | Every module's features    |
| **R5. The remaining menus**            | Satchel, Journal, Almanac, Party, Chronicle, game menu (Esc), Lost & Found, all in the new frames                                                   | Behaviour                  |
| **R6. Progression**                    | `progress.ts`, Character sheet, Skill tree, achievements, completion stamp and notices                                                              | Analytics numbers          |
| **R7. Phone, night and polish**        | Phone atlas and bottom bar; day and night from your wake and bed times; ambient motion; accessibility and performance pass                          |                            |
| **R8. Parked features, in world form** | Recycle Bin (Lost & Found), backup (Save in the game menu), Command Centre (Spellbook), AI as an advisor character, the Sage, on the free providers | The decisions already made |

**Testing on every stage:**

- the full unit and end-to-end suites;
- a browser check of tasks, completion and Undo, the adjusted day, reminders, sync and offline;
- the keys, inside and outside text fields;
- phone size;
- both themes;
- reduced motion.

## 11. Decisions for you

1. **Direction:** decided: B, the indie painted diorama, drawn in code.
2. **Today:** keep Today as the first screen when you open the app, with the map one key away, or open on the map? I recommend the map with the Scroll already open in the morning.
3. **Progression:** on by default, or off until you turn it on?
4. **Names:** keep the fantasy names (Courier, Satchel, Almanac), or show the plain name under each, for example "Courier · Inbox"? I recommend both at first.
