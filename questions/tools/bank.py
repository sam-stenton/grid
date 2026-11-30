"""The Grid · question-bank toolkit. A topic's questions are written as small Python files, one per textbook section,
so that every answer is computed and checked in code and every diagram is drawn from the maths.

A section file (questions/src/<topic>/s12_03.py) looks like:

    from bank import *
    SECTION = "12.3"                       # must be one of the topic's sections (questions/src/<topic>/topic.py)

    f = lambda x: 4*x**3
    q("Differentiate y = 4x^3",
      ["12x^2", "4x^2", "12x^3", "x^4"],
      checks=fn_checks(lambda x: d(f, x), [lambda x: 12*x**2, lambda x: 4*x**2, lambda x: 12*x**3, lambda x: x**4]),
      explain="Multiply by the power, then reduce the power by 1",
      difficulty=1, style="differentiate",
      mis=[None, "forgot to multiply by the power", "didn't reduce the power", "integrated instead"])

Rules the build enforces (questions/tools/build.py):
- exactly one option passes its check, and it is the option given as right (`answer`, default 0, the first)
- options are all different; every wrong option has a misconception in `mis`
- text fits the projector (question ≤ 170 characters, text options ≤ 44, explanation ≤ 150)
- markup is safe: no "x^2e^x" (a power followed by a letter: write "x^2 e^x"), brackets balance
A figure is a Plot from svgplot: `fig=` for the question, or `Fig(plot, alt)` as an option.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from svgplot import Plot  # noqa: F401  (re-exported for section files)

QUESTIONS = []
XS = [0.37, 0.81, 1.3, 2.2, 2.9]          # sample points for comparing functions (positive, so roots and logs are fine)
XS_ALL = [-2.3, -1.1, -0.4, 0.37, 0.81, 1.3, 2.2, 2.9]


class Fig:
    """A diagram used as an answer option (or as the question figure): an svgplot Plot plus a text description."""
    def __init__(self, plot, alt):
        self.plot, self.alt = plot, alt


def d(f, x, h=1e-5):
    """Numerical derivative f'(x) (central difference)."""
    return (f(x + h) - f(x - h)) / (2 * h)


def d2(f, x, h=1e-4):
    """Numerical second derivative f''(x)."""
    return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)


def close(a, b, tol=1e-6):
    """True if a and b are equal to within a relative tolerance."""
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def same(f, g, xs=XS, tol=1e-4):
    """True if functions f and g agree at every sample point (skipping points where either is undefined)."""
    n = 0
    for x in xs:
        try:
            a, b = f(x), g(x)
        except (ValueError, ZeroDivisionError, OverflowError):
            continue
        if isinstance(a, complex) or isinstance(b, complex):
            continue
        n += 1
        if not close(a, b, tol):
            return False
    return n >= 3


def fn_checks(truth, options, xs=XS):
    """Checks for options that are functions: option k is right iff it equals `truth` at the sample points."""
    return [lambda g=g: same(truth, g, xs) for g in options]


def val_checks(truth, values, tol=1e-6):
    """Checks for options that are numbers (or tuples/sets of numbers): right iff equal to `truth`."""
    def eq(a, b):
        if isinstance(a, (set, frozenset)) or isinstance(b, (set, frozenset)):
            return len(a) == len(b) and all(any(close(x, y, tol) for y in b) for x in a)
        if isinstance(a, (tuple, list)):
            return len(a) == len(b) and all(close(x, y, tol) for x, y in zip(a, b))
        return close(a, b, tol)
    return [lambda v=v: eq(truth, v) for v in values]


def is_checks(right_index, n=4):
    """For conceptual questions with no numbers to compute (e.g. 'which statement is true'), state the right option
    and give `reason=` in q(); the reviewer checks these by reading. Use sparingly."""
    return [lambda k=k: k == right_index for k in range(n)]


def q(text, options, checks, explain, difficulty, style, mis, answer=0, fig=None, source=None, reason=None):
    """Add one multiple-choice question to the current section (the calling file's SECTION)."""
    caller = sys._getframe(1).f_globals
    QUESTIONS.append(dict(section=caller.get("SECTION"), file=caller.get("__file__"), text=text, options=options,
                          checks=checks, explain=explain, difficulty=difficulty, style=style, mis=mis, answer=answer,
                          fig=fig, source=source, reason=reason))
