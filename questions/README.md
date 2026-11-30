# Question banks

The Quiz (`js/quiz.js`) reads its questions from here.

- `index.json` is the catalogue: subjects → levels → sections → topics → sub-skills, with question counts and file paths. The setup screen lists every topic in it; topics with no questions show as "soon". **Don't edit the counts by hand:** run `python3 questions/build_index.py questions` from the repo root after adding or changing a topic file.
- `maths/a-level/<topic>.json` holds one topic of Edexcel A level Mathematics (9MA0). The topic ids and file names are set in `build_index.py` (for example `differentiation`, `integration`, `hypothesis-testing`).

## A topic file

```json
{
  "subject": "maths", "level": "a-level", "topic": "differentiation", "title": "Differentiation",
  "spec": "Edexcel A level Mathematics (9MA0) · Pure 7",
  "skills": [{"id": "powers of x", "year": 1}, {"id": "chain rule", "year": 2}, "…"],
  "questions": [
    {
      "id": "a-diff-chain-001",
      "type": "mcq",
      "skill": "chain rule",
      "q": "Differentiate y = (3x + 1)^5",
      "options": ["15(3x + 1)^4", "5(3x + 1)^4", "15x(3x + 1)^4", "((3x + 1)^6)/18"],
      "answer": 0,
      "explain": "Chain rule: 5(3x + 1)^4 × 3",
      "difficulty": 2,
      "source": "original"
    }
  ]
}
```

- `skills` lists the topic's sub-skills in the order the setup screen shows them, each with its `year`: **1 = Year 1 (the AS content), 2 = Year 2**. The setup screen groups them by year, and its Year 1 / Year 2 / Both switch filters on it. Every question's `skill` must be one of the ids. A sub-skill with no questions yet still shows (with a dash), so the full list is visible.
- Sub-skill names can use the maths markup (`e^{kx}`, `ln x and a^x`).
- `answer` is the index of the right option. The projector shuffles the options for every question, so the right one can go first in the file.
- Wrong options should be real misconceptions (forgot the chain rule, a sign error), not random numbers.
- `difficulty` is 1, 2 or 3. `source` is `original`, or the inspiration, such as `"style of Edexcel 2019 Paper 1 Q4"` (new numbers, never copied word for word).
- `type`: only `mcq` (2–4 options) is played so far. `tf` and `numeric` are planned.

## Writing maths

Questions use the Grid's maths typesetting:

- `x^2`, `x^{3/2}`, `e^{3x}` for powers, and `a/b` for a stacked fraction.
- Put brackets round a whole numerator or denominator: `1/((x + 1)^2)`, `((3x + 1)^6)/18`.
- `√x` and `√(x + 1)` for roots. `dy/dx` stacks on its own.
- Single letters go italic, and `ln` is set upright.
- Leave a space between a power and the next letter: write `x^2 e^x`, not `x^2e^x`.

Check a new topic on the preview page (planned: `questions/preview.html`) before using it in class.
