# Oikonomia Frontend Design Guidelines

These rules govern every frontend page and component. Keep the existing information architecture, labels, and analytical content unless a separate product decision changes them.

## Design direction

- Audience: WHO regional health authorities reviewing health-system capacity, procurement, and environmental data.
- Direction: a high-contrast black-and-white analytics workspace with a black canvas and bold white panels for key decision content.
- Design system: Oikonomia's own CSS-token system with the existing React, Tailwind, and Recharts stack. Do not introduce a second component system.
- Design variance: 5/10. Use deliberate hierarchy and restrained asymmetry without obscuring dense data.
- Motion intensity: 5/10. Motion supports orientation, hierarchy, and interaction feedback; it is never decoration that competes with the data.
- Visual density: 6/10. Preserve scannability and fit related metrics together while maintaining readable spacing.

## Color and surfaces

- Keep the whole application in dark mode. Do not add light sections or a theme switch without an explicit product decision.
- Use the shared monochrome tokens in `src/index.css`: black canvas, charcoal secondary surfaces, bold white decision panels, black text on white panels, and gray borders.
- Keep all application UI, controls, icons, badges, and status labels strictly monochrome.
- Charts may use color to encode the underlying situation. Derive status colors from chart data, keep legends clear, and use red for worsening, amber for near-baseline, and green for improving.
- Pandemic phase comparisons use a consistent neutral/red/amber/green sequence for pre-pandemic baseline, acute pandemic, recovery, and post-pandemic periods.
- Decision comparisons must state their aggregation level, distinguish observed indicators from scenarios, and surface data gaps rather than implying country-level precision where only regional data exists.
- Resource, procurement, and sustainability scenarios are decision aids, not direct allocation rules. Show their assumptions and require validation against local operational data.
- Use dark-compatible chart axes, grids, and tooltips. Never leave white chart tooltips or pale backgrounds.
- Use white panels for the regional briefing and its headline findings; keep supporting analytics in dark charcoal panels for clear information hierarchy.
- Do not use neon glows or gradients as a substitute for hierarchy.

## Typography and shape

- Use locally bundled Poppins for the interface, with a sans-serif fallback. Use tabular numerals for metrics.
- Keep headings compact and clear; distinguish them from body copy through weight, size, and spacing rather than all-caps decoration.
- Use consistent 12px rounded corners for panels and 8px for controls; pills are reserved for compact status labels.
- Keep borders subtle and shadows rare. Use surface contrast and spacing to group content.

## Motion and interaction

- Use brief, transform/opacity-based entry reveals for page sections and a restrained stagger for repeated metric panels.
- Use hover/focus transitions to make navigation, controls, and interactive panels feel responsive. Do not continuously animate charts or informational content.
- Observe `prefers-reduced-motion`: reveal content immediately and remove non-essential movement when requested.
- Keep keyboard focus visible, active controls distinguishable, and transitions fast enough not to delay analysis.

## Data, accessibility, and responsive behavior

- Preserve calculations, labels, chart data, routes, and filtering behavior while restyling.
- Keep the WHO-region filter in the sticky global selector; Detailed Analysis retains only its country selector.
- Maintain readable contrast for body text and chart labels, visible focus states, and semantic control labels.
- Keep charts responsive and legible; allow dense tables to scroll horizontally on narrow screens.
- Collapse multi-column layouts to one column on mobile without hiding data or controls.
- Reuse shared tokens and components. Do not add one-off palettes or motion patterns that conflict with these guidelines.

## Decision relevance and evidence

- Every finding, forecast, and scenario must support at least one of these authority goals: safely serve more patients, keep essential supplies available, or reduce avoidable waste.
- Explain the decision each measure can inform in plain language. Remove or de-emphasize metrics with no clear connection to those goals.
- Increasing patient throughput must not be framed as a gain if it compromises patient safety, care quality, or equitable access.
- Evidence-backed assumptions are acceptable in this hackathon prototype. Label assumptions and scenarios, identify their data basis, and state what local validation is needed before operational use.
- Keep forecasts, observed results, and what-if scenarios distinct. Do not present a scenario as a promised result or an automatic allocation instruction.
- Update the Method page whenever a displayed measure, calculation, model, or assumption changes. Explain both the technical detail and its practical meaning; Method language and information flow will be simplified in a dedicated redesign pass.
