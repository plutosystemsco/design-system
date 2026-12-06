## matrix

| Configuration | Passed | Failed | Flaky | Skipped | Ledgered | Test time |
|---|---|---|---|---|---|---|
| chromium-dark | 2128 | 0 | 0 | 126 | 1 | 43.1 min |
| chromium-light | 2286 | 0 | 0 | 0 | 1 | 49.7 min |
| firefox-dark | 2013 | 0 | 0 | 241 | 1 | 71.8 min |
| firefox-light | 2218 | 0 | 0 | 36 | 1 | 88.6 min |
| nvda-chromium | 88 | 1 | 0 | 0 | 0 | 38.1 min |
| nvda-firefox | 89 | 0 | 0 | 0 | 0 | 37.6 min |
| perf | 23 | 3 | 0 | 0 | 0 | 6.5 min |
| voiceover-chromium | 75 | 13 | 1 | 0 | 0 | 119.0 min |
| voiceover-webkit | 79 | 8 | 2 | 0 | 0 | 105.2 min |
| webkit-dark | 2006 | 3 | 0 | 245 | 1 | 70.8 min |
| webkit-light | 2157 | 3 | 0 | 94 | 1 | 73.8 min |

### Flaky (3)

- [voiceover-webkit] page-states.sr.ts › the loading state's status says Loading projects
- [voiceover-chromium] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken
- [voiceover-webkit] search-field.sr.ts › S3 Clear: focus returns to the input, whose name is spoken

### Ledgered (6)

- failed as its line says: [chromium-light] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000
- failed as its line says: [firefox-light] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000
- failed as its line says: [webkit-light] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000
- failed as its line says: [chromium-dark] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000
- failed as its line says: [firefox-dark] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000
- failed as its line says: [webkit-dark] code.spec.ts › the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000

### VoiceOver's capture faults (20)

A presence fault whose text a caption shows as new speech in its window (022bf decision 8), and the log lacks. The verdict stands.

- capture: [voiceover-chromium] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 1: F1 "Message", captioned at 0.27 s ("Send message, button"), frame captions/after-00267.png
- capture: [voiceover-chromium] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 2: F1 "Message", captioned at 0.40 s ("Message Enter to send. Shift Enter for a new line., text entry area"), frame captions/after-00400.png
- capture: [voiceover-chromium] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 3: F1 "Message", captioned at 0.40 s ("Message Enter to send, Shift Enter for a new line., text entry area"), frame captions/after-00400.png
- capture: [voiceover-webkit] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 1: F1 "Message", captioned at 0.33 s ("Message Enter to send. Shift Enter for a new line., text entry area"), frame captions/after-00333.png
- capture: [voiceover-webkit] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 2: F1 "Message", captioned at 0.33 s ("Send message, button"), frame captions/after-00333.png
- capture: [voiceover-webkit] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 3: F1 "Message", captioned at 0.40 s ("Message Enter to send. Shift Enter for a new line., text entry area"), frame captions/after-00400.png
- capture: [voiceover-chromium] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken, attempt 1: F1 "Page 12", captioned at 0.33 s ("Page 12, current page, button, list 6 items"), frame captions/after-00333.png
- capture: [voiceover-webkit] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken, attempt 1: F1 "Page 12", captioned at 0.40 s ("Page 12, current page, button, list 6 items"), frame captions/after-00400.png
- capture: [voiceover-webkit] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken, attempt 2: F1 "Page 12", captioned at 0.43 s ("Page 12, current page, button, list 6 items"), frame captions/after-00433.png
- capture: [voiceover-webkit] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken, attempt 3: F1 "Page 12", captioned at 0.50 s ("Page 12, current page, button"), frame captions/after-00500.png
- capture: [voiceover-webkit] pagination.sr.ts › P3 the end, narrow: Next onto the last page moves focus to Previous page, which is spoken, attempt 1: F1 "Previous page", captioned at 0.37 s ("Previous page, button"), frame captions/after-00367.png
- capture: [voiceover-webkit] pagination.sr.ts › P3 the end, narrow: Next onto the last page moves focus to Previous page, which is spoken, attempt 2: F1 "Previous page", captioned at 0.47 s ("Previous page, button"), frame captions/after-00467.png
- capture: [voiceover-webkit] pagination.sr.ts › P3 the end, narrow: Next onto the last page moves focus to Previous page, which is spoken, attempt 3: F1 "Previous page", captioned at 0.33 s ("Previous page, button"), frame captions/after-00333.png
- capture: [voiceover-chromium] toast.sr.ts › S8 after the title: the next page's title comes before the toast, attempt 1: B1 "Route", captioned at 0.67 s ("Route"), frame captions/after-00667.png
- capture: [voiceover-chromium] toast.sr.ts › S8 after the title: the next page's title comes before the toast, attempt 3: B1 "Route", captioned at 0.67 s ("Route"), frame captions/after-00667.png
- capture: [voiceover-chromium] toast.sr.ts › S10 both channels: the error and the success are each spoken whole, attempt 1: L1 "Error: Couldn't save Record B", captioned at 2.60 s ("Error: Couldn't save Record B."), frame captions/after-02600.png
- capture: [voiceover-chromium] toast.sr.ts › S10 both channels: the error and the success are each spoken whole, attempt 2: L1 "Error: Couldn't save Record B", captioned at 2.60 s ("Error: Couldn't save Record B."), frame captions/after-02600.png
- capture: [voiceover-chromium] toast.sr.ts › S10 both channels: the error and the success are each spoken whole, attempt 3: L1 "Error: Couldn't save Record B", captioned at 2.57 s ("Error: Couldn't save Record B."), frame captions/after-02567.png
- capture: [voiceover-webkit] toast.sr.ts › S8 after the title: the next page's title comes before the toast, attempt 1: B1 "Route", captioned at 2.67 s ("Route"), frame captions/after-02667.png
- capture: [voiceover-webkit] toast.sr.ts › S8 after the title: the next page's title comes before the toast, attempt 2: B1 "Route", captioned at 2.73 s ("Route"), frame captions/after-02733.png
