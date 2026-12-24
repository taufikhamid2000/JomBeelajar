# JomBeelajar: Design Brief (DBD)

## Product feel
Playful but focused on study: XP, levels, streaks and leaderboards for teenagers, in short and plain words.

## Platforms
Responsive web. Phones first, then laptops. The Android app is a separate repo.

## Navigation
- **From 1024px:** the shared Jom sidebar. Logo, "Random quiz" as the main button, main pages, "More" ending with Jom ID, then name and Sign out, or Sign in for guests. Demo users sign out from Settings.
- **Below that:** bottom tabs for Learn, Ranks, Explore, Profile and More.
- Admin only shows for staff. The research PDF opens in a new tab.

## Visual system
- The shared Jom design from JomDuit: same components, spacing, type and motion. Tokens are in `src/theme/tokens.ts`.
- Brand: yellow `#eab308`, always with black on it. Text and icons on light backgrounds use dark amber `#854d0e`, because yellow text is unreadable there.
- Waiting is blue, danger is red, success is green, so none of them reads as the brand.
- Headings in Plus Jakarta Sans, Ionicons, skeletons while loading.
- Light and dark follow the device until the person picks one (kept as `jb-theme`).
- Logo: a black "B" on a yellow disc with a teal dot (`src/components/LogoMark.tsx`).

## Content and language
- English and Bahasa Melayu (`src/lib/i18n`). The staff area, legal pages, and career and pathway content are English only.
- Subjects and forms follow SPM.

## Accessibility
- Built in: labels and roles on controls, visible focus, keyboard play (number keys and Enter), announced feedback, reduced motion, 48px targets.
- Not audited. Suggested target: WCAG AA.

## Principles
1. Never show an answer before it is time.
2. Show progress right after a quiz.
3. Let guests try before signing in.
4. Say plainly when something isn't open yet; never show made-up numbers.
