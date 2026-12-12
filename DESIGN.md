# Design System: QR POS Restaurant

## Brand Identity

Dark, elegant restaurant aesthetic. Gold accents for premium feel. Modern yet sophisticated typography mixing serif headlines with clean sans body text.

## Color Palette

```css
:root {
  /* Neutrals */
  --color-bg-primary: #0a0a0a;      /* Almost black background */
  --color-bg-secondary: #1a1a1a;    /* Slightly lighter for cards */
  --color-bg-tertiary: #2a2a2a;     /* For hover/active states */
  --color-text-primary: #f5f5f5;    /* Near white text */
  --color-text-secondary: #b0b0b0;  /* Muted text */
  --color-border: #333333;          /* Subtle borders */

  /* Accent */
  --color-accent: #d4af37;          /* Gold */
  --color-accent-hover: #e6c547;    /* Lighter gold */
  --color-accent-dark: #c49a2a;     /* Darker gold */

  /* Status */
  --color-success: #4ade80;         /* Green for success */
  --color-warning: #fbbf24;         /* Amber for warning */
  --color-error: #f87171;           /* Red for error */
  --color-info: #38bdf8;            /* Blue for info */

  /* Semantic */
  --color-primary: var(--color-accent);
  --color-secondary: var(--color-bg-secondary);
  --color-muted: var(--color-text-secondary);

  /* Typography */
  --font-serif: 'Georgia', 'Garamond', serif;
  --font-sans: 'Inter', '-apple-system', 'BlinkMacSystemFont', sans-serif;
  --font-mono: 'Menlo', 'Monaco', monospace;

  /* Sizes */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.7);

  /* Spacing scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
}
```

## Typography

| Use | Font | Size | Weight | Line Height |
|-----|------|------|--------|-------------|
| H1 (Hero, Page title) | Serif | 48px / 2.5rem | 700 | 1.2 |
| H2 (Section title) | Serif | 32px / 2rem | 700 | 1.3 |
| H3 (Card title) | Serif | 24px / 1.5rem | 600 | 1.4 |
| Body (Primary) | Sans | 16px / 1rem | 400 | 1.6 |
| Body (Small) | Sans | 14px / 0.875rem | 400 | 1.5 |
| Label / Badge | Sans | 12px / 0.75rem | 600 | 1.4 |
| Button | Sans | 14px / 0.875rem | 600 | 1.4 |
| Code / Monospace | Mono | 14px / 0.875rem | 400 | 1.5 |

## Component Specs

### Buttons

- **Primary (CTA):** Gold background, dark text, 44px height, full radius 8px
  - State: hover → lighter gold, shadow-md
  - State: active → darker gold
- **Secondary:** Transparent, gold border, gold text, 44px height
  - State: hover → gold bg with low opacity
- **Danger:** Red background, white text, same sizing

### Cards

- Background: `var(--color-bg-secondary)`
- Border: 1px `var(--color-border)`
- Radius: `var(--radius-lg)`
- Padding: `var(--space-6)` (24px)
- Shadow: `var(--shadow-sm)` on hover

### Inputs

- Background: `var(--color-bg-tertiary)`
- Border: 1px `var(--color-border)`
- Radius: `var(--radius-md)` (8px)
- Padding: `var(--space-3)` (12px) vertical, `var(--space-4)` (16px) horizontal
- Focus: gold border, no outline
- Font: sans, 16px (mobile-friendly)

### Navigation

- Top bar: `var(--color-bg-secondary)`, 60px height
- Logo: serif, 24px, gold color
- Links: sans, 14px, `var(--color-text-primary)`, underline on hover

### Status Indicators

- Success: green, no glow
- Warning: amber, no glow
- Error: red, no glow
- Info: blue, no glow

## Layout Rules

- **Spacing:** Use `var(--space-*)` scale consistently
- **Rhythm:** Sections alternate: text-left-image, text-right-image, full-width-centered
- **Motion:** Hover states only, no endless loops (MOTION dial = 2)
- **Glass/Glow:** No glassmorphism, no glow (dose = 0)
- **Responsive:** Mobile-first, breakpoints at 640px, 1024px

## Anti-patterns (Forbidden)

- ❌ Blue-purple gradients
- ❌ Decorative emojis
- ❌ Sparkle/lightning/AI icons
- ❌ Fake terminal windows
- ❌ Invented metrics or filler data
- ❌ Endless pulsing animations
- ❌ Uniform spacing everywhere
- ❌ Left-edge colored stripes with no meaning

## Delivery Gate

Before shipping, verify:
- [ ] Palette from this doc, no default gradients
- [ ] Accent (gold) at key moments only
- [ ] No decorative emoji
- [ ] Sections vary visually (not all cards, not all grids)
- [ ] Every button/link has real behavior
- [ ] No endless loops, only hover states
- [ ] All numbers/data are real or labeled placeholder
- [ ] Mobile responsive, keyboard accessible
