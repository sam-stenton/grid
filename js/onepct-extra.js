/* Pip · 100:1: Classic questions adapted from Sam's quiz pack (games 1 to 3). Loaded after js/onepct-bank.js.
   Starting levels follow the pack's own order (90, 80, 70, 60, 50, 40, 30, 25, 20, 15, 10, 5, 1); the game moves them as results come in.
   Every answer is re-derived in tools/check-onepct.js. */
(function () {
  "use strict";
  const qs = [
    {id: "tes-g1-60", lv: 60, kind: "word", q: "What THREE-WORD saying is hidden in this code?", stim: {t: "quote", text: "3S46T89R5E7N68G46T52H9I4N1N2U7M3B9E5R8S"},
      ans: "STRENGTH IN NUMBERS", accept: ["STRENGTHINNUMBERS"], why: "Ignore the numbers, which is fitting, given the saying."},
    {id: "tes-g1-40", lv: 40, kind: "mc", q: "Which of these is the largest number?",
      opts: ["1/3", "0.0330", "30% of 10", "3/10", "3.01"], ans: 4, why: "30% of 10 is only 3, so 3.01 just beats it. 1/3, 0.0330 and 3/10 are all below 1."},
    {id: "tes-g1-30", lv: 30, kind: "word", q: "What occurs once in a month, twice in a millennium and three times in nearly any given day?",
      ans: "N", accept: ["THE LETTER N", "LETTER N"], why: "The letter N: moNth, milleNNium, Nearly aNy giveN."},
    {id: "tes-g1-15", lv: 15, kind: "num", q: "Take just the hearts and spades from a normal pack of 52 cards and shuffle them for 30 seconds. What is the probability of having 14 red cards all next to each other?",
      ans: 0, why: "There are only 13 hearts, and spades are black."},
    {id: "tes-g1-10", lv: 10, kind: "mc", q: "If day 1 is 1 January and day 365 is 31 December, which of these days is in a different month from the others?",
      opts: ["Day 150", "Day 160", "Day 170"], ans: 0, why: "Day 150 is 30 May. Days 160 and 170 are 9 and 19 June."},
    {id: "tes-g1-5", lv: 5, kind: "word", q: "What is the first number which, when spelled out, has its letters in alphabetical order?",
      ans: "FORTY", accept: ["40"], why: "F, O, R, T, Y are in alphabetical order. No smaller number manages it."},
    {id: "tes-g1-1", lv: 1, kind: "word", q: "Which two letters replace the asterisks in this sequence?", stim: {t: "quote", text: "RO, NE, WO, EE, **, VE"},
      ans: "UR", why: "The last two letters of zeRO, oNE, tWO, thrEE, foUR, fiVE."},
    {id: "tes-g2-90", lv: 90, kind: "num", q: "There are 27 words in these lyrics. How many DIFFERENT words are there?", stim: {t: "lines", lines: ["The wheels on the bus go round and round,", "round and round, round and round.", "The wheels on the bus go round and round,", "all day long."]},
      ans: 10, why: "The, wheels, on, bus, go, round, and, all, day and long."},
    {id: "tes-g2-80", lv: 80, kind: "word", q: "What can be placed between 3 and 7 to make a number bigger than 3 but smaller than 7?",
      ans: "A DECIMAL POINT", accept: ["DECIMAL POINT", "DECIMAL", "POINT", "A POINT", "DOT", "A DOT"], why: "3.7"},
    {id: "tes-g2-70", lv: 70, kind: "word", q: "Which animal is half GOAT and one third COW?",
      ans: "CAT", why: "C, the first third of COW, plus AT, the second half of GOAT."},
    {id: "tes-g2-60", lv: 60, kind: "mc", q: "Which of these words fits in this group?", stim: {t: "quote", text: "TINY · SMALL · LITTLE"},
      opts: ["Second", "Minute", "Hour"], ans: 1, why: "Minute (my-NEWT) also means very small."},
    {id: "tes-g2-15", lv: 15, kind: "num", q: "How many times does the letter A appear when you spell out every number from one to ninety-nine?",
      ans: 0, why: "Not once. The first A is in one hundred AND one, or in thousAnd."},
    {id: "tes-g2-10", trick: "letters", lv: 10, kind: "num", q: "If 1 + 2 = 6, 3 + 4 = 9 and 5 + 6 = 7, what is 7 + 8?",
      ans: 10, why: "Count the letters: ONE + TWO is 3 + 3, THREE + FOUR is 5 + 4, FIVE + SIX is 4 + 3, SEVEN + EIGHT is 5 + 5."},
    {id: "tes-g2-5", lv: 5, kind: "num", q: "At a party of 35 people there are twice as many women as children and twice as many children as men. How many women are there?",
      ans: 20, why: "5 men, 10 children and 20 women make 35."},
    {id: "tes-g2-1", lv: 1, kind: "word", q: "If FT gets you GD and SD gets you SR, what does TD get you?",
      ans: "BE", why: "First and last letters: firsT gets you golD, seconD gets you silveR, thirD gets you bronzE."},
    {id: "tes-g3-90", lv: 90, kind: "num", q: "What number replaces the asterisk?", stim: {t: "quote", text: "10, 20, 30, 50, 80, *, 210, 340, 550"},
      ans: 130, why: "Each number is the two before it added together: 50 + 80 = 130."},
    {id: "tes-g3-80", lv: 80, kind: "mc", q: "A friend asks you \"What is 19 + 15?\" but you aren't sure if they said 19 or 90, or 15 or 50. Which of these answers can NOT be right?",
      opts: ["140", "105", "69", "44"], ans: 3, why: "90 + 50 = 140, 90 + 15 = 105, 19 + 50 = 69 and 19 + 15 = 34. Nothing makes 44."},
    {id: "tes-g3-70", lv: 70, kind: "num", q: "A bat and a ball cost £1.10 in total. The bat costs £1 more than the ball. How many pence does the ball cost?",
      ans: 5, why: "Ball 5p, bat £1.05. If the ball were 10p, the bat would be £1.10 and the total £1.20."},
    {id: "tes-g3-30", lv: 30, kind: "mc", q: "January, July and October all have 31 days. In the UK, which of them is the longest?",
      opts: ["January", "July", "October"], ans: 2, why: "The clocks go back in October, so it has an extra hour."},
    {id: "tes-g3-25", lv: 25, kind: "word", q: "A patch of lily pads doubles in size every day. On 10 June it covers the whole pond. On what date did it cover half the pond?",
      ans: "9TH", accept: ["9", "9 JUNE", "9TH JUNE", "JUNE 9", "JUNE 9TH"], why: "It doubles every day, so the day before it was full it was half full."},
    {id: "tes-g3-1", lv: 1, kind: "num", q: "What comes next in this sequence?", stim: {t: "quote", text: "1, 11, 21, 1211, 111221, 312211, ?"},
      ans: 13112221, why: "Read each number aloud: 312211 is one 3, one 1, two 2s and two 1s, so 13 11 22 21."},
  ];
  (window.OnePctBank = window.OnePctBank || {qs: []}).qs.push(...qs);
  const bank = window.OnePctBank.qs, byId = id => bank.find(q => q.id === id) || {};
  byId("otf-b1g1q15").trick = "letters";                                  // same letter-counting trick: never two in one game
  byId("otf-b1g8q10").trick = "shift";                                    // letters shifted by one
  // Sam's review, 15 Dec: easier, harder, and two picture puzzles taken out
  Object.assign(byId("otf-b1g10q07"), {lv: 70});
  Object.assign(byId("otf-b1g8q10"), {lv: 5});
  ["otf-b1g6q11", "otf-b1g8q11"].forEach(id => { const i = bank.findIndex(q => q.id === id); if (i >= 0) bank.splice(i, 1); });
})();
