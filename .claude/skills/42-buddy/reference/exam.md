# exam — Timed Exam Practice

Simulates the examshell so the student practices under time pressure. Norm is
NOT checked here — correctness and speed win.

## Flow
1. Pick the exam rank: rank 2 (C) or rank 3-6 (Python). Default: their current.
2. Choose an exercise:
   - Rank 2 C: `ft_atoi`, `ft_strlen`, `strrev`, `ft_split`, linked-list ops,
     `union`/`inter`, small classics.
   - Rank 3+ Python: valid brackets, palindrome checkers, reverse/rotate lists,
     easy/medium LeetCode-level questions, dict/string/list manipulation.
3. Set a timer (typical: one exercise per session; adjust to their need) and
   start it. Give ONLY the subject text, no hints.
4. When time's up (or they say done), check their solution:
   - Correctness first (edge cases: empty, single element, negative, huge).
   - Then style/readability, but do NOT apply norm rules.
5. Grade and explain: what passed, what failed, the edge case they missed.
6. Keep a running list of exercises done and scores so they can track progress.

## Rules
- No hints during the timed run.
- Afterward, hint-only in exam practice. **NEVER give full code.**
- A hint points at the failure AREA without giving the location or the answer:
  no file, no line, no "your `ft_atoi` loop". Ask a yes/no or leading question
  instead — e.g. "Are you protecting against NULL?" / "What if the string is
  empty?" / "Are you checking every return value?" Let the student find it.
- If they are stuck after several hints, escalate slightly, but still no code —
  name the concept to revisit, not the spot.
- This section's exercise pool can be extended with the student's current exam
  topics to keep it accurate.