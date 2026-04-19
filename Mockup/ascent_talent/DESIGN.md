```markdown
# Design System Specification: The Executive Recruiter

## 1. Overview & Creative North Star: "The Digital Concierge"
This design system moves beyond the generic "SaaS dashboard" and into the realm of high-end editorial digital experiences. Our Creative North Star is **The Digital Concierge**: an aesthetic that feels bespoke, calm, and authoritative. 

In recruitment, trust is the primary currency. To convey this, we break the "template" look by favoring **intentional asymmetry** and **breathable white space** over rigid, boxy grids. We replace aggressive borders with soft, tonal transitions, ensuring the interface feels like a premium workspace rather than a technical utility. By utilizing overlapping layers and a sophisticated typographic scale, we create a sense of effortless organization.

---

## 2. Colors & Surface Philosophy
The palette is rooted in a "Clean Slate" philosophy. We use a clinical white base and layer it with sophisticated cool grays and a singular, high-precision blue.

### Surface Hierarchy & Nesting
To achieve a premium feel, we follow the **No-Line Rule**: 1px solid borders are strictly prohibited for sectioning. Boundaries are created through background shifts.
- **The Base:** `surface` (#f8f9fa) is your canvas.
- **The Well:** Use `surface_container_low` (#f1f4f6) for large secondary layout areas.
- **The Focus:** Use `surface_container_lowest` (#ffffff) for primary content cards to create a "lifted" effect against the base.
- **The Inset:** Use `surface_container_high` (#e2e9ec) for utility bars or inner nested components.

### The Glass & Gradient Rule
To prevent the UI from feeling "flat," main CTAs and high-level navigation should utilize the **Signature Texture**:
- **CTAs:** Use a subtle linear gradient from `primary` (#005ac2) to `primary_dim` (#004fab) at a 135-degree angle.
- **Overlays:** Floating modals or dropdowns must use **Glassmorphism**. Apply a background of `surface` at 80% opacity with a `backdrop-filter: blur(12px)`.

---

## 3. Typography: Editorial Authority
We pair **Manrope** (Display/Headlines) with **Inter** (Body/Labels) to balance character with legibility.

- **Display (Manrope):** Used for "Hero" moments, such as candidate names or total placements. The wide apertures of Manrope feel modern and expansive.
- **Headline (Manrope):** Used for section titles. Keep letter-spacing at -0.02em to create an authoritative, "printed" look.
- **Body & Labels (Inter):** The workhorse. Inter’s tall x-height ensures readability in dense data environments like resumes or job descriptions.

**Hierarchy Note:** Always lead with a `display-sm` or `headline-lg` to anchor a page. If everything is the same size, nothing is important. Use `on_surface_variant` (#586064) for secondary body text to create a soft, natural contrast.

---

## 4. Elevation & Depth: Tonal Layering
Traditional shadows are often "dirty." In this system, we use **Ambient Shadows** and **Tonal Layering**.

- **The Layering Principle:** Place a `surface_container_lowest` card on a `surface_container` background. The subtle shift in hex code provides enough "edge" without the need for a line.
- **Ambient Shadows:** When an element must float (e.g., a candidate quick-view), use a multi-layered shadow: `box-shadow: 0 4px 20px rgba(0, 90, 194, 0.04), 0 12px 40px rgba(43, 52, 55, 0.06);`. This tints the shadow with our primary blue, making it feel integrated with the atmosphere.
- **The Ghost Border:** If a border is required for accessibility in input fields, use `outline_variant` at 20% opacity. Never use 100% black or gray borders.

---

## 5. Components

### Buttons
- **Primary:** `primary` background, `on_primary` text. Use the `lg` (1rem) corner radius. Apply a 1px inner highlight (white at 10% opacity) on the top edge for a tactile, "glass" finish.
- **Secondary:** `secondary_container` background with `on_secondary_container` text. No border.
- **Tertiary:** No background. Text-only using `primary` color. High-focus interaction.

### Cards & Lists (The "No-Divider" Rule)
Forbid the use of horizontal divider lines. 
- Separate list items using 12px of vertical white space.
- Use a `surface_container_low` hover state to define item boundaries dynamically.
- For candidate cards, use a `xl` (1.5rem) corner radius for a softer, more humanistic feel.

### Input Fields
- **States:** Default state uses `surface_container_highest`. 
- **Focus:** Transition the background to `surface_container_lowest` and add a 2px "Ghost Border" of `primary` at 40% opacity.
- **Labels:** Use `label-md` in `on_surface_variant`. Always position labels above the input, never as placeholders.

### Additional Recruitment Components
- **The Talent Score Chip:** A high-contrast pill using `tertiary_container` with `on_tertiary_container` text.
- **Status Steppers:** Use "Soft Progress" indicators—horizontal bars with `primary_fixed_dim` for incomplete and `primary` for complete steps. No circles or numbers; let the color tell the story.

---

## 6. Do’s and Don'ts

### Do
- **Do** use asymmetrical layouts (e.g., a wide left column for content and a narrow right column for metadata) to create an editorial feel.
- **Do** utilize "Negative Space" as a functional element. If a screen feels crowded, increase the padding to `xl` (1.5rem).
- **Do** use `primary_container` for subtle highlights in search results.

### Don't
- **Don't** use 1px solid #CCCCCC borders. They create "visual noise" and cheapen the aesthetic.
- **Don't** use pure black (#000000) for text. Use `on_surface` (#2b3437) for a softer, more professional read.
- **Don't** use sharp 90-degree corners. Everything must feel approachable; stick to the `8-12px` (DEFAULT/md) scale for most components.
- **Don't** use "Alert Red" for everything. Use `error` (#9f403d) sparingly and pair it with `error_container` backgrounds to soften the impact.

---
*Director's Final Word: This system is about the "breath" between elements. In recruitment, clarity is kindness. If the UI feels busy, subtract a line and add a margin.*```