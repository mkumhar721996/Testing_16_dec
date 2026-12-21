# UI guidelines

The product is a work-management web app: people scan lists of records, open one, edit it and move on. These rules follow from that.

## Navigation and information architecture
- **Header on top, sidebar on the left, no bottom bar.** The sidebar holds the stable destinations; the header holds identity and account, so the two never compete.
- **Sidebar sections, in this order:** Dashboard (`dashboard`), Projects (`projects`), Reports (`reports`), Settings (`settings`). Ordered by how often people use them, with configuration last.
- **Account lives in the header** (`account`), top right, because it is personal rather than part of the workspace.
- **Below 768px the sidebar collapses behind a menu button in the header**, so content gets the full phone width.
- **Detail screens are reached from a list, never from the sidebar**, and keep their parent section as the current item so people never lose their place.

## Layout and density
- **Compact, data-first density:** `font-size-sm` for table cells and metadata, `space-3` between blocks. People scan many rows, and dense layouts show more of them.
- **Page = title (`h1`) + one `.cluster` of page actions + content in `.stack`.** A predictable top edge makes every screen feel familiar.
- **One primary action per screen region.** Everything else is `.btn-secondary` or `.btn-ghost`, so the main action is obvious.
- **Content never exceeds `size-content-max`**, because very long lines of tables and text are hard to follow.
- **Design phone-first, then widen at 768px**; multi-column `.grid` content stacks to one column on a phone.

## Component usage
- **Table (`.table` in `.table-wrap`) for records compared across several fields**; it scans faster than cards. On a phone `.table-wrap` scrolls sideways instead of breaking the page.
- **Card (`.card`) for a summary of one thing or a dashboard metric**, laid out in a `.grid`. Don't nest cards, since nesting adds borders without meaning.
- **List (`.menu` items or `.stack` rows) for short, single-field collections** such as recent activity.
- **Filters are `.chip`s and `.select`s above the table;** they act on the data in place, without a page change.
- **Create and edit in a `.drawer`;** it keeps the list visible behind it. Use `.modal` only for confirming a destructive action, because modals block everything.
- **Destructive actions use `.btn-danger` and always ask for confirmation,** so one click can't remove data.
- **Status is a `.badge` (neutral, success, warning, danger);** colour is paired with a text label.
- **Feedback:** `.toast` for the result of a completed action, `.alert` for a state that persists on the page, `.empty-state` with one next action for empty lists, `.skeleton` while a list loads and `.spinner` only inside a button or small area.
- **Forms:** one column, each control in a `.field` with a label above, hint below, and the error replacing the hint with `.is-invalid`. Single-column forms are quicker to fill and read well on a phone.
- **Standard controls are `.btn` (with a variant class), `.input`, `.select` and `.textarea`, always inside a `.field` for form controls.** Every button and text control looks and behaves the same everywhere, and a token change reaches all of them at once. Application code that styles its own buttons or fields is drift to be reviewed and migrated screen by screen, not copied into new designs.
- **Spacing comes from `.stack`, `.cluster` and `.grid`,** never ad-hoc margins, so rhythm stays consistent.

## Theme
- **Light only.** Work happens in office hours on documents and tables, and one theme halves the design and testing surface. Dark mode would be added by redefining the colour tokens, not by editing components.

## Voice and tone
- **Plain, direct and calm:** "Project saved", not "Success! Your project has been saved!!". People are busy and exclamation marks add noise.
- **Buttons are verb + noun:** "Create project", "Delete report". The label tells people what will happen.
- **Errors say what happened and how to fix it:** "Name is required" rather than "Invalid input". It saves a support request.
- **Sentence case everywhere,** and "you/your" for the user. It reads as a colleague rather than a system.
- **Empty states explain the value and offer the next step:** "No reports yet. Create your first report."
