# Design System Specification: Rental Living OS

## 1. Overview & Creative North Star
**The Creative North Star: "The Financial Concierge"**

This design system rejects the cluttered, utility-first aesthetics of traditional property management. Instead, it adopts a "Financial Concierge" persona—combining the authoritative precision of high-end fintech with the editorial breathing room of a premium lifestyle magazine. 

To break the "template" look, we utilize **Intentional Asymmetry** and **Tonal Depth**. Instead of rigid grids, we use generous white space and overlapping elements to guide the eye. Information density is managed through a hierarchy of "elevated surfaces" rather than lines, ensuring the Indian rental market—often chaotic and informal—feels structured, safe, and premium.

---

## 2. Color & Surface Architecture
We move away from flat hex codes toward a functional, layered palette. The goal is to create a UI that feels like it has physical volume.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders for sectioning. Boundaries must be defined solely through background color shifts or subtle tonal transitions. 
*   *Example:* A `surface-container-low` section sitting on a `surface` background provides all the separation the eye needs.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked sheets of fine paper.
*   **Base:** `surface` (#f9f9ff)
*   **Structural Sections:** `surface-container-low` (#f1f3ff)
*   **Primary Cards:** `surface-container-lowest` (#ffffff)
*   **Interaction Layers:** `surface-container-high` (#e1e8fd)

### Signature Textures: The Glass & Gradient Rule
To provide "soul" to the fintech experience:
*   **Main CTAs:** Use a subtle linear gradient from `primary` (#3525cd) to `primary-container` (#4f46e5).
*   **Floating Navigation:** Use **Glassmorphism**. Apply `surface-container-lowest` at 80% opacity with a `24px` backdrop blur. This allows the vibrant brand indigo to bleed through, softening the interface.

---

## 3. Typography: Editorial Authority
We pair **Manrope** (Display/Headlines) with **Inter** (Body/UI) to balance character with legibility.

| Level | Token | Font | Size | Weight | Intent |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `display-md` | Manrope | 2.75rem | 700 | Large currency balances |
| **Headline** | `headline-sm` | Manrope | 1.5rem | 600 | Page titles & Section headers |
| **Title** | `title-md` | Inter | 1.125rem | 600 | Card titles, "Owe/Owed" labels |
| **Body** | `body-md` | Inter | 0.875rem | 400 | Descriptions, metadata |
| **Label** | `label-md` | Inter | 0.75rem | 500 | Button text, micro-copy |

**The Currency Rule:** All currency symbols (₹) and amounts must use `Bold` weights. In a fintech context, the money is the hero; never let it be thin.

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering** rather than traditional drop shadows.

*   **The Layering Principle:** Place a `surface-container-lowest` card on a `surface-container-low` background. This creates a soft, natural "lift" without visual noise.
*   **Ambient Shadows:** For "floating" elements like FABs or Bottom Sheets, use:
    *   *Blur:* 32px
    *   *Opacity:* 6% 
    *   *Color:* `on-surface` (#141b2b) tinted with `primary`.
*   **The Ghost Border Fallback:** If a border is required for accessibility, use `outline-variant` (#c7c4d8) at **15% opacity**. Never use 100% opaque borders.

---

## 5. Components & Interaction Patterns

### Cards & Financial Lists
*   **Constraint:** No divider lines. 
*   **Execution:** Separate list items using `spacing-4` (1rem) of vertical white space or by alternating background tints.
*   **The "Status Pillar":** Use a 4px wide vertical pill of `secondary` (Success) or `tertiary` (Danger) on the far left of a card to indicate payment status.

### Buttons (Action-Oriented)
*   **Primary:** Indigo gradient, `rounded-lg` (1rem). High-contrast white text.
*   **Secondary:** `surface-container-high` background with `on-primary-fixed-variant` text. No border.
*   **Tertiary:** Ghost style. Text-only with an icon, using `spacing-2` for padding.

### Specialized Fintech Components
*   **The Debt-Toggle:** A high-end segmented control using `surface-container-low`. The active state should "pop" using `surface-container-lowest` and an ambient shadow.
*   **Progressive Input Fields:** Labels should be `label-md` and permanently visible. Inputs use `surface-container-low` with a `2px` focus ring of `primary`.

---

## 6. Do’s and Don'ts

### Do
*   **Do** use `rounded-xl` (1.5rem) for main dashboard containers to feel approachable.
*   **Do** use `secondary` (#006e2f) for "You are owed" and `tertiary` (#960014) for "You owe"—these are the emotional triggers of the app.
*   **Do** leverage `display-lg` for the "Total Monthly Rent" to create an editorial focal point.

### Don't
*   **Don't** use pure black (#000000). Use `on-surface` (#141b2b) for all text to maintain a premium, midnight-ink feel.
*   **Don't** use standard Material shadows. They are too "heavy" for a modern Indian fintech app. Stick to tonal shifts.
*   **Don't** cram icons. Let the typography do the heavy lifting. Icons should be used sparingly as "anchors."

---

## 7. Spacing Scale
Stick strictly to the 4px/8px rhythm to ensure the mobile-first layout feels balanced.
*   **Outer Page Margin:** `6` (1.5rem)
*   **Inter-Card Spacing:** `4` (1rem)
*   **Internal Card Padding:** `5` (1.25rem)
*   **Micro-spacing (Label to Input):** `1.5` (0.375rem)