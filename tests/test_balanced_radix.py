import unittest
from pathlib import Path

from python import balanced_radix as R


class WordTests(unittest.TestCase):
    def test_conversion(self):
        for base in range(3, 8):
            for form in ([R.BALANCED] if base % 2 else [R.LEFT, R.RIGHT]):
                lo, hi = R.range(base, 3, form)
                self.assertEqual(hi - lo + 1, base**3)
                for n in range(lo, hi + 1):
                    w = R.word(base, 3, n, form)
                    self.assertEqual(R.to_integer(w), n)
                    self.assertEqual(R.from_unsigned(base, R.to_unsigned(w), form), w)
                    for ascii in (False, True):
                        self.assertEqual(R.parse(base, R.format(w, ascii), form), w)
                for n in (lo-1, hi+1):
                    with self.assertRaises(ValueError):
                        R.word(base, 3, n, form)
        self.assertEqual(R.parse(3, "10#").digits, (-1, 0, 1))
        self.assertEqual(R.to_integer(R.word(5, 100, -(2**180))), -(2**180))
        w = R.from_digits(5, [-2, 1])
        self.assertEqual(R.digitwise(lambda x: 4-x, w).digits, (2, -1))

    def test_invalid_words(self):
        for text in ("", "2", "1~", "~~1", "~0", "0̅", "1 0", "x", "１"):
            with self.assertRaises(ValueError, msg=text):
                R.parse(3, text)
        for args in [(2, 1), (8, 1), (3, 0), (4, 1), (5, 1, 0, R.LEFT)]:
            with self.assertRaises(ValueError):
                R.word(*args)
        for fn in (R.from_unsigned, R.from_digits):
            for bad in ([], [True], [0.0], [None], [3], "0"):
                with self.assertRaises((TypeError, ValueError)):
                    fn(3, bad)


    def test_overflow_and_nearest(self):
        for base in (3, 5, 7):
            lo, hi = R.range(base, 2)
            for x in range(lo, hi + 1):
                a = R.word(base, 2, x)
                for y in range(lo, hi + 1):
                    b = R.word(base, 2, y)
                    for op, n in [(R.add, x+y), (R.subtract, x-y)]:
                        for carry in (-1, 0, 1):
                            result = op(a, b, carry)
                            self.assertEqual(R.to_integer(result.word) + result.carry*base**2, n+carry)
                            self.assertEqual(result.overflow, not lo <= n+carry <= hi)
                    if y:
                        q, r = map(R.to_integer, R.divide(a, b))
                        self.assertEqual(q*y+r, x)
                        self.assertLessEqual(2*abs(r), abs(y))
                        if 2*abs(r) == abs(y):
                            self.assertGreater(x*r, 0)
        with self.assertRaises(ZeroDivisionError):
            R.divide(a, R.word(7, 2))
        with self.assertRaises(ValueError):
            R.add(a, R.word(7, 3))
        with self.assertRaises(ValueError):
            R.add(a, a, 2)
        with self.assertRaises(ValueError):
            R.round(R.word(4, 2, 0, R.LEFT), 1)

    def test_dual(self):
        self.assertEqual(R.dual_range(4, 2), (-5, 5))
        s = R.dual_add(R.dual(4, 2, 5), R.dual(4, 2, 1))
        self.assertTrue(s.overflow)
        self.assertEqual(s.carry, (1, 0))
        self.assertFalse(R.dual_check(s.word))
        with self.assertRaises(ValueError):
            R.dual_to_integer(s.word)
        with self.assertRaises(ValueError):
            R.parse_dual(4, "L:0 R:00")

    def test_recover(self):
        cols = [R.word(5, 2, n) for n in (-10, 5, 7, 12)]
        p, q = R.parity(cols), R.parity_q(cols)
        self.assertEqual(R.recover([None, cols[1], None, cols[3]], p, q), cols)
        self.assertEqual(R.recover([None, *cols[1:]], None, q), cols)
        with self.assertRaises(ValueError):
            R.recover([None, None, *cols[2:]], p)
        with self.assertRaises(ValueError):
            R.check_parity(cols + [cols[0]], p, q)

    def test_shared_vectors(self):
        for line in Path(__file__).with_name("vectors.txt").read_text(encoding="utf-8").splitlines():
            call, expected = line.split(" = ")
            if expected == "!":
                with self.assertRaises((ValueError, ZeroDivisionError), msg=call):
                    evaluate(*call.split())
            else:
                self.assertEqual(str(evaluate(*call.split())), expected, call)


# tests/vectors.mjs の表記を JavaScript・C# と共有する。
FORMS = {"B": R.BALANCED, "L": R.LEFT, "R": R.RIGHT}


def show(w):
    return R.format_dual(w, True) if isinstance(w, R.Dual) else R.format(w, True)


def evaluate(op, base, *args):
    base = int(base)
    if op == "pidx":
        return R.parity_index(base, int(args[0]))
    if op == "dual":
        return show(R.dual(base, *map(int, args)))
    if op.startswith("d") and op != "div":
        a = R.parse_dual(base, " ".join(args[:2]))
        if op == "dcheck":
            return int(R.dual_check(a))
        if op == "dint":
            return R.dual_to_integer(a)
        if op == "dneg":
            return show(R.dual_negate(a))
        b = R.parse_dual(base, " ".join(args[2:4]))
        if op == "dcmp":
            return R.dual_compare(a, b)
        if op == "ddiv":
            return " ".join(map(show, R.dual_divide(a, b)))
        fn = {"dadd": R.dual_add, "dsub": R.dual_subtract}[op]
        s = fn(a, b, R.DualCarry(*map(int, args[4:])))
        return f"{show(s.word)} {s.carry.left} {s.carry.right}"

    form, x, *rest = args

    def read(text):
        return None if text == "-" else R.parse(base, text, FORMS[form])

    if op == "word":
        return show(R.word(base, int(x), int(rest[0]), FORMS[form]))
    if op in ("par", "parq", "chk", "rec"):
        cols = list(map(read, x.split(",")))
        if op == "par":
            return show(R.parity(cols))
        if op == "parq":
            return show(R.parity_q(cols))
        p, q = map(read, rest)
        if op == "chk":
            return int(R.check_parity(cols, p, q))
        return ",".join(map(show, R.recover(cols, p, q)))

    a = read(x)
    if op == "int":
        return R.to_integer(a)
    if op == "fmt":
        return R.format(a)
    if op == "uns":
        return "".join(map(str, reversed(R.to_unsigned(a))))
    if op == "sign":
        return R.sign(a)
    if op in ("neg", "not"):
        return show({"neg": R.negate, "not": R.not_}[op](a))
    if op in ("shift", "round"):
        return show(getattr(R, op)(a, int(rest[0])))
    if op == "form":
        result = R.to_form(a, FORMS[rest[0]])
    else:
        b = read(rest[0])
        if op == "cmp":
            return R.compare(a, b)
        if op in ("and", "or"):
            return show({"and": R.and_, "or": R.or_}[op](a, b))
        if op in ("mul", "div"):
            return " ".join(map(show, {"mul": R.multiply, "div": R.divide}[op](a, b)))
        result = {"add": R.add, "sub": R.subtract}[op](a, b, int(rest[1]))
    return f"{show(result.word)} {result.carry}"
