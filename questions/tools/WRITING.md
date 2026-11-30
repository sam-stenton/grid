# Writing questions for the Grid's Quiz

You are writing multiple-choice questions for **the Grid**, a Kahoot-style classroom quiz used by an A level Maths teacher (Edexcel 9MA0, Pearson textbooks). The question and four answers go on the projector; students answer on their phones against a **10–30 second timer**. Fast right answers score more.

## What a good question is here
- **Fluency only.** Answerable in 10–30 seconds by a student who knows the skill, with at most a line or two of working in their head or on a mini whiteboard. No multi-step exam problems, no proofs, no long contexts. A student should never need a calculator.
- **One skill per question**, matching the textbook section it belongs to (the section = roughly one lesson).
- **Varied styles of fluency within each section.** Don't write 18 versions of "differentiate this". Mix, for example:
  - do it: "Differentiate …", "Find f′(3) when …"
  - recognise: "Which function has derivative …?", "Which graph shows …?"
  - reverse / unknowns: "dy/dx = 12x^2. Which could be y?", "y = ax^3 and dy/dx = 15x^2. Find a."
  - rewrite first: roots and fractions as powers before differentiating
  - spot the error: "Which step is wrong?" / "Sam says f′(x) = … Which mistake did Sam make?"
  - interpret: "What does dy/dx = 0 at x = 2 tell you?"
  - quick value: gradient at a point, x where the gradient is 4, and so on.
  Aim for **at least 4 styles per section, none over 40% of it**. Give each question a short `style` label.
- **Difficulty:** 1 = direct use of the skill, 2 = one twist (rewrite first, negative or fractional powers, find an unknown), 3 = the hardest that's still fluency (two ideas combined, a reverse question). Per section, about 6 / 8 / 4.
- **15–20 questions per section.**
- **Year scope:** a Year 1 section (Pure Year 1, chapter 12) must not need Year 2 techniques: no chain, product or quotient rule, no trig, e^x or ln derivatives there. Year 2 sections may use anything from Year 1.
- Match the textbook's question types and level (your source text is the textbook chapter). Use your own numbers and wording; don't copy word for word. Record the inspiration in `source`, e.g. `"style of Pure Year 1 Ex 12C"`.

## Wrong options
- Every wrong option is a **real misconception** a student makes (forgot to multiply by the power, sign error, didn't subtract 1 from the power, integrated instead, kept the constant, mixed up tangent and normal gradients, the chain rule's inner derivative missing, …). Name it in `mis`.
- Options must look alike: same form and similar length, so the right one doesn't stand out. Don't make the right answer always the longest, neatest or most "complete".
- No "all/none of the above", no "both A and B", no trick wording, no negatives in the question stem ("Which is NOT …") unless it's really clear.
- Exactly one option may be right. The build proves it: every option has a check computed from the maths.
- Put the right answer first (`answer` defaults to 0). The projector shuffles the options for every question.

## Writing the file
Your section's file is `questions/src/<topic>/s<chapter>_<section 2 digits>.py`, e.g. `s12_03.py` for 12.3, `s9_10.py` for 9.10. Start from the examples in `questions/tools/examples/`. The toolkit is `questions/tools/bank.py` (read its docstrings), diagrams are `questions/tools/svgplot.py`.

```python
from bank import *
SECTION = "12.3"
q("Differentiate y = 4x^3", ["12x^2", "4x^2", "12x^3", "x^4"],
  checks=fn_checks(lambda x: d(lambda t: 4*t**3, x), [lambda x: 12*x**2, lambda x: 4*x**2, lambda x: 12*x**3, lambda x: x**4]),
  explain="Multiply by the power, then reduce the power by 1", difficulty=1, style="differentiate",
  mis=[None, "forgot to multiply by the power", "didn't reduce the power", "integrated instead"],
  source="style of Pure Year 1 Ex 12C")
```
- **Checks compute the truth independently.** For "differentiate" questions, compare each option to a numerical derivative of the *original* function (`d(f, x)`), not to your own hand-worked answer. For values use `val_checks(true_value, [option values])`, computing `true_value` from the original function too. `is_checks(0)` (no computation) is only for purely verbal questions; use it for at most 2 questions per section and give `reason=`.
- Use `xs=XS_ALL` in `fn_checks` when negative x matters; the default sample points are positive (safe for roots and logs).
- Loops and helper functions are fine for generating families of similar questions, but every question must still read naturally, with varied numbers.

## Writing maths (how the app typesets it)
- Powers: `x^2`, `x^{-1}`, `x^{3/2}`, `e^{3x}`. An unbraced power takes one digit run or one letter only; braces for anything else. Leave a space after a power before the next letter: `x^2 e^x`.
- Fractions stack: `3/x`, `dy/dx`, `1/(2√x)`, `((3x + 1)^6)/18`. Bracket a whole numerator or denominator, and put brackets around a powered denominator: `1/((x + 1)^2)`.
- Roots: `√x`, `√(x + 1)`. Primes: `f'(x)` and `f''(x)` show as proper primes. Use × for multiply where needed, never `*`. Use the real minus sign − in prose and options where it reads better (both work).
- Single letters are set as italic variables; `ln`, `sin`, `cos`, `tan` stay upright. Write `sin 3x`, `cos^2 x`... careful: `cos^2 x` is fine (power 2 then a space).
- Keep it short: question ≤ 170 characters, text options ≤ 44, explanation ≤ 150 and one line.

## Diagrams
- Draw from the maths with `svgplot.Plot` (exact, theme-aware). Answer options can be graphs: `Fig(plot, "text description")`. A question can have a figure: `fig=Fig(plot, "description")`.
- Option graphs: same axes range and size for all four, about 400 × 240; label only what matters (axis intercepts, turning points with `xticks`/`point`). Make the four clearly different in the feature being tested (where the gradient is zero, positive or negative), and plausible as misconceptions.
- Check graph options with `fn_checks(true_derivative, [the four functions you plotted], xs=XS_ALL)`.

## Workflow
1. Read your section(s) in the textbook text given to you (worked examples and the exercise for that section).
2. Write the file. Run `python3 questions/tools/build.py <topic> --only <section>` from the repo root until it passes with 15–20 questions, a good difficulty spread and at least 4 styles.
3. Look at it: `python3 questions/tools/look.py <topic> <section> /tmp/look-<section>`, then open the PNGs with the Read tool. Check every question reads clearly on the projector, the typesetting is right, and graphs show what you intended. Fix and repeat.
4. Only touch your own section files. Don't edit the toolkit, other sections, or the built question files; don't commit or push. If the toolkit can't do something you need, work around it and say so in your report.
5. Finish with a short report: questions per section, styles used, anything you're unsure about.
