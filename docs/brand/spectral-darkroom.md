# Spectral Darkroom

The public site uses the [version 1 orbital identity](../decisions/0004-time-machine-website.md). The exact color values and signature bar live in `src/styles/brand-v1.css`. The site maps those values to interface roles in `src/styles/tokens.css`.

| Color      | Value     | Website use                                         |
| ---------- | --------- | --------------------------------------------------- |
| Darkroom   | `#0B0D12` | Page and film background                            |
| Warm white | `#F2F1EE` | Headlines and primary text                          |
| Silver     | `#B5B8C3` | Orbital paths, captions and secondary text          |
| Blue       | `#47B9F8` | Primary actions and editorial labels                |
| Green      | `#39E879` | Keyboard focus and viewer guidance                  |
| Purple     | `#AA56F7` | Omnema link, selected controls and success feedback |
| Yellow     | `#F2EC51` | Applications section label                          |

The four accents occupy 23%, 47%, 15% and 15% of the signature bar. The five-pixel strip appears beneath the footer signature and in the homepage film’s closing card. The supplied emblem uses the same proportions by circle area. Captured imagery retains its own color.

The background, headings and body copy use neutral tones. Primary buttons pair blue with dark text. Links gain an underline on hover, keyboard focus has an offset outline, and selection and feedback have visible text or native control cues.

Session-specific accents can use the existing `--color-session-accent` hook for a session marker. Global navigation, primary actions and status colors keep their own roles. The public site's identity is independent of the Omnema app and the reconstruction viewer.
