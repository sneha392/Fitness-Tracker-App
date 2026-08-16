# PulseFit — Fitness Tracker Dashboard

PulseFit is a polished, responsive fitness tracker built as a front-end internship project. It lets users log daily exercise and see progress toward their wellness goals through an accessible dashboard.

## Features

- Log activity type, duration, calories, steps, distance, and notes
- View daily steps, calories, active minutes, and distance at a glance
- Interactive weekly performance chart with calories, steps, and active-minute views
- Configure personal daily goals
- Activity timeline with automatic totals and completion progress
- Responsive dashboard for desktop and mobile layouts
- Persistent data using browser `localStorage` — no server required
- Date-aware activity records with today/week/all filters
- Edit existing workout logs without losing history
- Weekly consistency and personal-best insights
- Import/export JSON backups for portable user records

## Run locally

Open `index.html` in any modern browser. For the best development experience, serve the folder with a local static-server extension.

## Technology

HTML5, CSS3, and vanilla JavaScript. The chart is rendered with the Canvas API; no third-party packages are required.

## Project design notes

The data store is deliberately isolated in `app.js`, making it straightforward to replace the local-storage adapter with Firebase, Supabase, or a REST API for a future production version. Every activity is stored with its own date, so summary cards and the seven-day chart are calculated from actual records rather than fixed display values.
