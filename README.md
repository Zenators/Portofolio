# SWR-04

Personal portfolio website for Steven Wilbert Rafael. Static frontend built with HTML, CSS, vanilla JavaScript, and Tailwind CDN, served locally with Bun.

## What's in it

- **Particle canvas (`#hero-canvas`)**: Orbital particles that drift toward the pointer and scatter with expanding rings on click, tap, or the shockwave button.
- **Scroll-reactive marquee**: Horizontal strip whose speed and skew react to scroll velocity.
- **Real-time theme & moon phase**: Reads local system time every second to switch between cream/navy and navy/cream palettes, with a lunar phase icon in the header.
  - `00:00–00:59`: deep navy (`#051433`) with `#00E676` signal and subtle scanline overlay
  - `01:00–04:59`: navy (`#082052`) with `#00C2FF` accents
  - `05:00–14:59`: cream (`#F8F0E5`) with `#082052` text and `#1D56C9` accents
  - `15:00–17:59`: warm cream (`#F3E6D3`) with `#082052` text and `#164299` accents
  - `18:00–23:59`: navy (`#082052`) with `#00C2FF` accents
  - The header toggle overrides the clock manually until clicked again.
- **Web Audio SFX**: Optional synthesized UI sounds (switch snap, hover tick, shockwave bass hit, theme chime). Off by default.
- **Profile & stack (`#profile`)**: Academic background, creative direction role at Hima Bios Informatika, and technical stack grid.

## Files

```text
.
├── index.html   # Page markup (Space Grotesk, JetBrains Mono, Tailwind CDN)
├── style.css    # Theme variables, hairline borders, button styles, time-phase overrides
├── script.js    # Canvas simulation, marquee, audio engine, clock & moon phase logic
└── server.js    # Static server using Bun.serve on port 3000
```

## Running locally

Requires [Bun](https://bun.sh/).

```bash
bun run server.js
```

Open `http://localhost:3000`.

## Previewing time phases

Run these in the browser DevTools console to check other palettes without changing your system clock:

```js
previewHour(0)   // 00:xx mode
previewHour(16)  // afternoon/dusk palette
previewHour(20)  // evening palette
resetRealTime()  // back to system clock
```

## Palette

| Role | Day | Night |
| --- | --- | --- |
| Background | `#F8F0E5` | `#082052` |
| Text / borders | `#082052` | `#F8F0E5` |
| Accent | `#1D56C9` | `#00C2FF` |
| 00:00 signal | — | `#00E676` |

## Notes

- The project entries and `#floating-preview` card inside `#artifacts` are currently commented out in `index.html` (along with the closing `</section>` tag), while their preview rendering logic is already in `script.js`.
- Fonts and Tailwind CSS are loaded from external CDNs (Google Fonts and `cdn.tailwindcss.com`).
