# harden — Make Parsing "Perfect"

Turn a parser into something that handles EVERY thinkable error with CLEAR,
DISTINCT error messages. Also `harden test` — the AI tests the project against
adversarial inputs.

## Flow
1. Identify the parser/target: a CLI arg parser, a file reader, JSON/config
   parsing, get_next_line-style input handling. Ask which if unclear.
2. Enumerate EVERY failure case the parser can hit. Build the checklist:
   - Empty input / empty string / empty file
   - Missing file, missing key, missing argument
   - `None` / `NULL` / EOF
   - Wrong type (int vs str), wrong format, bad syntax
   - `KeyError`, `FileNotFoundError`, `ValueError`, `TypeError`, `IndexError`
     (Python); `malloc`/`read`/`write` failures (C)
   - Out of range: huge values, overflow, negative where positive expected
   - Extra input, trailing chars, whitespace, case sensitivity
   - Resource errors: closed fd, connection reset, disk full
3. For each case, confirm the parser (a) catches it, (b) exits cleanly, (c)
   gives a DISTINCT, descriptive message — never the same message for two
   different errors.
4. Guide the fix hint-first: each missing case gets its own message and its own
   branch. Decompose into small functions (`is_valid_x()`, `parse_x()`).
5. `harden test` mode: build and run the project against adversarial inputs and
   report actual behavior per case (what was caught, what crashed, what printed
   the wrong/duplicated message).

## Rules
- Hints-first when fixing; full code on explicit request.
- The test is empirical: actually run inputs, don't theorize.
- End with a table: case | caught? | clean exit? | message distinct? | fixed.
- After fixing, re-run the adversarial inputs to verify.