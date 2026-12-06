# Philippine Powerlifting Records Page Plan

## Goal

Add a dedicated **Records** destination to the Coach and Athlete workspace sidebar. Follow the supplied ArenaPowerlifting screenshot for its hierarchy and card layout, but render the federation sheet contents as native app tables instead of embedding Google Sheets.

The page is limited to Philippine powerlifting records published by the Philippine federation. It includes the individual records in the Classic/Raw and Equipped workbook division sheets, not Asian or World records.

## Existing app context

- Coach and Athlete destinations are returned by `src/lib/workspaceNavigation.ts` and rendered by the shared sidebar in `src/App.tsx`.
- Workspace routes are role-guarded and nested under `/coach` and `/athlete` in `src/App.tsx`.
- The two Philippine workbooks contain division and gender sheets; each has a formatted record table with lift, weight class, holder, team, weight, date, and venue. Public CSV exports can be read cross-origin for native rendering.
- Record panel styling already exists in `src/styles.css` under `.rulebook-records` and related selectors. Reuse or extract these styles so the dedicated screen matches the reference without duplicating brittle CSS.
- The supplied screenshot shows an active National Classic/Raw tab, a title and update note, an “Open source” link, and an embedded federation spreadsheet.

## Proposed implementation

1. Create a dedicated records page component using live CSV exports from each Philippine federation division sheet; parse each selected sheet into native record rows.
2. Provide equipment, division, gender, lift, and search controls, a refresh action that reloads the selected public sheet, direct source links, and the publisher-reported update date.
3. Add **Records** to both role navigation lists and register `/coach/records` and `/athlete/records` under their existing role guards.
4. Give the Records sidebar destination a suitable icon and ensure its active state and compact/mobile label work with the shared navigation.
5. Remove the Philippine source duplication from the Rulebook's optional records panel or have that panel link to the dedicated page, while retaining its Asian and World record references. Preserve existing rulebook behavior.
6. Add focused navigation and page tests for role-scoped routes, Philippine-only sources, tab switching, refresh, and external source links.

## Expected files

- `src/lib/workspaceNavigation.ts`
- `src/lib/workspaceNavigation.test.ts`
- `src/App.tsx`
- `src/components/PhilippineRecordsPage.tsx` (new)
- `src/components/PhilippineRecordsPage.test.tsx` (new)
- `src/components/IPFRulebookPage.tsx`
- `src/lib/philippineRecords.ts` (new)
- `src/styles.css`

## Acceptance criteria

- Coach and Athlete users can open a dedicated Records page from their sidebar; the route stays inside the appropriate role guard.
- Page structure and styling closely follow the supplied ArenaPowerlifting screenshot.
- Every displayed source is a Philippine federation powerlifting records file; no Asian or World records appear on this page.
- The page offers source, division, gender, and lift controls, plus search and refresh.
- Individual Philippine lifter records are rendered in an accessible native table; no spreadsheet iframe is used.
- Source links and publisher-reported update dates are visible.
- Existing Rulebook navigation and content remain available, without a second copy of the Philippine records list.
- Layout remains usable on desktop and mobile and supports keyboard navigation with visible focus and pressed-tab state.

## Source verification and implementation status

The federation's [official source index](https://linktr.ee/powerlifting.ph) lists two files under National Records: Classic/Raw and Equipped. Both report an update date of 13 July 2026. The new page uses these two sources only; the separate event results database is not presented as a records file.

The user gave the go signal on 6 December 2026. Implementation is complete in the application source tree; verification notes are in the task handoff.
