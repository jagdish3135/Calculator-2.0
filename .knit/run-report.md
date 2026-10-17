# How the team worked: calculator

## Summary

- **When:** 2026-10-17T22:20:00+05:30 to 2026-10-17T23:35:00+05:30
- **Team:** 3 agents, 3 agent runs, - of agent time, 0 tokens ([token report](token-report.md))
- **Handoffs:** 0 · **Debug loops:** 0 · **Code review rounds:** 0 · **Gates:** 1
- **Last test run:** 36 unit + 9 e2e (core flow, keyboard, history, theme, background, axe light/dark, phone width with enlarged text) (45 passed, 0 failed)

## Timeline

| Time | Type | Who | What |
|---|---|---|---|
| 22:20 | phase | manager | Knit v0.3.1 solo run: animated calculator, Vite + TypeScript, Vercel; old files removed |
| 22:24 | phase | manager | One-page plan: 8 stories, 8 tasks; lessons from run 1 built in |
| 22:24 | gate | manager | Plan shown for go-ahead |
| 22:30 | decision | user | Scope = five features; background must be unique: reactive glyphs (key floats its digit, = sends a ripple) |
| 22:30 | phase | manager | Build starts: task 1 scaffold |
| 22:44 | test | tester | Engine unit tests green |
| 22:44 | commit | manager | Scaffold and calculator engine |
| 23:15 | test | tester | Engine + history unit tests green; browser click-through ok under production CSP |
| 23:16 | commit | manager | UI, theme, keyboard, reactive background, history |
| 23:25 | phase | manager | Check: unit, e2e, axe, review pass |
| 23:30 | test | tester | 36 unit + 9 e2e (core flow, keyboard, history, theme, background, axe light/dark, phone width with enlarged text) |
| 23:35 | commit | manager | E2E suite, review fixes, README |

## Who handed what to whom

No handoffs logged.

## Agent runs

| # | Agent | Task | Result | Tokens | Time | Note |
|---:|---|---|---|---:|---:|---|
| 1 | devops | 1 | done | 0 | - | Vite + TS scaffold, vercel.json headers, preview serves the same CSP |
| 2 | backend-dev | 2 | done | 0 | - | Engine done |
| 3 | frontend-dev | 3-6 | done | 0 | - | UI, keyboard, reactive background, history and theme working |

## Notes and lessons

- Badge CSS moved verbatim to src/badge.css: an inline-style hash differs between CRLF and LF checkouts
- Keydown handler threw when the event target was window; guarded with instanceof Element
- Review fixes: backspace burst glyph read 'ba' from its sr text; removed prohibited aria-label on the expression paragraph; no unsafe sinks; no unused code
