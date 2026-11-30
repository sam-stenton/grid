from bank import *
SECTION = "12.3"
f = lambda x: 6 * math.sqrt(x)
q("Find dy/dx when y = 6√x",
  ["3/√x", "3√x", "4x^{3/2}", "1/(2√x)"],
  checks=fn_checks(lambda x: d(f, x), [lambda x: 3 / math.sqrt(x), lambda x: 3 * math.sqrt(x), lambda x: 4 * x ** 1.5, lambda x: 1 / (2 * math.sqrt(x))]),
  explain="6√x = 6x^{1/2}, so dy/dx = 3x^{−1/2} = 3/√x", difficulty=1, style="differentiate",
  mis=[None, "didn't reduce the power", "integrated instead", "forgot the coefficient 6"])
