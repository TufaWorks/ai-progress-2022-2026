# V3.11 scrolling QA
Baseline: V3.10 commit 4aa7d4a2f134925e5043cb288c28220de3821487.
Run node tests/timeline-layout.test.mjs for standalone and mathematical regression checks.
For browser QA, generate temporary instrumented baseline-qa.html and optimized-qa.html copies in dist by exposing paint and layout at the final measure() call. Copy performance-qa.html and resize-qa.html from tests into dist, use the managed preview, then remove all temporary files before deployment. The production index.html has no instrumentation.

Cloud Chrome measurements (199 identical forward/reverse normalized scroll samples per version and viewport, synchronous paint + forced geometric layout read). Median / p95 milliseconds:
- 1100 x 760: 2.8 / 6.0 -> 0.6 / 1.9; median DOM attribute/style mutations 523 -> 38.
- 390 x 760: 2.4 / 10.3 -> 0.5 / 4.9; mutations 516 -> 23.
- 320 x 640: 2.0 / 5.7 -> 0.3 / 1.6; mutations 516 -> 22.
All 26 anchor alignments, visible spacing, same-size resize checks passed for every optimized viewport. Short real rAF sequence was cloud-throttled (~1s p95 interval in both versions), so cannot establish physical device FPS. Median callback timing improved but tails were noisy and worse in short samples; do not extrapolate to Safari.
Final resize check: across 390x760, 320x640, 390x844, 1100x760 and back to 390x760, active December 16 milestone drift <=0.50px in scroll coordinates and <=0.90px alignment error; keyboard focus of a distant card passed. WebKit not available in the managed browser environment.

## V3.12 focus regression
The 50° boundary uses the overall calendar-to-description connector inclination. Raised cosine intensity governs the single primary ring, core and connector; a smooth tie fade prevents a bright jump between competing annotations. The V3.11 scroll/layout path, static calendar layer and write caches remain intact.
Node regression: 26 anchors and 2,475 intermediate frames each on three viewport profiles; all passed. Actual Cloud Chrome iframe scroll-event test (26 forward/reverse positions per viewport, sparse and dense): 1100×760 passed, 390×760 passed, 320×640 passed. Of these positions, respectively 11, 12 and 6 showed visible focus beyond the previous 8px alignment gate. No physical iPhone/WebKit verification.
