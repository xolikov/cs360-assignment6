# Refactoring Notes

## Baseline Evidence
- `evidence/before-lint.txt`: 0 errors, 9 warnings (`no-magic-numbers`, `max-lines-per-function`, `max-statements`, `complexity`).
- `evidence/before-test.txt`: 4/4 tests passing.
- `evidence/before-cli.txt`: baseline CLI output for `data/requests.json`.

## Code Smells, Refactors, and Benefits

### RF-01: Duplicated Date & Elapsed-Hours Logic
- **Smell**: `src/format.js` (`hoursSince`, lines 1–10) and `src/week.js` (`isOverdueFor`, lines 6–13) both parsed `createdAt` and `nowText` into `Date` objects, checked `Number.isNaN(...getTime())`, and divided by `3600000`.
- **Refactor**: Extracted `MS_PER_HOUR = 3600000` in `src/format.js` and updated `isOverdueFor` in `src/week.js` to call `hoursSince(createdAt, nowText)`.
- **Benefit**: Single source of truth for date parsing, validation, and hour calculation; eliminates `3600000` duplication.

### RF-02: Long Function & High Complexity
- **Smell**: `buildMaintenanceReport` in `src/report.js` (lines 28–118) had 81 lines, 44 statements, and cyclomatic complexity 17, mixing validation, counting, priority calculation, sorting, and string formatting.
- **Refactor**: Decomposed `buildMaintenanceReport` into `createEmptyCounts`, `summarizeRequests`, `determinePriority`, `compareReportRows`, and `formatReport`.
- **Benefit**: Each helper has a single clear responsibility, shallow nesting, and passes ESLint's `max-lines-per-function`, `max-statements`, and `complexity` rules.

### RF-03: Hard-Coded Policy Values
- **Smell**: Domain thresholds (`72` in `src/report.js:68`, `24` in `src/report.js:70` and `src/week.js:13`), priority ranks (`3`, `2`, `1` in `src/report.js:79`), `statusRank` (`src/report.js:4-10`), and `statusLabel` (`src/report.js:12-26`) were hard-coded across multiple files.
- **Refactor**: Extracted `HIGH_PRIORITY_AGE_HOURS`, `OVERDUE_HOURS`, `PRIORITY_RANK`, `STATUS_RANK`, and `STATUS_LABELS` into `src/policy.js`, and imported them in `src/report.js` and `src/week.js`.
- **Benefit**: Policy changes (e.g., overdue threshold or status labels) can be made in one place without hunting through logic; eliminates `no-magic-numbers` warnings.

### RF-04: Unclear Names & Complex Branching
- **Smell**: Cryptic variable names in `src/report.js` (`d` at line 33, `n` at line 34, `x` at line 65, `st` at line 12) and `src/week.js` (`a`, `b` at lines 6–7), plus inline priority `if/else` chains.
- **Refactor**: Replaced `d`, `n`, `x`, and `st` with `reportRows`, `counts.total`, `priority`, and `status`, and introduced named predicates `isHighPriority` and `isMediumPriority`.
- **Benefit**: Self-documenting code that reads in domain terms.

## Final Verification
- `evidence/after-lint.txt`: 0 errors, 0 warnings.
- `evidence/after-test.txt`: 4/4 tests passing.
- `diff -u evidence/before-cli.txt evidence/after-cli.txt`: no differences (observable behavior preserved).
