# Offwork Ghost (퇴근 유령)

[한국어](README.md) | **English**

A ghost widget that floats on your desktop while you work.
It wanders around the screen, talks to you, eats files you want to delete, and around 4 PM on each workday it asks a short question about work life.
Answer it and you earn that day's marble. Marbles pile up in this month's glass jar, and the jar shelf lets you look back at past records.

- App: Electron + React + TypeScript (macOS · Windows 10 · Windows 11)
- DB: Supabase (PostgreSQL), designed in [docs/erd/ERD.md](docs/erd/ERD.md) (7 tables)
- Planning baseline: Figma `PET 위젯 IA` → `IA_To be` (2026-12-05). If the docs and Figma disagree, Figma wins

## Demo

<video src="docs/assets/demo.mp4" controls muted loop width="640"></video>

[Watch the video](docs/assets/demo.mp4) — the ghost wandering around a real desktop

## Quick Install

### macOS

1. Download the file that matches your Mac from the releases
   - Apple Silicon (M1 or later): `toegeun-ghost-0.1.0-arm64.dmg`
   - Intel: `toegeun-ghost-0.1.0-x64.dmg`
2. Open the dmg and drag `퇴근유령` into `Applications`
3. On first launch, **right-click → Open** (the app is unsigned, so a normal double-click may be blocked)

### Windows

Installer coming soon

> To run or build from source, see "Running the dev environment" in [CONTRIBUTING.md](CONTRIBUTING.md)
