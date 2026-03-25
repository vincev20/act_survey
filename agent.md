# PRODUCT REQUIREMENTS DOCUMENT
## Forced-Rank Assessment Tool
**Version:** 1.0  
**Status:** Draft  
**Prepared for:** AI Coding Agent  
**Stack:** Vanilla HTML / CSS / JavaScript (Zero dependencies preferred; i18n via JSON)

---

## 1. PRODUCT OVERVIEW

### 1.1 Purpose
A single-page, client-side assessment instrument where users complete multiple sets of forced-rank questions. Each set contains exactly 4 items; the user must assign each rank (1, 2, 3, 4) to exactly one item per set — no repeats, no skips. All answers are tabulated per rank across all sets, and a final summary table is generated. The tool is fully multilingual via swappable JSON translation files.

### 1.2 Core Constraints
- No backend, no build tools; runs as a static HTML file (index.html + assets/)
- No third-party UI frameworks (Bootstrap, Tailwind, React, Vue, etc.)
- All layout via custom CSS Grid (12-column system) and Flexbox
- Fonts loaded via Google Fonts or self-hosted: 'General Sans' or 'Aileron'
- All user-facing strings sourced exclusively from a translations JSON file
- State managed in plain JavaScript (ES6+); no localStorage persistence required unless specified

---

## 2. FUNCTIONAL REQUIREMENTS

### 2.1 Question Engine

#### 2.1.1 Data Structure (questions.json)
```json
{
  "sets": [
    {
      "id": "set_01",
      "items": [
        { "id": "s01_a", "key": "q_s01_a" },
        { "id": "s01_b", "key": "q_s01_b" },
        { "id": "s01_c", "key": "q_s01_c" },
        { "id": "s01_d", "key": "q_s01_d" }
      ]
    }
  ]
}
Each key maps to a string in the active translations JSON

Sets can number 1–N; each set always has exactly 4 items

No partial sets allowed (validation at load time)

2.1.2 Forced-Rank Constraint Rules
Within each set, the 4 ranks (1, 2, 3, 4) must each be assigned to exactly one item

Rank values are mutually exclusive per set — assigning rank 2 to item B auto-clears rank 2 from any other item in the same set

A set is considered "complete" only when all 4 items have unique rank assignments

Navigation to the next set is blocked until the current set is complete

A visual indicator (e.g., colored counter badge) shows how many ranks remain unassigned in the current set

2.1.3 Rank Input Mechanism
Each item row in a set displays 4 rank selector buttons labeled "1", "2", "3", "4"

Selected rank button: Background #1351AA, Text #E3E2DE (Poster Button — Primary)

Unselected rank button: Background transparent, Border 1px #C7C7C7, Text #141414

Disabled (already taken by another item in the set): Background #E3E2DE, Text #C7C7C7, cursor: not-allowed

On rank selection, immediately update sibling item states (disable the chosen rank on all other items)

2.2 Navigation & Progress
2.2.1 Progress Bar
Full-width bar below sticky nav, height 4px

Fill color #1351AA; unfilled background #C7C7C7

Width calculated as: (completed sets / total sets) × 100%

Transition: width 0.3s linear

2.2.2 Set Navigation
"NEXT SET →" button: Poster Button Primary; disabled (grayed) until set is complete

"← PREV SET" button: Poster Button Secondary; always enabled after set 1

Current set indicator: Label format "SET 03 / 10" — Label/UI element style (0.75rem, bold, uppercase, tracking-0.2em, color #7A7A7A)

Back-navigation re-populates previous answers from state

2.2.3 Final Submit
On the last set, "NEXT SET →" is replaced by "VIEW RESULTS →" (Poster Button Primary)

No confirmation dialog; results render immediately below or on a results section (smooth scroll)

2.3 Tabulation Engine
2.3.1 Per-Item Rank Tracking
For every item ID across all sets, maintain a tally object:

js
// tallyMap[itemId] = { rank1: 0, rank2: 0, rank3: 0, rank4: 0 }
On each rank assignment: increment tallyMap[itemId]['rank' + value]

2.3.2 Combination Scoring
Track co-occurrence of items assigned the same rank across different sets:

js
// comboMap[rank][itemKey_A + '_' + itemKey_B] = count
This enables cross-set pattern detection (e.g., "Item A and Item C are co-ranked 1st in 4 of 6 sets").

2.3.3 Dominant Profile Calculation
For each item, calculate a weighted score:
score = (rank1 × 4) + (rank2 × 3) + (rank3 × 2) + (rank4 × 1)
Sort items by score descending. Highest score = dominant profile element.

2.4 Results & Summary Table
2.4.1 Summary Table Structure
ITEM LABEL	RANK 1	RANK 2	RANK 3	RANK 4	WEIGHTED SCORE
[item text]	count	count	count	count	score
Rows sorted by Weighted Score descending

Highest-score row: row background #1351AA, text #E3E2DE

All other rows alternate: #E3E2DE / #FFFFFF

Table borders: 1px solid #C7C7C7, no border-radius

2.4.2 Results Header Block
Large headline (Section Headline style: 5–7rem, weight 700, letter-spacing -0.03em)

Text sourced from translation key: result_headline

Below: body text paragraph sourced from result_description

2.4.3 Combination Highlights
Below the main table: a "Patterns" subsection listing the top 3 item co-occurrences at Rank 1, formatted as Typographic List Items (index + bold label).

2.4.4 Restart Button
Poster Button Secondary: "RETAKE ASSESSMENT"

Resets all state, scrolls to top, re-renders question engine at Set 1

3. MULTILINGUAL / I18N SYSTEM
3.1 Translation File Format (translations/en.json)
json
{
  "lang": "en",
  "dir": "ltr",
  "nav_title": "ASSESSMENT TOOL",
  "set_label": "SET",
  "of_label": "OF",
  "next_btn": "NEXT SET",
  "prev_btn": "PREV SET",
  "submit_btn": "VIEW RESULTS",
  "result_headline": "YOUR PROFILE",
  "result_description": "Based on your responses across all sets...",
  "col_item": "ITEM",
  "col_rank1": "RANK 1",
  "col_rank2": "RANK 2",
  "col_rank3": "RANK 3",
  "col_rank4": "RANK 4",
  "col_score": "SCORE",
  "patterns_label": "PATTERNS",
  "restart_btn": "RETAKE ASSESSMENT",
  "q_s01_a": "Statement text for set 1, item A",
  "q_s01_b": "Statement text for set 1, item B"
}
3.2 Language Switching
Language selector in sticky nav (rightmost column area): a <select> element styled as a borderless label

On change: fetch translations/{lang}.json, re-render all UI strings without page reload

RTL support: when dir === "rtl", apply document.documentElement.dir = "rtl" and mirror grid column assignments

All question/item text pulled exclusively from translation file — zero hardcoded strings in HTML/JS

3.3 Adding a New Language
Duplicate translations/en.json → translations/tl.json

Translate all string values; keep all keys identical

Add { "code": "tl", "label": "Filipino" } to languages.json

No code changes required

4. DESIGN SYSTEM IMPLEMENTATION
4.1 CSS Custom Properties (Root Variables)
css
:root {
  --bg-primary:      #E3E2DE;
  --accent:          #1351AA;
  --text-primary:    #141414;
  --text-secondary:  #444343;
  --text-muted:      #7A7A7A;
  --border:          #C7C7C7;
  --font-main:       'General Sans', 'Aileron', sans-serif;
  --transition:      0.3s linear;
  --radius:          0px;
}
4.2 Grid System
css
.grid-12 {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 0;
}
.col-sidebar { grid-column: 1 / 4; }
.col-content  { grid-column: 4 / 13; }
4.3 Component Specs
Sticky Navigation
text
height: 80px | background: rgba(227,226,222,0.95) | backdrop-filter: blur(8px)
border-bottom: 1px solid #C7C7C7 | position: sticky | top: 0 | z-index: 100
Logo: cols 1–3, uppercase, font-weight 900, letter-spacing -0.04em
Lang selector: cols 10–12, right-aligned
Question Set Card
text
border-top: 1px solid #C7C7C7
padding: 48px 0
Sidebar (cols 1–3): sticky top-32, set label + set counter
Content (cols 4–12): item rows stacked vertically
Item Row
text
display: flex | align-items: center | justify-content: space-between
padding: 20px 0 | border-bottom: 1px solid #C7C7C7
Left: item text (body text style, #444343)
Right: rank button group (4 buttons, gap 8px)
Rank Button
text
width: 44px | height: 44px | border-radius: 0px
font: 0.875rem, bold, uppercase
Default:   border 1px solid #C7C7C7, bg transparent, color #141414
Selected:  bg #1351AA, border #1351AA, color #E3E2DE
Disabled:  bg #E3E2DE, border #C7C7C7, color #C7C7C7
Transition: background-color 0.3s linear, color 0.3s linear
Results Table
text
width: 100% | border-collapse: collapse
th: 0.75rem, bold, uppercase, letter-spacing 0.2em, color #7A7A7A, border-bottom 2px solid #141414
td: 1.125rem, color #444343, border-bottom 1px solid #C7C7C7, padding 16px 12px
Top row (highest score): bg #1351AA, color #E3E2DE, font-weight 700
Progress Bar
text
width: 100% | height: 4px | bg: #C7C7C7
Inner fill div: bg #1351AA, height 100%, transition: width 0.3s linear
5. FILE STRUCTURE
text
/
├── index.html
├── assets/
│   ├── css/
│   │   ├── reset.css
│   │   ├── variables.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   └── results.css
│   └── js/
│       ├── app.js
│       ├── engine.js
│       ├── tabulate.js
│       ├── render.js
│       └── i18n.js
├── data/
│   └── questions.json
└── translations/
    ├── languages.json
    ├── en.json
    └── [lang].json
6. STATE MODEL
js
AppState = {
  currentSetIndex: 0,
  answers: {},
  tallyMap: {},
  comboMap: {},
  scores: [],
  locale: "en",
  strings: {},
  questions: []
}
7. VALIDATION & ERROR STATES
Scenario	Behavior
Set not complete	"NEXT SET" disabled; badge shows remaining unranked count
Duplicate rank in same set	Auto-clear previous holder; assign to new item
questions.json load fails	Full-width error banner, message from key err_load
Translation file missing	Fall back to en.json; log warning to console
Partial set in questions.json	Skip malformed set; log console warning with set ID
8. ACCEPTANCE CRITERIA
 Each set enforces exactly one assignment of each rank 1–4 before proceeding

 Back-navigation restores previously entered answers

 Summary table renders sorted by weighted score; highest row highlighted in #1351AA

 Language switching re-renders all strings without page reload

 RTL language flips grid sidebar to right column

 All interactive elements have visible focus states (outline: 2px solid #1351AA)

 Zero horizontal scroll on viewport widths ≥ 375px

 No inline styles in HTML

 No hardcoded user-facing strings in HTML or JS files

9. OUT OF SCOPE (v1.0)
User authentication or session persistence

Server-side submission or scoring

PDF export of results

Animated transitions between sets

Mobile-specific bottom-sheet rank picker
