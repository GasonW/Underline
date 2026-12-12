# Underline Design System

## Product Direction

Underline is a quiet reading companion. The interface should feel precise,
lightweight, and close to the selected text. It should not feel like a website,
dashboard, or marketing surface.

## Layout

- Popup size stays compact at 340 x 420 px.
- Primary popup views use 20 px page padding, 12-16 px section spacing, and dense
  controls.
- Floating lookup panels anchor to the selected text. Prefer above the selection;
  only move below when there is not enough room.
- Floating panels use a maximum width of 360 px and must fit inside the viewport.
- Floating panels grow to their natural content height by default. Internal
  scrolling appears only when content exceeds the available viewport space or
  the 560 px panel height cap.
- Do not place cards inside cards. Use cards only for repeated vocabulary/review
  items and the lookup panel.

## Color

- Canvas: `#f8f6f4`
- Raised surface: `#fdfdfd`
- Primary ink: `#181111`
- Accent: `#ea2a33`
- Success: `#10b981`
- Error: `#b91c1c`
- Borders: `rgba(24, 17, 17, 0.06-0.12)`
- Muted text: use primary ink at 30-55% opacity.

The interface should remain mostly warm neutral with small red accents. Primary
Add actions use the red accent. Green is reserved for confirmed save/success
states only.

## Typography

- Use local system UI fonts only.
- Popup title: 18 px, light weight, uppercase, loose letter spacing.
- Section labels: 9-10 px, semibold, uppercase, subtle letter spacing.
- Body text: 12-15 px, normal or medium weight.
- Avoid viewport-based font sizing.
- Long selected text must wrap and never overflow a control.

## Shape And Elevation

- Default radius: 8-12 px.
- Compact controls: 10-12 px radius.
- Avoid large rounded cards unless the existing surface is already a primary
  product panel.
- Shadows should be soft and shallow in popup; lookup panel may use a stronger
  shadow to stand above the page.

## Icons

- Use `lucide-react` icons.
- Icon-only buttons need native `title` text.
- Do not use remote icon fonts.

## Interaction States

- Save and Add actions must provide immediate success feedback.
- Test actions must validate the exact saved API combination, including model.
- Pin means the lookup panel remains open when the page is clicked.
- Selection context must remain visible while the lookup panel is open. The page
  marker and lookup panel must follow the selected text during scroll and resize.
- Loading states use a spinner and keep layout stable.
- Error states should be short and actionable; avoid dumping long provider
  payloads into the UI.

## Content Rules

- Lookup panel title shows the lemma when available, otherwise the selected text.
- Do not add a separate `Selected` card in the lookup panel. The selected text is
  already represented by the anchored page marker and compact title.
- English definition appears before Chinese explanation.
- Example sentence block is secondary and visually contained.

## Accessibility

- Controls must have visible focus styles through browser defaults or Tailwind
  focus rings.
- Text contrast should remain readable on the warm canvas.
- Interactive controls should be at least 24 px in the content overlay and at
  least 32 px in popup views where space permits.
