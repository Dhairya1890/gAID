---
name: Institutional Intelligence
colors:
  surface: '#fbf9f8'
  surface-dim: '#dbd9d9'
  surface-bright: '#fbf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f3'
  surface-container: '#efeded'
  surface-container-high: '#eae8e7'
  surface-container-highest: '#e4e2e2'
  on-surface: '#1b1c1c'
  on-surface-variant: '#454652'
  inverse-surface: '#303030'
  inverse-on-surface: '#f2f0f0'
  outline: '#757684'
  outline-variant: '#c5c5d4'
  surface-tint: '#4355b9'
  primary: '#24389c'
  on-primary: '#ffffff'
  primary-container: '#3f51b5'
  on-primary-container: '#cacfff'
  inverse-primary: '#bac3ff'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#414345'
  on-tertiary: '#ffffff'
  tertiary-container: '#585b5c'
  on-tertiary-container: '#d1d3d4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dee0ff'
  primary-fixed-dim: '#bac3ff'
  on-primary-fixed: '#00105c'
  on-primary-fixed-variant: '#293ca0'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#e1e3e4'
  tertiary-fixed-dim: '#c5c7c8'
  on-tertiary-fixed: '#191c1d'
  on-tertiary-fixed-variant: '#454748'
  background: '#fbf9f8'
  on-background: '#1b1c1c'
  surface-variant: '#e4e2e2'
typography:
  display-lg:
    fontFamily: Hanken Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Public Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Public Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Public Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
---

## Brand & Style

The design system is engineered for high-stakes government administration, prioritizing stability and precision over decorative trends. The aesthetic is **Minimalist and Institutional**, drawing inspiration from architectural blueprints and high-end technical documentation. 

The emotional response should be one of "command and control"—a sense that the AI is a reliable, invisible infrastructure rather than a novel assistant. This is achieved through wide margins, sharp edges, and a monochromatic foundation that allows data and indigo action points to emerge with clarity. 

Avoid all "playful" elements: no vibrant gradients, no soft shadows, and no personified AI iconography. The interface functions as a professional instrument for civil servants.

## Colors

The palette is anchored by an **off-white background (#F8F9FA)** and **charcoal primary text (#1A1A1A)** to ensure maximum readability and reduced eye strain during long-form analysis. 

- **Primary Indigo (#3F51B5):** Used exclusively for high-intent actions, active states, and navigation indicators. It represents the "intelligence layer."
- **Institutional Grays:** A range of cool grays are used for borders, secondary labels, and UI scaffolding to keep the focus on user content.
- **Semantic Constraints:** Success, Warning, and Destructive colors are used sparingly and are slightly desaturated to maintain the professional, "serious" tone of the interface.

## Typography

This design system utilizes a three-font strategy to balance modernity with accessibility:

1.  **Hanken Grotesk (Headlines):** A sharp, contemporary sans-serif that communicates efficiency and technical prowess. Use for page titles and section headers.
2.  **Public Sans (Body):** An institutional standard optimized for legibility and neutrality. Use for all long-form text, inputs, and descriptions.
3.  **JetBrains Mono (Labels/Metadata):** A monospaced font used for "system" information—timestamps, status codes, AI confidence scores, and IDs—reinforcing the AI orchestration theme.

Keep line lengths for body text between 60-80 characters for optimal readability in policy-heavy environments.

## Layout & Spacing

The layout uses a **12-column fixed grid** on desktop (max-width 1440px) to ensure density remains manageable. On mobile, it collapses to a 4-column fluid grid.

- **Rhythm:** An 8px linear scale (with 4px for tight UI elements) ensures a predictable, mathematical feel.
- **Information Density:** Large white spaces are used between major sections to prevent cognitive overload, while internal card padding remains tight (`sm` or `md`) to allow for data-dense tables and dashboards.
- **Sidebars:** Persistent left-hand navigation (280px width) acts as the control center, using a slightly darker background to anchor the application.

## Elevation & Depth

To maintain an institutional feel, this design system avoids shadows in favor of **Tonal Layering and Borders**.

- **Surface Tiers:** Background is `#F8F9FA`. Primary containers/cards are `#FFFFFF`.
- **Borders:** Use 1px borders in a light gray (`#E0E0E0`) to define hierarchy. Active states or focused cards use a 1.5px border in the Primary Indigo.
- **Zero-Depth Strategy:** Components should appear to be resting on the same plane, like a physical folder or a technical drawing. The only exception is a subtle, non-diffused 2px shadow on dropdown menus or modals to provide essential functional separation.

## Shapes

The shape language is **Soft (0.25rem)**. This slight rounding provides a hint of modern software ergonomics while maintaining the serious, "square" character of government infrastructure. 

- Large containers and cards: `rounded-lg` (0.5rem).
- Primary Buttons and Inputs: Default `rounded` (0.25rem).
- Strictly avoid pill-shaped or circular buttons, as they feel too "consumer-oriented" for this use case.

## Components

- **Buttons:** Primary buttons are solid Indigo with white text. Secondary buttons use a charcoal outline. Tertiary buttons are text-only with JetBrains Mono labels.
- **Inputs:** High-contrast borders (Charcoal when focused) with clear Public Sans text. Error states are indicated by a 2px left-side border in Red rather than just coloring the text.
- **Cards:** White background, 1px light gray border, no shadow. Headers within cards should use a light gray background fill (`#F1F3F4`) to separate metadata from content.
- **Status Chips:** Use a subtle background tint (10% opacity of the semantic color) with high-contrast text and the JetBrains Mono font.
- **AI Agents / Orchestration:** Represent AI processes using technical list items that include a "Pulse" indicator in Indigo and a Monospaced ID string.
- **Data Tables:** Row-based with thin dividers. Use `body-sm` for high-density information. No zebra-striping; use hover-states with a light indigo tint to highlight active rows.