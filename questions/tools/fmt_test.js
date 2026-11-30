/* The Grid · tests for the maths typesetting (js/mathfmt.js).   node questions/tools/fmt_test.js
   _x_ = an italic variable; tags other than <sup>/<sub> are dropped to keep the expected strings readable. */
global.window = {};
require("../../js/mathfmt.js");
const f = window.GridFmt.fmt;
const show = t => f(t).replace(/<i class="mv">(\w)<\/i>/g, "_$1_").replace(/<\/?span[^>]*>/g, "");
const cases = [
  ["Find dy/dx when y = 3x^2.", "Find _d__y__d__x_ when _y_ = 3_x_<sup>2</sup>."],
  ["y = x^3 + px. Find p", "_y_ = _x_<sup>3</sup> + _p__x_. Find _p_"],
  ["The area is A = πr^2", "The area is _A_ = π_r_<sup>2</sup>"],
  ["A student says it is so", "A student says it is so"],
  ["dy/dx = 3/x so x = 3 and y = 1", "_d__y__d__x_ = 3_x_ so _x_ = 3 and _y_ = 1"],
  ["x^2y + xy^2 = 6", "_x_<sup>2</sup>_y_ + _x__y_<sup>2</sup> = 6"],
  ["y = at^3", "_y_ = _a__t_<sup>3</sup>"],
  ["sec^2 t + cos^2 x", "sec<sup>2</sup> _t_ + cos<sup>2</sup> _x_"],
  ["e^{kx} and 2^x", "_e_<sup>_k__x_</sup> and 2<sup>_x_</sup>"],
  ["2/√(4x + 1)", "2√4_x_ + 1"],
  ["ln(5x) − 3", "ln(5_x_) − 3"],
  ["y = -2x + 3 on the x-axis", "_y_ = −2_x_ + 3 on the _x_-axis"],
  ["f'(x) and f''(2)", "_f_′(_x_) and _f_″(2)"],
  ["It isn't stationary at 20 °C", "It isn't stationary at 20 °C"],
  ["x^{-3/2}", "_x_<sup>−3/2</sup>"],
];
let bad = 0;
for (const [input, want] of cases) {
  const got = show(input).replace(/&#39;/g, "'");
  if (got !== want) { bad++; console.log(`FAIL  ${input}\n   got   ${got}\n   want  ${want}`); }
}
console.log(bad ? `${bad} of ${cases.length} failed` : `All ${cases.length} typesetting tests pass`);
process.exit(bad ? 1 : 0);
