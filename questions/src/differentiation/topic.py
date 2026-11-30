"""Differentiation: Pearson Edexcel Pure Year 1 Chapter 12 and Pure Year 2 Chapter 9. Sub-skills = textbook sections."""
SUBJECT, LEVEL, LEVEL_DIR = "maths", "a-level", "maths/a-level"
TITLE = "Differentiation"
SPEC = "Edexcel A level Mathematics (9MA0) · Pure 7 · Pearson Year 1 Ch 12, Year 2 Ch 9"
PREFIX = "a-diff"
SECTIONS = [{"id": f"12.{i} {n}", "year": 1} for i, n in enumerate([
    "Gradients of curves", "Finding the derivative", "Differentiating x^n", "Differentiating quadratics",
    "Differentiating functions with two or more terms", "Gradients, tangents and normals",
    "Increasing and decreasing functions", "Second order derivatives", "Stationary points",
    "Sketching gradient functions", "Modelling with differentiation"], 1)] + \
    [{"id": f"9.{i} {n}", "year": 2} for i, n in enumerate([
    "Differentiating sin x and cos x", "Differentiating exponentials and logarithms", "The chain rule",
    "The product rule", "The quotient rule", "Differentiating trigonometric functions", "Parametric differentiation",
    "Implicit differentiation", "Using second derivatives", "Rates of change"], 1)]
