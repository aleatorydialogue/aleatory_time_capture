# Website brief

## Purpose

The v0 website should introduce **Remembering Presence**, help a nontechnical visitor understand the value of a Spatial Memory, trust the care behind the service, and apply for a small Founding Captures program in Connecticut. It should not simulate the breadth or certainty of a mature service.

## Primary journey

1. Encounter an emotionally meaningful example.
2. Understand how a spatial memory differs from a photograph or video.
3. See an authentic capture and an accessible fallback.
4. Learn what the current experiment involves and what remains uncertain.
5. Decide whether the experience may fit a meaningful subject or occasion.
6. Submit a short, privacy-conscious application or contact request.

## Initial information architecture

- **Home:** emotional proposition, concise explanation, proof/example, Founding Captures call to action
- **What is a Spatial Memory?:** plain-language comparison and interactive or video demonstration
- **Capture a Memory:** current program, fit, process, limitations, location, expectations, and application
- **What You Receive:** confirmed outputs first; clearly labeled explorations second
- **The Memory Dome:** future vision, explicitly not presented as an operating studio
- **How It Works:** optional progressive disclosure from customer process to technical detail
- **Building Aleatory:** restrained link to aleatory.ai and Holding the String
- **Privacy / Terms:** available before intake launches

These may begin as sections rather than separate routes if that produces a clearer, faster v0.

## Omnema capture application

The home page links directly to <https://capture.rememberingpresence.com/auto>
from **Omnema** beside **Apply** on desktop and mobile. The Omnema section after
How It Works also includes an **Open Omnema** link. Omnema is our distributed capture
application, using available phones to record synchronized video from multiple
angles. This description comes from the founder; it does not establish device
compatibility, synchronization accuracy, or a promised reconstruction result.

## Content requirements

- At least one authentic, consented example before strong fidelity claims
- Poster image and ordinary video fallback for every interactive spatial example
- Plain-language description of experimental status
- Current geographic and subject constraints once known
- Connecticut as the initial service area
- Honest distinction between static scenes and captures that can support volumetric video
- Clear statement of what happens after an application
- Separate optional marketing/publication consent
- No required technical knowledge

## Conversion

The initial conversion is a qualified expression of interest, not checkout. Ask only for data needed to assess fit and make contact. Avoid asking applicants to upload sensitive capture media in the first form.

Instrument the minimum useful events once analytics is selected: meaningful example engagement, primary call-to-action activation, form start, form success, and form failure. Do not add invasive session replay by default.

## Quality requirements

- Fast and usable before large media loads
- Keyboard accessible and screen-reader understandable
- Respect reduced-motion preferences
- Functional without WebGL and resilient on lower-powered mobile devices
- Semantic, indexable core content
- Clear focus, error, loading, and fallback states
- No autoplay audio

## Initial success signals

Success should be evaluated through comprehension and qualified interest, not traffic alone. Early signals include whether visitors can accurately explain the proposition, whether suitable prospects apply, why they care, and where expectation differs from current capability.

Numeric targets remain open until baseline traffic and program capacity are known.

## Copy refinement (2026-11-03)

The founder preferred the original visual design after reviewing an editorial
redesign. Retain the original dark hero, lime/violet/rust palette, colored blocks,
comparison cards, section order, typography families, and media presentation.
The approved direction is a smaller hero title and clearer descriptive copy,
without promotional em dashes or formulaic contrast statements.

The current viewer combines a static room with animated captured subjects. Its
download estimate is derived from the scene manifest (about 94 MB plus viewer
code). It remains click-to-load. Visible direct film links provide an alternative
to the interactive viewer. The existing film and its embedded graphics are intact.
Form contracts, consent, privacy, and backend behavior remain unchanged.

The original checkpoint is checkpoint/pre-editorial-refinement-2026-11-03
(commit 1a7a746). The more extensive design remains in commit b4f919f for comparison.
No production deployment is authorized.

## Homepage simplification (2026-11-04)

The founder requested removal of the three icon-only Photography, Video, and Spatial Memory comparison cards. The idea section now leads directly into the real interactive capture example. This supersedes the earlier instruction to retain comparison cards; publication of this removal is authorized.

## Updated homepage film (2026-11-05)

The homepage film and direct film links use the final cinematic-v1 landscape render `opal-dbecf424acbb4dac` from session `979a5a1e-b156-47b9-80f6-78cfabb97b1d`, experiment `exec-b34dcaf34069`. The founder requested this replacement for current branding. The 1920×1080 H.264/AAC film is 18.517 seconds and 10,782,126 bytes. Its poster comes from one second into the same render. Existing muted playback, controls and reduced-motion handling are preserved.

## Optional hybrid capture tour (2026-12-23)

The compact illustration below “How we capture” opens a larger dialog with a technical explanation. A visitor can play the seven chapters, orbit the scene, or isolate the room and motion layers. It uses the site's orbital artwork and typefaces. The room and figures are drawn in code. This is an illustration of an experimental workflow, with immersive playback presented as a future aim. It includes no session recordings or model downloads.

The separate recorded example remains click-to-load. Visitors without JavaScript can still read the four process steps. The diagram uses a 2D canvas fallback when WebGL is unavailable. To review a change, run the Astro checks and build, then try Play tour, Expand, Escape, layer selection and replay at phone and desktop widths.
