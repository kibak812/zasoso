# Jasoso Design System

## 1. Atmosphere & Identity

Jasoso is a quiet writing desk for personal job applications. It should feel calm, precise, and trustworthy: closer to Notion and Linear than to a marketing dashboard. The signature is restrained document work: thin structure, generous reading space, subtle blue focus, and evidence always close to the writing surface.

## 2. Color

### Palette

| Role | Token | Light | Usage |
| --- | --- | --- | --- |
| Canvas | `--color-canvas` | `#f7f8fa` | App background |
| Surface primary | `--color-surface-primary` | `#ffffff` | Main work areas |
| Surface secondary | `--color-surface-secondary` | `#f3f5f8` | Sidebars and quiet bands |
| Surface elevated | `--color-surface-elevated` | `#ffffff` | Popovers, dropdowns, toasts |
| Text primary | `--color-text-primary` | `#17191d` | Main text |
| Text secondary | `--color-text-secondary` | `#5f6673` | Metadata and helper copy |
| Text tertiary | `--color-text-tertiary` | `#8b93a1` | Placeholders and disabled text |
| Border default | `--color-border-default` | `#dfe4ec` | Panels, inputs, dividers |
| Border subtle | `--color-border-subtle` | `#edf0f5` | Soft row dividers |
| Accent primary | `--color-accent-primary` | `#2563eb` | Primary actions, focus, selected rail |
| Accent soft | `--color-accent-soft` | `#eff5ff` | Selected backgrounds |
| Accent hover | `--color-accent-hover` | `#1d4ed8` | Primary hover |
| Status success | `--color-status-success` | `#168a4a` | Completed states |
| Status warning | `--color-status-warning` | `#b7791f` | Caution states |
| Status error | `--color-status-error` | `#c2413d` | Failures and destructive actions |

### Rules

- Accent blue is used for selected states, primary actions, focus rings, and progress. It is not decorative.
- Panels are separated with thin borders and tonal shifts before shadows.
- No emoji is used in UI text, icons, alt text, or empty states.
- No raw color values should appear in component CSS unless first added here.

## 3. Typography

### Font Stack

- Primary: `Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- Mono: `"SF Mono", "Roboto Mono", ui-monospace, monospace`

### Scale

| Level | Size | Weight | Line Height | Tracking | Usage |
| --- | --- | --- | --- | --- | --- |
| Page title | 24px | 650 | 1.25 | 0 | Main screen title |
| Section title | 18px | 650 | 1.35 | 0 | Panel and card titles |
| Body | 14px | 400 | 1.55 | 0 | Default UI copy |
| Body strong | 14px | 600 | 1.5 | 0 | Row titles and selected labels |
| Editor body | 16px | 400 | 1.7 | 0 | Essay editing area |
| Caption | 12px | 500 | 1.4 | 0 | Status, metadata, small labels |
| Micro | 11px | 600 | 1.35 | 0 | Compact nav and counters |

### Rules

- Do not scale font size with viewport width.
- Letter spacing is `0`, except rare mono metadata if needed later.
- Editor text is calmer and more spacious than chrome text.

## 4. Spacing & Layout

### Base Unit

All spacing uses a 4px base.

| Token | Value | Usage |
| --- | --- | --- |
| `--space-1` | 4px | Icon-to-label, tight gaps |
| `--space-2` | 8px | Compact groups |
| `--space-3` | 12px | Inputs and row padding |
| `--space-4` | 16px | Standard panel padding |
| `--space-5` | 20px | Comfortable vertical groups |
| `--space-6` | 24px | Major panel padding |
| `--space-8` | 32px | Screen section gaps |
| `--space-10` | 40px | Onboarding content gaps |
| `--space-12` | 48px | Large screen rhythm |

### Grid

- App shell: left navigation rail, main content, optional right work panel.
- Primary desktop target: 1280px and wider.
- Essay body width: 720-820px inside the center work area.
- Mobile is not a first-version priority, but layouts must not catastrophically overflow.

## 5. Components

### App Shell

- **Structure**: left navigation, main content region, optional right panel.
- **Spacing**: `--space-4` to `--space-6`.
- **States**: nav items support default, hover, selected, focus.
- **Accessibility**: left nav uses `nav`; active item uses `aria-current="page"`.

### Button

- **Variants**: primary, secondary, ghost, icon.
- **Spacing**: height 32-36px, horizontal padding from `--space-3` to `--space-4`.
- **Radius**: 6px.
- **States**: default, hover, active, focus, disabled, loading.
- **Motion**: color and transform transitions over 150ms.

### Text Field

- **Variants**: input, textarea, search.
- **Spacing**: padding `--space-3`.
- **Radius**: 6px.
- **States**: default, hover, focus, disabled, error.
- **Accessibility**: every field has a visible or programmatic label.

### Project Row

- **Structure**: company, role, status, progress rail, updated time, overflow action.
- **Spacing**: row padding `--space-3` `--space-4`.
- **States**: default, hover, focus.
- **Motion**: subtle background transition over 150ms.

### Prompt Item

- **Structure**: number, short title, status, count, thin progress bar.
- **States**: default, hover, selected, complete.
- **Selected treatment**: `--color-accent-soft` background plus 2px blue rail.

### Right Panel Section

- **Structure**: title, compact controls, optional list.
- **Sections**: 수정, 근거, 보강 질문.
- **Spacing**: `--space-4` vertical rhythm.
- **Depth**: border and background only.

### Popover

- **Structure**: anchored surface with concise title, body, and actions.
- **Radius**: 8px.
- **Depth**: subtle shadow.
- **Motion**: opacity and translateY over 150ms.

### Toast

- **Structure**: one-line message, optional action.
- **Position**: lower-right or upper-right depending on screen density.
- **Motion**: opacity and translateY over 150-200ms.

## 6. Motion & Interaction

| Type | Duration | Easing | Usage |
| --- | --- | --- | --- |
| Micro | 120-150ms | ease-out | Hover, button press, selected state |
| Standard | 180-220ms | ease-in-out | Panel open, popover, toast |
| Emphasis | 240-320ms | cubic-bezier(0.16, 1, 0.3, 1) | Onboarding step transition |

### Rules

- Animate only `transform` and `opacity` where practical.
- Respect `prefers-reduced-motion`.
- Motion must clarify state or location. Decorative motion is avoided.

## 7. Depth & Surface

### Strategy

Mixed, but quiet: borders and tonal shifts first, weak shadows for floating UI only.

| Level | Value | Usage |
| --- | --- | --- |
| Border default | `1px solid var(--color-border-default)` | Panels, inputs, lists |
| Border subtle | `1px solid var(--color-border-subtle)` | Row dividers |
| Shadow subtle | `0 8px 24px rgba(20, 28, 45, 0.08)` | Popovers, dropdowns |
| Shadow toast | `0 12px 32px rgba(20, 28, 45, 0.12)` | Toasts and confirmation panels |

### Rules

- Large cards and heavy shadows are avoided.
- No nested cards inside cards.
- Page sections are not floating decorative cards.
