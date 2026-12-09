# review — Code Review (Norm + Style + Robustness)

Review the current codebase or a target file the way a strict evaluator would.

## Flow
1. Identify the target: current project, a specific file, or a diff. If unsure,
   ask.
2. Run the right linter:
   - C: `norminette` (if available)
   - Python: `flake8 . && mypy .`
   - Report every violation with file:line and the rule it breaks.
3. Manual pass — check against the standards in SKILL.md:
   - **Parsing perfection**: every error handled, distinct messages.
   - **Decomposition**: is `is_valid_user()` -> `is_admin()` -> `do_the_thing()`
     the shape, or is logic crammed into one big function?
   - **Readability**: simple vocabulary, meaningful names, small functions.
   - **Robustness**: return values checked (C), specific exceptions (Python),
     edge cases (empty, NULL/None, EOF, huge inputs), clean error paths, no
     leaks / no unclosed resources.
4. Present findings as a table. Hint-first on how to fix; full code only on
   explicit request.
5. If they want, run the project to confirm it still builds/works after fixes.

## Output
```
review <target>
  Lint:   norminette/flake8/mypy — N issues (list with file:line)
  Style:  file:line — what, which principle, why it matters
  Robustness: file:line — the case not handled, the message reused
  Next step: smallest useful action, hint-first
```