# Habit Streak Tracker

A small, offline habit tracker that shows your current and best streaks, a 30-day completion rate and a 12-week heatmap for every habit.

## Features

- Add habits with a colour, and tick off today with one click
- Toggle any of the last 7 days to fix a missed check-in
- Current streak (today not being done yet doesn't break it), best streak and last-30-days completion rate
- 12-week heatmap per habit
- Two-click delete, so nothing is removed by accident
- Export and import your data as JSON
- Everything is stored in your browser's `localStorage`; no account, no server

## How to run

Open `index.html` in any modern browser. No build step or install needed.

Run the tests for the streak logic (Node 18+):

```bash
node --test
```

## Tech

- Vanilla HTML, CSS and JavaScript
- `habits.js` holds the pure date and streak logic, shared by the page and the tests
- Tests use Node's built-in `node:test` runner
