namespace RadianN.Arithmetic
{
    /// <summary>
    /// The digit set of a word. Balanced (base 3, 5, 7): -(b-1)/2 .. +(b-1)/2.
    /// Left (base 4, 6): -b/2 .. b/2-1. Right (base 4, 6): -(b/2-1) .. b/2.
    /// </summary>
    public enum DigitForm
    {
        Balanced = 0,
        Left = 1,
        Right = 2
    }

    /// <summary>
    /// A fixed-width number in base 3 to 7. word[0] is the lowest digit (the digit of base^0).
    /// Words are made by BalancedRadix.Word, FromDigits, FromUnsigned and Parse, and never change.
    /// Tables: docs/OPERATIONS.md.
    /// </summary>
    public sealed class RadixWord : System.IEquatable<RadixWord>
    {
        private readonly int[] digits;

        internal RadixWord(int radix, DigitForm form, int[] digits)
        {
            Base = radix;
            Form = form;
            this.digits = digits;
        }

        public int Base { get; private set; }
        public DigitForm Form { get; private set; }
        public int Width { get { return digits.Length; } }
        /// <summary>The digit of base^index.</summary>
        public int this[int index] { get { return digits[index]; } }
        /// <summary>A copy of the digits, lowest first.</summary>
        public int[] ToDigits() { return (int[])digits.Clone(); }

        public bool Equals(RadixWord other)
        {
            if (ReferenceEquals(other, null) || Base != other.Base || Form != other.Form || Width != other.Width) return false;
            for (int i = 0; i < digits.Length; i++) if (digits[i] != other.digits[i]) return false;
            return true;
        }
        public override bool Equals(object obj) { return Equals(obj as RadixWord); }
        public override int GetHashCode()
        {
            int hash = Base * 31 + (int)Form;
            foreach (int d in digits) hash = unchecked(hash * 31 + d);
            return hash;
        }
        /// <summary>The digits from the highest, a negative digit as ~ and the digit (the ASCII form).</summary>
        public override string ToString() { return BalancedRadix.Format(this, true); }
    }

    /// <summary>The same number as two signals of base 4 or 6: a Left word and a Right word.</summary>
    public sealed class DualWord : System.IEquatable<DualWord>
    {
        public DualWord(RadixWord left, RadixWord right)
        {
            if (left == null) throw new System.ArgumentNullException("left");
            if (right == null) throw new System.ArgumentNullException("right");
            if (left.Form != DigitForm.Left || right.Form != DigitForm.Right || left.Base != right.Base || left.Width != right.Width)
                throw new System.ArgumentException("Expected a Left word and a Right word of the same base and width");
            Left = left;
            Right = right;
        }

        public RadixWord Left { get; private set; }
        public RadixWord Right { get; private set; }

        public bool Equals(DualWord other) { return !ReferenceEquals(other, null) && Left.Equals(other.Left) && Right.Equals(other.Right); }
        public override bool Equals(object obj) { return Equals(obj as DualWord); }
        public override int GetHashCode() { return unchecked(Left.GetHashCode() * 31 + Right.GetHashCode()); }
        public override string ToString() { return BalancedRadix.FormatDual(this, true); }
    }

    /// <summary>A word with the carry that left it: -1, 0 or +1. The word has wrapped around when Overflow.</summary>
    public struct WordSum
    {
        public readonly RadixWord Word;
        public readonly int Carry;
        public WordSum(RadixWord word, int carry) { Word = word; Carry = carry; }
        public bool Overflow { get { return Carry != 0; } }
    }

    /// <summary>A product over two words: High * base^width + Low.</summary>
    public struct WordProduct
    {
        public readonly RadixWord Low;
        public readonly RadixWord High;
        public WordProduct(RadixWord low, RadixWord high) { Low = low; High = high; }
    }

    public struct WordQuotient
    {
        public readonly RadixWord Quotient;
        public readonly RadixWord Remainder;
        public WordQuotient(RadixWord quotient, RadixWord remainder) { Quotient = quotient; Remainder = remainder; }
    }

    /// <summary>A dual word with the carry of each signal. Overflow when either signal has wrapped around.</summary>
    public struct DualSum
    {
        public readonly DualWord Word;
        public readonly int CarryLeft;
        public readonly int CarryRight;
        public DualSum(DualWord word, int carryLeft, int carryRight) { Word = word; CarryLeft = carryLeft; CarryRight = carryRight; }
        public bool Overflow { get { return CarryLeft != 0 || CarryRight != 0; } }
    }

    public struct DualQuotient
    {
        public readonly DualWord Quotient;
        public readonly DualWord Remainder;
        public DualQuotient(DualWord quotient, DualWord remainder) { Quotient = quotient; Remainder = remainder; }
    }

    public static class BalancedRadix
    {
        private static DigitForm FormOf(int radix)
        {
            if (radix == 4 || radix == 6) throw new System.ArgumentException("Base 4 and 6 take the form Left or Right");
            return DigitForm.Balanced;
        }

        // The lowest digit. Also checks that the base and the form go together.
        private static int LowOf(int radix, DigitForm form)
        {
            if (radix < 3 || radix > 7) throw new System.ArgumentOutOfRangeException("radix", "Expected a base from 3 to 7");
            if (radix % 2 == 1)
            {
                if (form != DigitForm.Balanced) throw new System.ArgumentException("Base 3, 5 and 7 take the form Balanced");
                return (1 - radix) / 2;
            }
            if (form == DigitForm.Left) return -radix / 2;
            if (form == DigitForm.Right) return 1 - radix / 2;
            throw new System.ArgumentException("Base 4 and 6 take the form Left or Right");
        }

        private static RadixWord Need(RadixWord word, string name)
        {
            if (word == null) throw new System.ArgumentNullException(name);
            return word;
        }

        private static void Same(RadixWord a, RadixWord b)
        {
            Need(a, "a");
            Need(b, "b");
            if (a.Base != b.Base || a.Form != b.Form || a.Width != b.Width)
                throw new System.ArgumentException("Expected words of the same base, form and width");
        }

        private static void Balanced(RadixWord word)
        {
            if (Need(word, "word").Form != DigitForm.Balanced) throw new System.ArgumentException("Only for base 3, 5 and 7");
        }

        // The remainder of t by the base, taken from the digit range low .. low+base-1.
        // The remainder comes first: t - low would leave the long range when t is at its end.
        private static int Fit(long t, int radix, int low)
        {
            long m = (t % radix - low) % radix;
            if (m < 0) m += radix;
            return (int)m + low;
        }

        // Brings raw[i] into the digit range from the lowest digit up, sending the rest to the next digit.
        private static RadixWord Settle(int radix, DigitForm form, long[] raw, ref long carry)
        {
            int low = LowOf(radix, form);
            int[] digits = new int[raw.Length];
            for (int i = 0; i < raw.Length; i++)
            {
                long t = raw[i] + carry;
                digits[i] = Fit(t, radix, low);
                // (t - digit) / radix, as two quotients that stay within a long.
                carry = t / radix + (t % radix - digits[i]) / radix;
            }
            return new RadixWord(radix, form, digits);
        }

        private static WordSum Settle(int radix, DigitForm form, long[] raw, int carry)
        {
            long c = carry;
            RadixWord word = Settle(radix, form, raw, ref c);
            return new WordSum(word, (int)c);
        }

        private static int CarryIn(int carry)
        {
            if (carry < -1 || carry > 1) throw new System.ArgumentOutOfRangeException("carry", "Expected a carry of -1, 0 or 1");
            return carry;
        }

        // ---- Words ----

        /// <summary>The lowest and the highest digit.</summary>
        public static int[] DigitRange(int radix, DigitForm form)
        {
            int low = LowOf(radix, form);
            return new[] { low, low + radix - 1 };
        }
        public static int[] DigitRange(int radix) { return DigitRange(radix, FormOf(radix)); }

        // The number written as width ones: (base^width - 1) / (base - 1).
        private static long Ones(int radix, int width)
        {
            if (width < 1) throw new System.ArgumentOutOfRangeException("width", "Expected a width of 1 or more");
            long s = 0;
            checked { for (int i = 0; i < width; i++) s = s * radix + 1; }
            return s;
        }

        /// <summary>The smallest and the largest number of a word of that width. Throws OverflowException when either does not fit in a long.</summary>
        public static long[] Range(int radix, int width, DigitForm form)
        {
            int low = LowOf(radix, form);
            long s = Ones(radix, width);
            return new[] { checked(low * s), checked((low + radix - 1) * s) };
        }
        public static long[] Range(int radix, int width) { return Range(radix, width, FormOf(radix)); }

        /// <summary>A word from an integer. Throws when the integer does not fit.</summary>
        public static RadixWord Word(int radix, int width, long value, DigitForm form)
        {
            LowOf(radix, form);
            if (width < 1) throw new System.ArgumentOutOfRangeException("width", "Expected a width of 1 or more");
            long[] raw = new long[width];
            raw[0] = value;
            long carry = 0;
            RadixWord word = Settle(radix, form, raw, ref carry);
            if (carry != 0) throw new System.ArgumentOutOfRangeException("value", string.Format("{0} does not fit in {1} digits of base {2}", value, width, radix));
            return word;
        }
        public static RadixWord Word(int radix, int width, long value = 0) { return Word(radix, width, value, FormOf(radix)); }

        /// <summary>Throws OverflowException when the number does not fit in a long.</summary>
        public static long ToInteger(this RadixWord word)
        {
            Need(word, "word");
            // A decimal holds 96 bits, so the steps on the way to a long.MinValue or long.MaxValue stay exact.
            // A wider word leaves the decimal range, or the long range at the end: OverflowException either way.
            decimal value = 0;
            for (int i = word.Width - 1; i >= 0; i--) value = value * word.Base + word[i];
            return (long)value;
        }

        /// <summary>A word from its digits, lowest first.</summary>
        public static RadixWord FromDigits(int radix, int[] digits, DigitForm form)
        {
            int low = LowOf(radix, form);
            if (digits == null) throw new System.ArgumentNullException("digits");
            if (digits.Length == 0) throw new System.ArgumentOutOfRangeException("digits", "Expected at least one digit");
            foreach (int d in digits)
                if (d < low || d >= low + radix) throw new System.ArgumentOutOfRangeException("digits", string.Format("Expected digits from {0} to {1}", low, low + radix - 1));
            return new RadixWord(radix, form, (int[])digits.Clone());
        }
        public static RadixWord FromDigits(int radix, int[] digits) { return FromDigits(radix, digits, FormOf(radix)); }

        /// <summary>The digits as 0 .. base-1: d+(b-1)/2 when balanced, d+b/2 for Left, d+b/2-1 for Right.</summary>
        public static int[] ToUnsigned(this RadixWord word)
        {
            int low = LowOf(Need(word, "word").Base, word.Form);
            int[] unsigned = word.ToDigits();
            for (int i = 0; i < unsigned.Length; i++) unsigned[i] -= low;
            return unsigned;
        }
        public static RadixWord FromUnsigned(int radix, int[] unsigned, DigitForm form)
        {
            int low = LowOf(radix, form);
            if (unsigned == null) throw new System.ArgumentNullException("unsigned");
            int[] digits = new int[unsigned.Length];
            for (int i = 0; i < digits.Length; i++) digits[i] = unsigned[i] + low;
            return FromDigits(radix, digits, form);
        }
        public static RadixWord FromUnsigned(int radix, int[] unsigned) { return FromUnsigned(radix, unsigned, FormOf(radix)); }

        /// <summary>Applies a function to every unsigned digit: the way to hand over an operation of a sibling package.</summary>
        public static RadixWord Digitwise(System.Func<int, int> fn, RadixWord word)
        {
            if (fn == null) throw new System.ArgumentNullException("fn");
            int[] u = ToUnsigned(word);
            for (int i = 0; i < u.Length; i++) u[i] = fn(u[i]);
            return FromUnsigned(word.Base, u, word.Form);
        }
        public static RadixWord Digitwise(System.Func<int, int, int> fn, RadixWord a, RadixWord b)
        {
            if (fn == null) throw new System.ArgumentNullException("fn");
            Same(a, b);
            int[] u = ToUnsigned(a), v = ToUnsigned(b);
            for (int i = 0; i < u.Length; i++) u[i] = fn(u[i], v[i]);
            return FromUnsigned(a.Base, u, a.Form);
        }

        /// <summary>Highest digit first. A negative digit carries an overline (U+0305), or a leading ~ when ascii.</summary>
        public static string Format(this RadixWord word, bool ascii = false)
        {
            Need(word, "word");
            var text = new System.Text.StringBuilder();
            for (int i = word.Width - 1; i >= 0; i--)
            {
                int d = word[i];
                if (d >= 0) text.Append(d);
                else if (ascii) text.Append('~').Append(-d);
                else text.Append(-d).Append('̅');
            }
            return text.ToString();
        }

        /// <summary>A negative digit is ~ before it or an overline after it. Base 3 also reads # as -1, as Libra does.</summary>
        public static RadixWord Parse(int radix, string text, DigitForm form)
        {
            if (text == null) throw new System.ArgumentNullException("text");
            var digits = new System.Collections.Generic.List<int>();
            bool minus = false;
            foreach (char ch in text)
            {
                if (ch == '~' && !minus) minus = true;
                else if (ch >= '1' && ch <= '9') { digits.Add(minus ? '0' - ch : ch - '0'); minus = false; }
                else if (ch == '0' && !minus) digits.Add(0);
                else if (ch == '̅' && digits.Count > 0 && digits[digits.Count - 1] > 0) digits[digits.Count - 1] = -digits[digits.Count - 1];
                else if (ch == '#' && radix == 3 && !minus) digits.Add(-1);
                else throw new System.FormatException(string.Format("Unexpected \"{0}\" in \"{1}\"", ch, text));
            }
            if (minus || digits.Count == 0) throw new System.FormatException(string.Format("Unexpected end of \"{0}\"", text));
            digits.Reverse();
            return FromDigits(radix, digits.ToArray(), form);
        }
        public static RadixWord Parse(int radix, string text) { return Parse(radix, text, FormOf(radix)); }

        // ---- Arithmetic ----

        /// <summary>a + b + carry. Past the range the word wraps around, and the carry tells which way.</summary>
        public static WordSum Add(this RadixWord a, RadixWord b, int carry = 0)
        {
            Same(a, b);
            long[] raw = new long[a.Width];
            for (int i = 0; i < raw.Length; i++) raw[i] = a[i] + b[i];
            return Settle(a.Base, a.Form, raw, CarryIn(carry));
        }

        /// <summary>a - b + carry.</summary>
        public static WordSum Subtract(this RadixWord a, RadixWord b, int carry = 0)
        {
            Same(a, b);
            long[] raw = new long[a.Width];
            for (int i = 0; i < raw.Length; i++) raw[i] = a[i] - b[i];
            return Settle(a.Base, a.Form, raw, CarryIn(carry));
        }

        /// <summary>Negates every digit. A Left word becomes a Right word and the other way round.</summary>
        public static RadixWord Negate(this RadixWord word)
        {
            int[] digits = Need(word, "word").ToDigits();
            for (int i = 0; i < digits.Length; i++) digits[i] = -digits[i];
            DigitForm form = word.Form == DigitForm.Left ? DigitForm.Right : word.Form == DigitForm.Right ? DigitForm.Left : DigitForm.Balanced;
            return new RadixWord(word.Base, form, digits);
        }

        /// <summary>Writes the same number in the other digit set (Left to Right or back).</summary>
        public static WordSum ToForm(this RadixWord word, DigitForm form)
        {
            Need(word, "word");
            long[] raw = new long[word.Width];
            for (int i = 0; i < raw.Length; i++) raw[i] = word[i];
            return Settle(word.Base, form, raw, 0);
        }

        /// <summary>Compares from the highest digit: -1, 0 or +1.</summary>
        public static int Compare(this RadixWord a, RadixWord b)
        {
            Same(a, b);
            for (int i = a.Width - 1; i >= 0; i--)
                if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
            return 0;
        }

        /// <summary>The sign of the highest digit that is not 0: -1, 0 or +1.</summary>
        public static int Sign(this RadixWord word)
        {
            Need(word, "word");
            for (int i = word.Width - 1; i >= 0; i--)
                if (word[i] != 0) return word[i] < 0 ? -1 : 1;
            return 0;
        }

        /// <summary>Moves the digits up by places (down when negative). Freed digits are 0, digits that leave are dropped.</summary>
        public static RadixWord Shift(this RadixWord word, int places)
        {
            Need(word, "word");
            int[] digits = new int[word.Width];
            for (int i = 0; i < digits.Length; i++)
            {
                long from = (long)i - places;
                if (from >= 0 && from < digits.Length) digits[i] = word[(int)from];
            }
            return new RadixWord(word.Base, word.Form, digits);
        }

        // The rest of this group is for balanced words (base 3, 5, 7).

        /// <summary>The product over two words: a * b = High * base^width + Low.</summary>
        public static WordProduct Multiply(this RadixWord a, RadixWord b)
        {
            Same(a, b);
            Balanced(a);
            int n = a.Width;
            long[] raw = new long[2 * n];
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++) raw[i + j] += a[i] * b[j];
            int[] digits = Settle(a.Base, a.Form, raw, 0).Word.ToDigits();
            int[] low = new int[n], high = new int[n];
            System.Array.Copy(digits, 0, low, 0, n);
            System.Array.Copy(digits, n, high, 0, n);
            return new WordProduct(new RadixWord(a.Base, a.Form, low), new RadixWord(a.Base, a.Form, high));
        }

        /// <summary>Clears the lowest places digits. For a balanced word this is the nearest multiple of base^places.</summary>
        public static RadixWord Round(this RadixWord word, int places)
        {
            Balanced(word);
            if (places < 0) throw new System.ArgumentOutOfRangeException("places", "Expected a count of digits from 0");
            int[] digits = word.ToDigits();
            for (int i = 0; i < digits.Length && i < places; i++) digits[i] = 0;
            return new RadixWord(word.Base, word.Form, digits);
        }

        /// <summary>The smaller digit at every place (the AND of Libra).</summary>
        public static RadixWord And(this RadixWord a, RadixWord b)
        {
            Same(a, b);
            Balanced(a);
            int[] digits = a.ToDigits();
            for (int i = 0; i < digits.Length; i++) digits[i] = System.Math.Min(digits[i], b[i]);
            return new RadixWord(a.Base, a.Form, digits);
        }

        /// <summary>The larger digit at every place (the OR of Libra).</summary>
        public static RadixWord Or(this RadixWord a, RadixWord b)
        {
            Same(a, b);
            Balanced(a);
            int[] digits = a.ToDigits();
            for (int i = 0; i < digits.Length; i++) digits[i] = System.Math.Max(digits[i], b[i]);
            return new RadixWord(a.Base, a.Form, digits);
        }

        /// <summary>Every digit negated (the NOT of Libra). The same as Negate.</summary>
        public static RadixWord Not(this RadixWord word)
        {
            Balanced(word);
            return Negate(word);
        }

        // ---- Division ----

        // The nearest remainder (|r| <= |b|/2). On a tie the quotient goes toward zero,
        // so the remainder keeps the sign of the dividend.
        private static void Nearest(long a, long b, out long q, out long r)
        {
            if (b == 0) throw new System.DivideByZeroException();
            // long.MinValue / -1 does not fit in a long. The checked negation throws OverflowException on every runtime.
            if (b == -1) { q = checked(-a); r = 0; return; }
            r = a % b;
            q = a / b;
            // Compares the magnitudes as negative numbers: long.MinValue has no positive counterpart.
            long nr = r > 0 ? -r : r, nb = b > 0 ? -b : b;
            if (nr < nb - nr)
            {
                // Moves the quotient by one and takes one divisor back from the remainder (a - q * b could leave the long range).
                q += System.Math.Sign(a) * System.Math.Sign(b);
                r = a > 0 ? r + nb : r - nb;
            }
        }

        /// <summary>Divides through integers and returns the quotient and the remainder in the same form.</summary>
        public static WordQuotient Divide(this RadixWord a, RadixWord b)
        {
            Same(a, b);
            long q, r;
            Nearest(ToInteger(a), ToInteger(b), out q, out r);
            return new WordQuotient(Word(a.Base, a.Width, q, a.Form), Word(a.Base, a.Width, r, a.Form));
        }

        // ---- Two signals (base 4, 6) ----

        private static DualWord Need(DualWord dual, string name)
        {
            if (dual == null) throw new System.ArgumentNullException(name);
            return dual;
        }

        /// <summary>The range both signals can write.</summary>
        public static long[] DualRange(int radix, int width)
        {
            LowOf(radix, DigitForm.Left);
            long j = checked((radix / 2 - 1) * Ones(radix, width));
            return new[] { -j, j };
        }

        public static DualWord Dual(int radix, int width, long value = 0)
        {
            return new DualWord(Word(radix, width, value, DigitForm.Left), Word(radix, width, value, DigitForm.Right));
        }

        /// <summary>Whether the two signals write the same number.</summary>
        public static bool DualCheck(this DualWord dual)
        {
            WordSum left = ToForm(Need(dual, "dual").Right, DigitForm.Left);
            return left.Carry == 0 && left.Word.Equals(dual.Left);
        }

        public static long DualToInteger(this DualWord dual)
        {
            if (!DualCheck(dual)) throw new System.ArgumentException("The two signals disagree");
            return ToInteger(dual.Left);
        }

        /// <summary>Swaps the signals and negates the digits.</summary>
        public static DualWord DualNegate(this DualWord dual)
        {
            return new DualWord(Negate(Need(dual, "dual").Right), Negate(dual.Left));
        }

        /// <summary>Adds each signal on its own.</summary>
        public static DualSum DualAdd(this DualWord a, DualWord b, int carryLeft = 0, int carryRight = 0)
        {
            WordSum l = Add(Need(a, "a").Left, Need(b, "b").Left, carryLeft), r = Add(a.Right, b.Right, carryRight);
            return new DualSum(new DualWord(l.Word, r.Word), l.Carry, r.Carry);
        }

        public static DualSum DualSubtract(this DualWord a, DualWord b, int carryLeft = 0, int carryRight = 0)
        {
            WordSum l = Subtract(Need(a, "a").Left, Need(b, "b").Left, carryLeft), r = Subtract(a.Right, b.Right, carryRight);
            return new DualSum(new DualWord(l.Word, r.Word), l.Carry, r.Carry);
        }

        public static int DualCompare(this DualWord a, DualWord b)
        {
            if (!DualCheck(a) || !DualCheck(b)) throw new System.ArgumentException("The two signals disagree");
            return Compare(a.Left, b.Left);
        }

        public static DualQuotient DualDivide(this DualWord a, DualWord b)
        {
            Same(Need(a, "a").Left, Need(b, "b").Left);
            long q, r;
            Nearest(DualToInteger(a), DualToInteger(b), out q, out r);
            return new DualQuotient(Dual(a.Left.Base, a.Left.Width, q), Dual(a.Left.Base, a.Left.Width, r));
        }

        public static string FormatDual(this DualWord dual, bool ascii = false)
        {
            return "L:" + Format(Need(dual, "dual").Left, ascii) + " R:" + Format(dual.Right, ascii);
        }

        public static DualWord ParseDual(int radix, string text)
        {
            if (text == null) throw new System.ArgumentNullException("text");
            string[] parts = text.Split(new[] { ' ', '\t' }, System.StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length != 2 || !parts[0].StartsWith("L:", System.StringComparison.Ordinal) || !parts[1].StartsWith("R:", System.StringComparison.Ordinal))
                throw new System.FormatException("Expected \"L:... R:...\"");
            return new DualWord(Parse(radix, parts[0].Substring(2), DigitForm.Left), Parse(radix, parts[1].Substring(2), DigitForm.Right));
        }

        // ---- RAID-like parity ----
        // Columns are words of the same base, form and width. A lost column is null.

        private static RadixWord Shape(RadixWord[] columns, RadixWord p, RadixWord q)
        {
            if (columns == null) throw new System.ArgumentNullException("columns");
            RadixWord model = p ?? q;
            foreach (RadixWord c in columns) if (c != null) { model = c; break; }
            if (model == null) throw new System.ArgumentException("Expected at least one word");
            foreach (RadixWord c in columns) if (c != null) Same(model, c);
            if (p != null) Same(model, p);
            if (q != null) Same(model, q);
            return model;
        }

        // The digitwise sum of the columns, column k taken weight(k) times, modulo the base.
        private static RadixWord Weighted(RadixWord[] columns, bool q)
        {
            RadixWord model = Shape(columns, null, null);
            int low = LowOf(model.Base, model.Form);
            int[] digits = new int[model.Width];
            for (int i = 0; i < digits.Length; i++)
            {
                long sum = 0;
                for (int k = 0; k < columns.Length; k++)
                {
                    if (columns[k] == null) throw new System.ArgumentException("A column is missing");
                    sum += (q ? k + 1 : 1) * columns[k][i];
                }
                digits[i] = Fit(sum, model.Base, low);
            }
            return new RadixWord(model.Base, model.Form, digits);
        }

        /// <summary>P of RAID 4/5: the digitwise sum modulo the base.</summary>
        public static RadixWord Parity(RadixWord[] columns) { return Weighted(columns, false); }

        /// <summary>Q of RAID 6: column k taken k+1 times. Base 3, 5, 7 only, and at most base-1 columns.</summary>
        public static RadixWord ParityQ(RadixWord[] columns)
        {
            TakesQ(Shape(columns, null, null), columns);
            return Weighted(columns, true);
        }

        private static void TakesQ(RadixWord model, RadixWord[] columns)
        {
            Balanced(model);
            if (columns.Length >= model.Base) throw new System.ArgumentException(string.Format("Q takes at most {0} columns in base {1}", model.Base - 1, model.Base));
        }

        public static bool CheckParity(RadixWord[] columns, RadixWord p, RadixWord q = null)
        {
            Need(p, "p");
            RadixWord model = Shape(columns, p, q);
            if (q != null) TakesQ(model, columns);
            return Parity(columns).Equals(p) && (q == null || ParityQ(columns).Equals(q));
        }

        /// <summary>
        /// Returns the columns with the lost ones (null) filled in: one with P alone, two with P and Q.
        /// Pass null for a lost P or Q, and make it again from the result with Parity or ParityQ.
        /// </summary>
        public static RadixWord[] Recover(RadixWord[] columns, RadixWord p, RadixWord q = null)
        {
            RadixWord model = Shape(columns, p, q);
            if (q != null) TakesQ(model, columns); // Also on the paths that do not use Q.
            int radix = model.Base, low = LowOf(radix, model.Form), n = model.Width;
            var lost = new System.Collections.Generic.List<int>();
            RadixWord[] filled = (RadixWord[])columns.Clone();
            for (int k = 0; k < filled.Length; k++)
                if (filled[k] == null) { lost.Add(k); filled[k] = new RadixWord(radix, model.Form, new int[n]); }
            if (lost.Count > (p != null ? 1 : 0) + (q != null ? 1 : 0)) throw new System.ArgumentException("Too many lost columns");
            if (lost.Count == 0) return filled;
            // What P and Q of the remaining columns lack is the sum, and the weighted sum, of the lost columns.
            RadixWord restP = p != null ? Parity(filled) : null, restQ = q != null && (p == null || lost.Count == 2) ? ParityQ(filled) : null;
            int[] first = new int[n], second = new int[n];
            int i = lost[0];
            for (int d = 0; d < n; d++)
            {
                if (lost.Count == 2)
                {
                    int j = lost[1];
                    long a = p[d] - restP[d], b = q[d] - restQ[d];
                    second[d] = Fit((b - (i + 1) * a) * Inverse(j - i, radix), radix, low);
                    first[d] = Fit(a - second[d], radix, low);
                }
                else if (p != null) first[d] = Fit(p[d] - restP[d], radix, low);
                else first[d] = Fit((long)(q[d] - restQ[d]) * Inverse(i + 1, radix), radix, low);
            }
            filled[i] = new RadixWord(radix, model.Form, first);
            if (lost.Count == 2) filled[lost[1]] = new RadixWord(radix, model.Form, second);
            return filled;
        }

        private static int Inverse(int g, int radix)
        {
            for (int x = 1; x < radix; x++) if (Fit((long)g * x, radix, 0) == 1) return x;
            throw new System.ArgumentException("No inverse");
        }

        /// <summary>The parity column of a stripe, RAID 5 style: one step back from the last column per stripe.</summary>
        public static int ParityIndex(int stripe, int columns)
        {
            if (columns < 2) throw new System.ArgumentOutOfRangeException("columns", "Expected a count of columns of 2 or more");
            if (stripe < 0) throw new System.ArgumentOutOfRangeException("stripe", "Expected a stripe number from 0");
            return columns - 1 - stripe % columns;
        }
    }
}
