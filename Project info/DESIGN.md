---
name: Lumina Dual Note
colors:
  surface: '#faf8ff'
  surface-dim: '#d0d9ff'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3ff'
  surface-container: '#ebedff'
  surface-container-high: '#e3e7ff'
  surface-container-highest: '#dbe1ff'
  on-surface: '#061846'
  on-surface-variant: '#42474e'
  inverse-surface: '#1e2e5c'
  inverse-on-surface: '#eff0ff'
  outline: '#73777f'
  outline-variant: '#c3c7cf'
  surface-tint: '#F8FAFD'
  primary: '#3e6185'
  on-primary: '#ffffff'
  primary-container: '#83a6ce'
  on-primary-container: '#133b5e'
  inverse-primary: '#a6caf3'
  secondary: '#7f4e72'
  on-secondary: '#ffffff'
  secondary-container: '#ffc2eb'
  on-secondary-container: '#7c4c6f'
  tertiary: '#6e5864'
  on-tertiary: '#ffffff'
  tertiary-container: '#b69ca9'
  on-tertiary-container: '#47343f'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d0e4ff'
  primary-fixed-dim: '#a6caf3'
  on-primary-fixed: '#001d35'
  on-primary-fixed-variant: '#24496c'
  secondary-fixed: '#ffd7f0'
  secondary-fixed-dim: '#f1b4dd'
  on-secondary-fixed: '#330b2c'
  on-secondary-fixed-variant: '#653759'
  tertiary-fixed: '#f8dbe9'
  tertiary-fixed-dim: '#dbbfcd'
  on-tertiary-fixed: '#271720'
  on-tertiary-fixed-variant: '#55414c'
  background: '#faf8ff'
  on-background: '#061846'
  surface-variant: '#dbe1ff'
  navy-dark: '#0B1B32'
  navy-slate: '#26415E'
  surface-card: '#FFFFFF'
  surface-glass: rgba(255, 255, 255, 0.82)
  speaker-you: '#83A6CE'
  speaker-them: '#C48CB3'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 56px
    fontWeight: '800'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system is engineered for a sophisticated, human-centered AI meeting assistant. It replaces sterile, intimidating enterprise tools with a reassuring, calm, and trustworthy environment. The design moves away from cold corporate grays into deep nautical midnight tones softened by dusty rose, blush hues, and airy azure highlights.

### Visual Personality & Design Movement
- **Atmospheric Minimalist SaaS:** Clean structural layouts grounded by generous white space, subtle ambient gradients, and glowing backdrops that evoke focus and cognitive ease.
- **Warm Tactile Modernism:** Pill geometry, rounded container structures, soft tinted drop shadows, and subtle glassmorphic sheen layers that make data dense views (such as split transcripts and calendar flows) feel tangible yet weightless.
- **Target Audience:** Modern knowledge workers, founders, product teams, and executive operators who prioritize discretion (botless privacy) and effortless workflow orchestration.

## Colors

The palette establishes an emotional balance between dependable executive authority (deep navy and slate) and warm, intuitive productivity (dusty blue, blush pink, and muted mauve).

### Palette Strategy
- **Primary (`#83A6CE` - Dusty Blue):** Drives primary actions, active navigation states, call-to-action buttons, and denotes "You" (first-person) dual-transcript speaker markers.
- **Secondary (`#C48CB3` - Dusty Mauve):** Accents AI-generated badges, action tags, critical notification highlights, and denotes "Them" (counterparty) speaker tags.
- **Tertiary (`#E5C9D7` - Blush Pink):** Utilized for soft icon badges, active card background washes, subtle gradient glow blooms, and contextual recording indicators.
- **Neutral & Structural (`#0D1E4C`, `#0B1B32`, `#26415E`):** Deep Navy anchors persistent sidebars, dark-mode transcript frames, high-contrast typography, and footer surfaces, guaranteeing crisp WCAG AAA legibility.
- **Surface Canvas (`#F8FAFD`):** An ultra-soft cool-white canvas providing breathable separation between floating cards and dashboard widgets.

## Typography

The typographic system utilizes **Plus Jakarta Sans** uniformly across display, body, and label roles. Its geometric humanist structure balances sharp modern readability with rounded terminals that harmoniously fit the pill geometry.

### Editorial Hierarchy
- **Display & Headlines:** Set tight with deliberate negative letter-spacing (`-0.03em` to `-0.01em`) and assertive weights (`700` and `800`) to create high-impact hero statements and rapid scannability in dashboards.
- **Dual-Transcript Body:** Set at `14px` (`body-md`) with generous `22px` line heights to sustain eye comfort during high-speed live reading alongside call interfaces.
- **Labels & Micro-Copy:** Pill indicators, status tags, and speaker attributes utilize uppercase or semibold weights with slight tracking adjustments to preserve visual integrity at small scales.

## Layout & Spacing

The layout is built on an adaptive 8pt rhythmic spatial grid designed to hold spacious multi-column interfaces without feeling cluttered.

### Responsive Breakpoints & Grids
- **Desktop (1200px+):** Employs a persistent 260px navigational sidebar paired with an asymmetric 12-column dynamic grid (`gutter: 1.5rem`). Live meeting views split the primary canvas into symmetrical 50/50 transcript viewports.
- **Tablet (768px - 1199px):** Sidebar collapses to an icon-rail (72px). Content panes reflow into single-column modules or toggleable split views. Gutters reduce to `1.25rem`.
- **Mobile (< 768px):** Single-column vertical stack with `margin: 1rem`. Dual-transcript view shifts from a parallel split-screen to an interleaved timeline or a segment-swapped tab layout.

## Elevation & Depth

Visual hierarchy is maintained through subtle atmospheric illumination rather than rigid border structures. 

### Elevation Tiers
- **Tier 0 (Base Canvas):** Background rendered with soft gradient washes (`#0D1E4C` smoothly transitioning into `#C48CB3` and `#E5C9D7` at 5%–12% opacity over `#F8FAFD`).
- **Tier 1 (Resting Cards):** Solid `#FFFFFF` or semi-translucent glass surfaces (`rgba(255, 255, 255, 0.85)` with `backdrop-filter: blur(16px)`), bordered by a 1px ghost hairline (`rgba(229, 201, 215, 0.45)`). Shadow: `0 8px 24px -4px rgba(13, 30, 76, 0.05)`.
- **Tier 2 (Floating Modals & Active Hover):** Elevated cards gain a soft ambient bloom: `0 16px 36px -6px rgba(13, 30, 76, 0.09), 0 0 12px 2px rgba(131, 166, 206, 0.12)`.
- **Tier 3 (Persistent Floating Toolbars):** Floating call-control bars and contextual docks leverage saturated dark glass (`rgba(11, 27, 50, 0.88)` with `backdrop-filter: blur(20px)`) and crisp interior highlights (`inset 0 1px 0 rgba(255, 255, 255, 0.15)`).

## Shapes

The design system commits strictly to **Pill-shaped (Level 3)** geometry, reinforcing an organic, non-combative, and approachable software feel.

### Geometric Rules
- **Interactive Controls:** All buttons, status chips, search bars, and speaker identity pills utilize `border-radius: 9999px` (full pill shape).
- **Cards & Data Surfaces:** Core modules and transcript containers use `rounded-xl` (24px to 32px) radii with smooth curvature to maintain unity with the fully rounded buttons.
- **Sidebar & App Shells:** High-level containers employ 24px exterior curves when docked into floating layouts.

## Components

### Buttons
- **Primary Action:** Solid dusty blue (`#83A6CE`) background with pure white text, full pill radius, `space-sm` vertical by `space-lg` horizontal padding. Subtle hover scale (`1.02`) paired with an ambient blue shadow (`rgba(131, 166, 206, 0.4)`).
- **Secondary / Ghost:** Transparent background with 1.5px border in `#26415E` or `#83A6CE`, white or navy label, with a soft hover fill of `rgba(131, 166, 206, 0.08)`.
- **Icon Buttons:** Circular 40px base with centered SVG icons, soft blush or slate backgrounds.

### Speaker Chips & Dual-Transcript Panes
- **"You" Identifier:** Pill chip with background `rgba(131, 166, 206, 0.15)`, text `#26415E`, and leading speaker icon. The associated speech bubble or timestamp block is paired with a vertical blue guide indicator.
- **"Them" Identifier:** Pill chip with background `rgba(196, 140, 179, 0.15)`, text `#C48CB3`. Speech bubbles feature a gentle mauve tint.
- **Dual Pane Layout:** A central 1px slate divider (`rgba(38, 65, 94, 0.12)`) separating parallel left ("You") and right ("Them") real-time transcript streams.

### Cards & Stat Widgets
- **Metric Cards:** Crisp white or glassmorphic foundation, containing an upper-left soft circular icon container (`#E5C9D7` with `#C48CB3` or `#83A6CE` icon), large numeric counter (`headline-lg`), and pill-shaped trend chip displaying percentage changes.
- **Action Item Cards:** List elements featuring interactive circular checkboxes, bold item description, owner avatar chip, and a contextual status pill (`Draft`, `Sent`, `Follow-up sent`).

### Input Fields & Search Bars
- **Pill Search Bar:** Embedded search input enclosed in a 9999px pill container, soft gray-blue border, magnifying glass leading icon, and keyboard shortcut badge (`⌘K`) nested inside on the trailing edge.
- **Focus Rings:** Gentle 3px focus halo using `rgba(131, 166, 206, 0.35)` without harsh browser outlines.

### Badges & Notification Elements
- **Live Status:** Blush-tinted pill badge (`#E5C9D7`) with a pulsating red recording dot (`#E5484D`) indicating active device capture.
- **Count Badges:** Mauve circular counter pinned to navigation items and notification bells.