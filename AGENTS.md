# ClassCommand Project Rules

## Build approach
- Prefer editing the underlying source directly.
- Avoid stacking unnecessary patch-style UI layers that can introduce bugs, duplicate handlers, layout conflicts, or slower rendering.
- Keep changes consolidated and fix root causes where possible.

## Storage architecture
- This app uses both localDB-style settings storage and IndexedDB.
- Any class-owned feature must store records with `classId` and must read/write against the selected or active class.
- Use global storage only for truly cross-class features.
- All settings inside the Settings modal/tab, both existing and future, must be treated as global app-wide settings unless explicitly specified otherwise.
- Settings-tab options should apply across the whole app and all classes, not per class, unless a future requirement clearly overrides this rule.
- New features and tabs must work correctly for multiple grade levels and multiple added classes.

## Images and attachments
- Store attached images as `Blob`s in IndexedDB whenever possible.
- Avoid base64 or oversized string storage unless there is a strong reason.
- Revoke object URLs when no longer needed to avoid memory leaks.
- Whenever a feature needs users to upload or select a picture, provide the built-in cropping/resizing modal by default, matching the image workflow used for the class adviser picture and school logo in the Set-Up tab.
- New image-upload features should not bypass cropping when consistent framing, resizing, or optimization is needed.
- For photo/logo uploads that may rely on transparent backgrounds, preserve transparency on export by using PNG output instead of JPEG.
- Use a light/checkerboard cropper preview background for uploads where transparency visibility matters, and prefer this same cropper treatment for future photo-upload features unless a specific design requires otherwise.

## UI consistency
- Match the app's established UI language, especially spacing, sizing, buttons, fonts, content margins, section gaps, and card spacing.
- Keep button heights, padding, icon sizing, and visual weight uniform across tabs unless a different treatment is intentionally part of the design system.
- Keep spacing between controls, headers, tables, cards, and sidebars consistent across screens; avoid one-off gap values unless they become a shared pattern.
- Textboxes, textareas, and select/dropdown fields should use the app's shared themed form styling by default so they stay visually consistent in both light and dark mode without changing functionality.
- When creating future inputs, prefer shared form classes/tokens over ad hoc control styling, and fix shared field styles at the source instead of styling one screen at a time.
- Use the Calendar tab as the main visual reference for consistency unless a newer shared pattern replaces it.
- Prefer clean, maintainable implementations over visual workarounds.
- Treat the existing print modal/system as the global print module for the whole app. Any current or future feature that needs printing should reuse the same modal flow, preview behavior, paper settings, letterhead logic, disclaimer pattern, and signatory system unless a deliberate shared refactor replaces it.
- For new print-enabled features, plug them into the shared global print module first instead of creating feature-specific print dialogs or duplicate print settings UIs, unless a shared architecture change is intentionally being made.

## Default learner ordering
- For learner lists in tabs and class-based features, default ordering should place male learners first, followed by female learners.
- Within each gender group, sort alphabetically by surname first, then given name, unless a screen has an intentional user-selected override.
- If a tab offers sorting controls, its default state should follow this same ordering rule unless the feature requirements explicitly differ.

## Theming
- New tabs, screens, and features must support both light and dark mode from the start.
- Use shared theme tokens and semantic tone variables instead of hardcoded light-only colors.
- Do not introduce pastel/light-only surfaces without a dark-mode equivalent.
- Reuse the shared semantic tone approach for cards, badges, icons, borders, and interactive states.

## Performance and reliability
- Avoid unnecessary DOM layering, duplicate event wiring, and conflicting styles.
- Favor simple, stable render logic over patching behavior on top of existing behavior.
