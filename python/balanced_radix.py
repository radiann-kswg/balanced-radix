"""固定幅の平衡 3・5・7 進と、左寄せ・右寄せの 4・6 進。下位桁が先頭。"""

import re
from builtins import range as _range
from dataclasses import dataclass
from typing import NamedTuple

BALANCED, LEFT, RIGHT = "balanced", "left", "right"
_MIRROR = {BALANCED: BALANCED, LEFT: RIGHT, RIGHT: LEFT}


def _int(x):
    if type(x) is not int:
        raise TypeError("expected an integer")
    return x


def _width(n):
    if _int(n) < 1:
        raise ValueError("expected a positive width")
    return n


def digit_range(base, form=BALANCED):
    if _int(base) not in (3, 4, 5, 6, 7):
        raise ValueError("expected base 3..7")
    if base % 2 and form == BALANCED:
        low = -(base // 2)
    elif base % 2 == 0 and form in (LEFT, RIGHT):
        low = -(base // 2) + (form == RIGHT)
    else:
        raise ValueError("invalid form for this base")
    return low, low + base - 1


def range(base, width, form=BALANCED):
    low, high = digit_range(base, form)
    ones = (base**_width(width) - 1) // (base - 1)
    return low * ones, high * ones


def _sequence(values):
    if not isinstance(values, (list, tuple)):
        raise TypeError("expected a list or tuple")
    return values


@dataclass(frozen=True, slots=True)
class Word:
    base: int
    form: str
    digits: tuple[int, ...]

    def __post_init__(self):
        low, high = digit_range(self.base, self.form)
        digits = tuple(_sequence(self.digits))
        if not digits or any(not low <= _int(d) <= high for d in digits):
            raise ValueError(f"expected one or more digits in {low}..{high}")
        object.__setattr__(self, "digits", digits)


def _check(w):
    if not isinstance(w, Word):
        raise TypeError("expected a Word")


def _same(a, b):
    _check(a)
    _check(b)
    if a.base != b.base or a.form != b.form or len(a.digits) != len(b.digits):
        raise ValueError("base, form and width must agree")


def from_digits(base, digits, form=BALANCED):
    return Word(base, form, digits)


class Sum(NamedTuple):
    word: Word
    carry: int

    @property
    def overflow(self):
        return self.carry != 0


def _settle(base, form, raw, carry):
    low, _ = digit_range(base, form)
    digits = []
    for value in raw:
        carry, d = divmod(value + carry - low, base)
        digits.append(d + low)
    return Sum(Word(base, form, digits), carry)


def word(base, width, value=0, form=BALANCED):
    result = _settle(base, form, (0 for _ in _range(_width(width))), _int(value))
    if result.overflow:
        raise ValueError("value does not fit the word")
    return result.word


def to_integer(w):
    _check(w)
    value = 0
    for d in reversed(w.digits):
        value = value * w.base + d
    return value


def to_unsigned(w):
    _check(w)
    low, _ = digit_range(w.base, w.form)
    return [d - low for d in w.digits]


def from_unsigned(base, unsigned, form=BALANCED):
    low, _ = digit_range(base, form)
    return Word(base, form, [_int(u) + low for u in _sequence(unsigned)])


def digitwise(fn, first, *rest):
    """符号なしの並びの番号に関数を適用し、元の形に戻す。"""
    for w in rest:
        _same(first, w)
    columns = [to_unsigned(w) for w in (first, *rest)]
    return from_unsigned(first.base, [fn(*ds) for ds in zip(*columns)], first.form)


def format(w, ascii=False):
    _check(w)
    if type(ascii) is not bool:
        raise TypeError("expected a boolean")
    return "".join(str(d) if d >= 0 else f"~{-d}" if ascii else f"{-d}̅"
                   for d in reversed(w.digits))


def parse(base, text, form=BALANCED):
    if not isinstance(text, str):
        raise TypeError("expected a string")
    if base == 3:
        text = text.replace("#", "~1")
    parts = re.findall(r"~[1-9]|[1-9]̅|[0-9]", text)
    if "".join(parts) != text:
        raise ValueError("invalid digit notation")
    digits = [int(s) if len(s) == 1 else -int(s.strip("~̅")) for s in reversed(parts)]
    return Word(base, form, digits)


def _balanced(w):
    _check(w)
    if w.form != BALANCED:
        raise ValueError("expected a balanced word")


def _carry(value):
    if _int(value) not in (-1, 0, 1):
        raise ValueError("expected carry -1, 0 or 1")
    return value


def add(a, b, carry=0):
    _same(a, b)
    raw = (x + y for x, y in zip(a.digits, b.digits))
    return _settle(a.base, a.form, raw, _carry(carry))


def subtract(a, b, carry=0):
    """a − b + carry。"""
    _same(a, b)
    raw = (x - y for x, y in zip(a.digits, b.digits))
    return _settle(a.base, a.form, raw, _carry(carry))


def negate(w):
    _check(w)
    return Word(w.base, _MIRROR[w.form], [-d for d in w.digits])


def to_form(w, form):
    _check(w)
    return _settle(w.base, form, w.digits, 0)


def compare(a, b):
    _same(a, b)
    x, y = a.digits[::-1], b.digits[::-1]
    return (x > y) - (x < y)


def sign(w):
    _check(w)
    for d in reversed(w.digits):
        if d:
            return 1 if d > 0 else -1
    return 0


def shift(w, places):
    _check(w)
    n = len(w.digits)
    offset = min(n, max(-n, _int(places)))
    if offset >= 0:
        digits = (0,) * offset + w.digits[:n-offset]
    else:
        digits = w.digits[-offset:] + (0,) * -offset
    return Word(w.base, w.form, digits)


class Product(NamedTuple):
    low: Word
    high: Word


def multiply(a, b):
    _same(a, b)
    _balanced(a)
    n = len(a.digits)
    digits = word(a.base, 2*n, to_integer(a) * to_integer(b)).digits
    return Product(from_digits(a.base, digits[:n]), from_digits(a.base, digits[n:]))


def round(w, places):
    _balanced(w)
    if _int(places) < 0:
        raise ValueError("expected a nonnegative count")
    n = min(places, len(w.digits))
    return from_digits(w.base, (0,) * n + w.digits[n:])


def and_(a, b):
    _balanced(a)
    return digitwise(min, a, b)


def or_(a, b):
    _balanced(a)
    return digitwise(max, a, b)


def not_(w):
    _balanced(w)
    return negate(w)


def _nearest(a, b):
    # 絶対値で丸め、ちょうど半分なら商を 0 側に残す。
    q, r = divmod(abs(a), abs(b))
    if 2*r > abs(b):
        q += 1
    if (a < 0) != (b < 0):
        q = -q
    return q, a - q*b


def divide(a, b):
    _same(a, b)
    q, r = _nearest(to_integer(a), to_integer(b))
    n = len(a.digits)
    return Division(word(a.base, n, q, a.form), word(a.base, n, r, a.form))


@dataclass(frozen=True, slots=True)
class Dual:
    left: Word
    right: Word

    def __post_init__(self):
        a, b = self.left, self.right
        _check(a)
        _check(b)
        if (a.form != LEFT or b.form != RIGHT or a.base != b.base
                or len(a.digits) != len(b.digits)):
            raise ValueError("expected matching left and right signals")


class Division(NamedTuple):
    quotient: Word | Dual
    remainder: Word | Dual


class DualCarry(NamedTuple):
    left: int = 0
    right: int = 0


class DualSum(NamedTuple):
    word: Dual
    carry: DualCarry

    @property
    def overflow(self):
        return any(self.carry)


def _check_dual(d):
    if not isinstance(d, Dual):
        raise TypeError("expected a Dual")


def dual_range(base, width):
    _, high = range(base, width, LEFT)
    return -high, high


def dual(base, width, value=0):
    return Dual(word(base, width, value, LEFT), word(base, width, value, RIGHT))


def dual_check(d):
    _check_dual(d)
    converted = to_form(d.right, LEFT)
    return not converted.overflow and converted.word == d.left


def dual_to_integer(d):
    if not dual_check(d):
        raise ValueError("the two signals disagree")
    return to_integer(d.left)


def dual_negate(d):
    _check_dual(d)
    return Dual(negate(d.right), negate(d.left))


def _both(op, a, b, carry):
    _check_dual(a)
    _check_dual(b)
    if not isinstance(carry, DualCarry):
        raise TypeError("expected a DualCarry")
    left = op(a.left, b.left, carry.left)
    right = op(a.right, b.right, carry.right)
    return DualSum(Dual(left.word, right.word), DualCarry(left.carry, right.carry))


def dual_add(a, b, carry=DualCarry()):
    return _both(add, a, b, carry)


def dual_subtract(a, b, carry=DualCarry()):
    return _both(subtract, a, b, carry)


def dual_compare(a, b):
    if not dual_check(a) or not dual_check(b):
        raise ValueError("the two signals disagree")
    return compare(a.left, b.left)


def dual_divide(a, b):
    x, y = dual_to_integer(a), dual_to_integer(b)
    _same(a.left, b.left)
    q, r = _nearest(x, y)
    base, n = a.left.base, len(a.left.digits)
    return Division(dual(base, n, q), dual(base, n, r))


def format_dual(d, ascii=False):
    _check_dual(d)
    return f"L:{format(d.left, ascii)} R:{format(d.right, ascii)}"


def parse_dual(base, text):
    match = re.fullmatch(r"L:(\S+)\s+R:(\S+)", text)
    if not match:
        raise ValueError("expected L:... R:...")
    return Dual(parse(base, match[1], LEFT), parse(base, match[2], RIGHT))


def _shape(columns, p=None, q=None, *, use_q=False):
    _sequence(columns)
    available = [w for w in (*columns, p, q) if w is not None]
    if not available:
        raise ValueError("expected at least one word")
    model = available[0]
    _check(model)
    for w in available[1:]:
        _same(model, w)
    if use_q or q is not None:
        _balanced(model)
        if len(columns) >= model.base:
            raise ValueError("Q requires fewer columns than the base")
    return model


def _fit(model, digits):
    low, _ = digit_range(model.base, model.form)
    return Word(model.base, model.form, [(x-low) % model.base + low for x in digits])


def _parity(columns, weighted):
    model = _shape(columns, use_q=weighted)
    if None in columns:
        raise ValueError("missing column")
    rows = zip(*(w.digits for w in columns))
    if weighted:
        return _fit(model, (sum(i*d for i, d in enumerate(row, 1)) for row in rows))
    return _fit(model, map(sum, rows))


def parity(columns):
    return _parity(columns, False)


def parity_q(columns):
    return _parity(columns, True)


def check_parity(columns, p, q=None):
    _check(p)
    _shape(columns, p, q)
    return parity(columns) == p and (q is None or parity_q(columns) == q)


def recover(columns, p=None, q=None):
    """None で示した列を復元する。P または Q で 1 列、両方で 2 列まで。"""
    model = _shape(columns, p, q)
    lost = [i for i, w in enumerate(columns) if w is None]
    if len(lost) > (p is not None) + (q is not None):
        raise ValueError("too many missing columns")
    filled = list(columns)
    if not lost:
        return filled
    for i in lost:
        filled[i] = word(model.base, len(model.digits), 0, model.form)

    def difference(target, actual):
        return [x-y for x, y in zip(target.digits, actual.digits)]

    i = lost[0]
    if p is None:
        inv = pow(i + 1, -1, model.base)
        missing = (d*inv for d in difference(q, parity_q(filled)))
    else:
        missing = difference(p, parity(filled))
        if len(lost) == 2:
            # P の差は di + dj、Q の差は (i+1)di + (j+1)dj。
            j = lost[1]
            weighted = difference(q, parity_q(filled))
            inv = pow(j-i, -1, model.base)
            dj = [(y - (i+1)*x)*inv for x, y in zip(missing, weighted)]
            filled[j] = _fit(model, dj)
            missing = [x-y for x, y in zip(missing, dj)]
    filled[i] = _fit(model, missing)
    return filled


def parity_index(stripe, columns):
    if _int(stripe) < 0 or _int(columns) < 2:
        raise ValueError("expected stripe >= 0 and columns >= 2")
    return columns - 1 - stripe % columns
