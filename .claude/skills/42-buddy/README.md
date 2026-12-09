# 42 Buddy

An AI agent skill for opencode (and Claude Code) that mentors students through
the current 42 common core — C under Norm v4, Python under flake8 + mypy, and
shell scripting. It prepares you for peer evaluations, hardens your parsers,
drills you on exams, and reviews your code against the Norm.

## What it is

A `SKILL.md` definition (Agent Skills format) that the AI loads on demand. It
is not a plugin and not a script — it is structured instructions the model
follows when you invoke it. Because opencode and Claude Code both use the
Agent Skills format, the same folder works on either.

## What it does

| Command | What it does |
|---------|--------------|
| `$42-buddy evaluate <project>` | Quizzes you deeply: concepts → code → parsing/edge cases → trade-offs, then grades you and lists weak spots |
| `$42-buddy evalprep` | Mock peer evaluation, both roles — you present, the buddy probes like a real 42 evaluator |
| `$42-buddy exam` | Timed exam practice (rank 2 in C, ranks 3-6 in Python), hint-only, never full code |
| `$42-buddy harden [test]` | Makes your parsing "perfect": enumerates every error case, requires distinct error messages, and actually tests your program with adversarial inputs |
| `$42-buddy review` | Norm + style + robustness pass over your code with a file:line issue table |
| `$42-buddy teach` | Socratic, hints-first learning mode |
| `$42-buddy concept <name>` | Explains any concept simply (what it is, where it shows up, the eval question) |
| `$42-buddy subject [pdf]` | Loads the real subject PDF as context — the buddy grounds evals, doubts, and teaching in the actual spec (run automatically when a matching PDF exists) |
| `$42-buddy help` | Routes any request to the right mode |

Core principles baked in:

- **Hints-first.** Guidance, questions, man-page pointers — full code only when
  you explicitly ask.
- **Unhandled errors are critical.** Peers will pass you a non-existing file,
  empty input, `NULL`, huge values — every one must be handled cleanly with a
  distinct error message, unless the subject says otherwise.
- **Decompose aggressively.** One action = `is_valid_user()` → `is_admin()` →
  `do_the_thing()`. Simple vocabulary, meaningful names.
- **Deep understanding.** Evaluations expect you to know your project fully —
  the buddy probes until you can explain every line and trade-off.

## How it works

- `SKILL.md` is the entry point: standards (Norm v4, flake8/mypy), code policy,
  and the command list.
- `reference/<command>.md` files define each command's exact flow. When you
  invoke a sub-command, the AI must read and follow the matching reference.
- `reference/projects.md` maps every project (rank, language, norm, what evals
  probe) across the current common core — libft, ft_printf, get_next_line,
  push_swap, born2beroot, python piscine, a-maze-ing, call-me-maybe, codexion,
  fly-in, pac-man, rag against the machine, agent smith, the answer protocol,
  inception, ft_transcendence.
- `reference/concepts.md` lists the 🟢 essential and 🟡 important concepts per
  project, so `evaluate` and `evalprep` always know what to probe.
- `extract_pdf.py` pulls text out of subject PDFs (full text or a `--headings`
  structure outline) so the buddy works from the real spec, not just the
  summary table. Drop your subject PDFs in `pdf/` or `subjects/`.

## How to install

### opencode

**Option A — global (recommended):**

```sh
git clone https://github.com/sylvzzz/42-buddy ~/.config/opencode/skills/42-buddy
```

**Option B — register a custom location:**

Keep the folder anywhere and point opencode to it in `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "skills": { "paths": ["~/42-buddy"] }
}
```

### Claude Code

```sh
git clone https://github.com/sylvzzz/42-buddy ~/.claude/skills/42-buddy
```

The skill must be in a folder named exactly `42-buddy`, containing `SKILL.md`
(the folder name must match the `name` field).

## How to use

After restarting opencode (skills are loaded at startup), just invoke it:

```sh
$42-buddy evalprep push_swap
$42-buddy concept mutex
$42-buddy harden test
$42-buddy subject pdf/en.subject.pdf
```

Subject PDFs placed in `pdf/` or `subjects/` are auto-discovered, so usually
you won't need to pass a path at all.

No sub-command = general mentorship mode (hints-first).

## Compatibility

- **Common core:** the current 42 core, common to all campuses.
- **C projects:** Norm v4. **Python projects:** flake8 + mypy.
- **Exams:** rank 2 in C, ranks 3-6 in Python; exam 3 is easy/medium
  LeetCode-style (valid brackets, palindromes, reverse/rotate lists).

## Project structure

```
42-buddy/
├── SKILL.md                  # entry point: standards, code policy, commands
├── extract_pdf.py            # subject PDF -> text / heading outline (run by the AI)
├── pdf/                      # drop subject PDFs here (auto-discovered)
├── subjects/                 # alternative spot for subject PDFs
└── reference/
    ├── concepts.md           # 🟢/🟡 concepts per project
    ├── concept.md            # explain-any-concept flow
    ├── projects.md           # common core map + eval focus per project
    ├── evaluate.md           # deep quiz flow
    ├── evalprep.md           # mock peer evaluation
    ├── exam.md               # timed, hint-only exam practice
    ├── harden.md             # parser hardening + adversarial testing
    ├── help.md               # request router
    ├── review.md             # norm/style/robustness review
    ├── subject.md            # load a subject PDF as real-spec context
    └── teach.md              # Socratic learning mode
```

## License

MIT