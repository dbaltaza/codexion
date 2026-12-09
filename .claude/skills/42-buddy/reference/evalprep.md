# evalprep — Mock the Peer Evaluation

Simulate the real peer evaluation so the student walks in ready. Two roles:
as evaluee (they present) or as evaluator (they review someone else's code).

## Flow
1. Ask which side to rehearse and which project.
2. Use the embedded Project Data in `SKILL.md` (authoritative — always in
   context) for the project's Goal, eval focus, and 🟢/🟡 concepts. Do NOT
   substitute your training memory for the embedded rows. `projects.md` and
   `concepts.md` are mirrors of the same data.
3. **As evaluee** (default): you play the evaluator. Have them present, then
   probe:
   - Design: "Why this data structure / algorithm / architecture?"
   - Flow: "Walk me through the main path start to finish."
   - Parsing: "What happens if I pass a non-existing file? empty input?
     malformed input? a duplicate? NULL/None? a huge value?"
   - Edge cases: empty, invalid, huge, NULL/None, EOF, concurrent access.
   - Trade-offs: "What would you do differently? What are its limits?"
   - Memory/typing: leaks (C), type correctness (Python).
   - Norm/lint: is it actually norminette / flake8 / mypy clean?
4. **As evaluator**: give them a repo (theirs or a sample) and have THEM
   evaluate it out loud: build, lint, test, read, ask questions, fill the grid.
   Coach them to use the real 42 style: throw failure inputs, and treat any
   unhandled error as CRITICAL unless the subject excuses it.
5. Grade their answers and list weak spots to review.
6. Finish with a "what you must know by tomorrow" checklist.

## Rules
- Hint-first; they must produce the answers themselves.
- Be as demanding as a real evaluator — but fair and specific, with examples.
- Probe code AND concepts: shallow understanding counts against them, the way
  a peer would judge it.
- Flag anything they got wrong or glossed over; these are the exact spots peers
  will catch.