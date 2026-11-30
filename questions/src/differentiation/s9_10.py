from bank import *
SECTION = "9.10"

pi, sqrt, exp, log = math.pi, math.sqrt, math.exp, math.log
SRC = "style of Pure Year 2 Ex 9J"


def rate(f, r, t0=0.0, rt=lambda t: t):
    """d/dt f(r(t)) at t0 numerically, for a quantity f of r, where r(t) = r0 + (given dr/dt) t."""
    return d(lambda t: f(r(t)), t0)


def de_checks(sol, ts, opts):
    """Each option is a function (P, P', t) -> the constant k that the proposed equation would need.
    Right iff that k is the same positive number at every sample time, for the known solution `sol`."""
    def ok(o):
        ks = [o(sol(t), d(sol, t), t) for t in ts]
        return all(close(k, ks[0], 1e-5) for k in ks) and ks[0] > 1e-6
    return [lambda o=o: ok(o) for o in opts]


# ---------- connected rates: find dy/dt
q("A = πr^2, dr/dt = 2. Find dA/dt when r = 5",
  ["20π", "10π", "50π", "5π"],
  checks=val_checks(d(lambda t: pi * (5 + 2 * t) ** 2, 0), [20 * pi, 10 * pi, 50 * pi, 5 * pi]),
  explain="dA/dt = dA/dr × dr/dt = 2πr × 2 = 2π(5)(2)", difficulty=1, style="find a rate",
  mis=[None, "forgot to multiply by dr/dt", "multiplied A by dr/dt", "divided by dr/dt instead"], source=SRC)

q("A cube of side x has V = x^3. If dx/dt = 0.5, find dV/dt when x = 4",
  ["24", "48", "32", "6"],
  checks=val_checks(d(lambda t: (4 + 0.5 * t) ** 3, 0), [24, 48, 32, 6]),
  explain="dV/dt = 3x^2 × 0.5 = 3(16)(0.5) = 24", difficulty=1, style="find a rate",
  mis=[None, "forgot to multiply by dx/dt", "multiplied V by dx/dt", "differentiated x^3 as 3x"], source=SRC)

q("y = x^2 + 3x and dx/dt = −2. Find dy/dt when x = 1",
  ["−10", "−5", "10", "−4"],
  checks=val_checks(d(lambda t: (1 - 2 * t) ** 2 + 3 * (1 - 2 * t), 0), [-10, -5, 10, -4]),
  explain="dy/dt = (2x + 3) × (−2) = 5 × (−2) = −10", difficulty=1, style="find a rate",
  mis=[None, "forgot to multiply by dx/dt", "lost the sign of dx/dt", "forgot to differentiate 3x"], source=SRC)

q("A cube of side x has surface area S = 6x^2. If dx/dt = 0.1, find dS/dt when x = 5",
  ["6", "3", "15", "60"],
  checks=val_checks(d(lambda t: 6 * (5 + 0.1 * t) ** 2, 0), [6, 3, 15, 60]),
  explain="dS/dt = 12x × 0.1 = 12(5)(0.1) = 6", difficulty=2, style="find a rate",
  mis=[None, "differentiated 6x^2 as 6x", "multiplied S by dx/dt", "forgot to multiply by dx/dt"], source=SRC)

q("A cylinder of fixed height 10 has V = 10πr^2. If dr/dt = 0.2, find dV/dt when r = 4",
  ["16π", "80π", "8π", "32π"],
  checks=val_checks(d(lambda t: 10 * pi * (4 + 0.2 * t) ** 2, 0), [16 * pi, 80 * pi, 8 * pi, 32 * pi]),
  explain="dV/dt = 20πr × 0.2 = 20π(4)(0.2) = 16π", difficulty=2, style="find a rate",
  mis=[None, "forgot to multiply by dr/dt", "differentiated r^2 as r", "multiplied V by dr/dt"], source=SRC)

q("A cube has V = x^3 and S = 6x^2. Given dV/dt = 12, find dS/dt when x = 2",
  ["24", "12", "48", "288"],
  checks=val_checks(d(lambda t: 6 * (2 + t) ** 2, 0), [24, 12, 48, 288]),
  explain="dS/dt = 12x × dx/dt, and dV/dt = 3x^2 dx/dt = 12 gives dx/dt = 1; so dS/dt = 24", difficulty=3, style="find a rate",
  mis=[None, "differentiated 6x^2 as 6x", "used 3x as dV/dx", "multiplied by dV/dt instead of dividing by 3x^2"], source="style of Pure Year 2 Ex 9J (Example 30)")

# ---------- going the other way
q("Sphere: V = (4/3)πr^3, dV/dt = 72π. Find dr/dt when r = 3",
  ["2", "1/2", "6", "8"],
  checks=val_checks(1 / (d(lambda r: 4 / 3 * pi * r ** 3, 3) / (72 * pi)), [2, 0.5, 6, 8]),
  explain="dV/dr = 4πr^2 = 36π, so dr/dt = 72π ÷ 36π = 2", difficulty=2, style="find dr/dt",
  mis=[None, "divided the wrong way round", "used 4πr instead of 4πr^2", "forgot the 4 in 4πr^2"], source=SRC)

q("A = πr^2, dA/dt = 12π. Find dr/dt when r = 3",
  ["2", "1/2", "72π^2", "4"],
  checks=val_checks(12 * pi / d(lambda r: pi * r * r, 3), [2, 0.5, 72 * pi ** 2, 4]),
  explain="dA/dr = 2πr = 6π, so dr/dt = 12π ÷ 6π = 2", difficulty=2, style="find dr/dt",
  mis=[None, "divided the wrong way round", "multiplied instead of dividing", "used πr as dA/dr"], source=SRC)

q("V = x^3, dV/dt = 3. Find dx/dt when x = 2",
  ["1/4", "4", "36", "1/2"],
  checks=val_checks(3 / d(lambda x: x ** 3, 2), [1 / 4, 4, 36, 1 / 2]),
  explain="dV/dx = 3x^2 = 12, so dx/dt = 3 ÷ 12 = 1/4", difficulty=2, style="find dr/dt",
  mis=[None, "divided the wrong way round", "multiplied instead of dividing", "used 3x as dV/dx"], source=SRC)

q("dy/dx = 3, dx/dt = 4. What is dy/dt?",
  ["12", "3/4", "4/3", "7"],
  checks=val_checks(3 * 4, [12, 3 / 4, 4 / 3, 7]),
  explain="Chain rule: dy/dt = dy/dx × dx/dt = 3 × 4", difficulty=1, style="chain rule",
  mis=[None, "divided dy/dx by dx/dt", "divided dx/dt by dy/dx", "added the rates"], source=SRC)

# spot the error
q("A = πr^2, dr/dt = 3. A student says dA/dt = 2πr ÷ 3. Find dA/dt when r = 3",
  ["18π", "2π", "6π", "27π"],
  checks=val_checks(d(lambda t: pi * (3 + 3 * t) ** 2, 0), [18 * pi, 2 * pi, 6 * pi, 27 * pi]),
  explain="Multiply, not divide: dA/dt = 2πr × 3 = 2π(3)(3) = 18π", difficulty=2, style="spot the error",
  mis=[None, "divided by dr/dt (the student's mistake)", "forgot to substitute r = 3", "multiplied A by dr/dt"], source=SRC)

# ---------- forming differential equations (k > 0 constant); checked against a known solution of the model
ts = [0.5, 1.0, 1.7, 2.4]
q("The rate of increase of a population P is proportional to P. Which equation models this (k > 0)?",
  ["dP/dt = kP", "dP/dt = −kP", "dP/dt = k/P", "dP/dt = k"],
  checks=de_checks(lambda t: 50 * exp(0.3 * t), ts, [lambda P, Pd, t: Pd / P, lambda P, Pd, t: -Pd / P, lambda P, Pd, t: Pd * P, lambda P, Pd, t: Pd]),
  explain="Rate of change = dP/dt, proportional to P, and increasing so k > 0", difficulty=1, style="form an equation",
  mis=[None, "sign wrong for an increase", "wrote inverse proportion", "dropped P"], source="style of Pure Year 2 Ex 9J (Example 31)")

q("A circle has A = πr^2 and dr/dt = −0.5. Find dA/dt when r = 6",
  ["−6π", "6π", "−3π", "−18π"],
  checks=val_checks(d(lambda t: pi * (6 - 0.5 * t) ** 2, 0), [-6 * pi, 6 * pi, -3 * pi, -18 * pi]),
  explain="dA/dt = 2πr × (−0.5) = 2π(6)(−0.5) = −6π", difficulty=2, style="find a rate",
  mis=[None, "lost the sign of dr/dt", "forgot the 2 in 2πr", "multiplied A by dr/dt"], source=SRC)

q("The radius r of a spreading stain grows at a rate inversely proportional to r. Which equation models this (k > 0)?",
  ["dr/dt = k/r", "dr/dt = kr", "dr/dt = −k/r", "dr/dt = k r^2"],
  checks=de_checks(lambda t: sqrt(2 * 0.5 * t + 4), ts, [lambda r, rd, t: rd * r, lambda r, rd, t: rd / r, lambda r, rd, t: -rd * r, lambda r, rd, t: rd / r ** 2]),
  explain="Inversely proportional to r means dr/dt = k/r; growth means k > 0", difficulty=2, style="form an equation",
  mis=[None, "wrote direct proportion", "sign wrong for growth", "squared r"], source="style of Pure Year 2 Ex 9J")

q("The height h of water in a tank falls at a rate proportional to √h. Which equation models this (k > 0)?",
  ["dh/dt = −k√h", "dh/dt = k√h", "dh/dt = −kh^2", "dh/dt = −k/√h"],
  checks=de_checks(lambda t: (3 - 0.1 * t) ** 2, ts, [lambda h, hd, t: -hd / sqrt(h), lambda h, hd, t: hd / sqrt(h), lambda h, hd, t: -hd / h ** 2, lambda h, hd, t: -hd * sqrt(h)]),
  explain="Falling means dh/dt < 0, and proportional to √h gives dh/dt = −k√h", difficulty=3, style="form an equation",
  mis=[None, "forgot that falling needs a minus sign", "squared instead of rooted", "inverse proportion"], source="style of Pure Year 2 Ex 9J")

q("Newton's law: the rate of loss of temperature θ is proportional to its excess over surroundings at 20 degrees. Which equation (k > 0)?",
  ["dθ/dt = −k(θ − 20)", "dθ/dt = −kθ", "dθ/dt = k(θ − 20)", "dθ/dt = −k(θ + 20)"],
  checks=de_checks(lambda t: 20 + 60 * exp(-0.1 * t), ts, [lambda th, td, t: -td / (th - 20), lambda th, td, t: -td / th, lambda th, td, t: td / (th - 20), lambda th, td, t: -td / (th + 20)]),
  explain="Rate of loss is proportional to (θ − 20), with a minus sign as θ falls", difficulty=3, style="form an equation",
  mis=[None, "forgot the surroundings: used θ alone", "forgot the minus sign", "added 20 instead of subtracting"], source="style of Pure Year 2 Ex 9J (Example 32)")

q("A sphere loses volume V at a rate proportional to V. Which equation gives dr/dt (k > 0)?",
  ["dr/dt = −kr", "dr/dt = −kr^2", "dr/dt = −k/r", "dr/dt = −k"],
  checks=de_checks(lambda t: 5 * exp(-0.3 * t), ts, [lambda r, rd, t: -rd / r, lambda r, rd, t: -rd / r ** 2, lambda r, rd, t: -rd * r, lambda r, rd, t: -rd]),
  explain="dV/dt = −kV and dV/dt = 4πr^2 dr/dt with V ∝ r^3, so dr/dt ∝ −r", difficulty=3, style="form an equation",
  mis=[None, "kept the power of r from V", "inverted the relationship", "treated the radius as shrinking at a constant rate"], source="style of Pure Year 2 Ex 9J (Example 33)")

q("A sphere has V = (4/3)πr^3 and dr/dt = 0.5. Find dV/dt when r = 2",
  ["8π", "4π", "16π", "2π"],
  checks=val_checks(d(lambda t: 4 / 3 * pi * (2 + 0.5 * t) ** 3, 0), [8 * pi, 4 * pi, 16 * pi, 2 * pi]),
  explain="dV/dt = 4πr^2 × 0.5 = 4π(4)(0.5) = 8π", difficulty=1, style="find a rate",
  mis=[None, "used 4πr (power not reduced correctly)", "forgot to multiply by dr/dt", "forgot the 4 in 4πr^2"], source=SRC)
