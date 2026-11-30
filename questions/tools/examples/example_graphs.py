from bank import *
SECTION = "12.10"

# Which graph shows the gradient function of y = x^2 - 2x? (y' = 2x - 2: a line through (1, 0) with positive gradient)
def axes_plot():
    p = Plot(xlim=(-1.5, 3.5), ylim=(-3, 3), w=400, h=240)
    p.xticks([1])
    return p

true = lambda x: 2 * x - 2
cands = [true, lambda x: 2 - 2 * x, lambda x: (x - 1) ** 2 - 1, lambda x: 2 * x + 2]
alts = ["A straight line with positive gradient crossing the x-axis at 1",
        "A straight line with negative gradient crossing the x-axis at 1",
        "A U-shaped parabola with its minimum at x = 1",
        "A straight line with positive gradient crossing the x-axis at −1"]
opts = []
for g, alt in zip(cands, alts):
    p = axes_plot(); p.curve(g); opts.append(Fig(p, alt))
question_fig = Plot(xlim=(-1.5, 3.5), ylim=(-2, 3), w=360, h=230)
question_fig.curve(lambda x: x * x - 2 * x).xticks([1, 2]).point(1, -1)
q("The graph shows y = f(x). Which graph shows y = f'(x)?",
  opts,
  checks=fn_checks(lambda x: d(lambda t: t * t - 2 * t, x), cands, xs=XS_ALL),
  explain="f has a minimum at x = 1, so f'(1) = 0; f is decreasing before and increasing after",
  difficulty=2, style="pick the gradient graph", fig=Fig(question_fig, "A U-shaped curve through O and (2, 0) with minimum at (1, −1)"),
  mis=[None, "signs of the gradient reversed", "drew the curve again, shifted", "zero in the wrong place"],
  source="style of Pure Year 1 Ex 12J")
