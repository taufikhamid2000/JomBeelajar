# JomBeelajar — Design Brief (DBD)

> Drafted from the code. Visual intent beyond what the code shows is marked `TODO: confirm`.

## Product feel
Gamified but study-focused: XP, levels, streaks, achievements and leaderboards, aimed at teenagers. `TODO: confirm tone words`

## Platforms
Responsive web (Expo, React Native Web): bottom tabs on phones, a sidebar from 1024px. An Android app exists as a separate repo.

## Visual system
- The shared Jom design from JomDuit: same components, spacing, type and motion, with this app's own colour. Tokens are in `src/theme/tokens.ts`.
- Brand: yellow `#eab308` with black on it. Text and icons on light backgrounds use a dark amber (`#854d0e`), because yellow text is unreadable there.
- Waiting states are blue, danger is red, success is green, so none of them reads as the brand.
- Headings use Plus Jakarta Sans; icons are Ionicons; loading uses skeletons.
- Light and dark, following the device until the person picks one in Settings (stored as `jb-theme`).
- Logo: a black "B" on a yellow disc with a teal dot (`src/components/LogoMark.tsx`), in the same family as the other Jom apps.

## Key screens
Landing/sign-in, dashboard, subject/chapter/topic browser, quiz player (timer, per-question feedback, results), profile, leaderboards, rewards, career/pathway pages, admin panel.

## Content and language
- English and Bahasa Melayu (`src/lib/i18n`). The staff area, legal pages, and career and pathway content are English only.
- Subjects and Form levels follow the Malaysian SPM structure.

## Accessibility
`TODO: confirm` target (suggested WCAG AA). Not audited in the repo.

## Principles
`TODO: confirm`. Inferred:
1. Never leak the answer key to players.
2. Show progress and rewards right after a quiz.
3. Guests can try before signing in.
