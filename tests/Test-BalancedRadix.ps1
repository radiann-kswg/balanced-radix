# Run from the repository root: powershell -NoProfile -File tests/Test-BalancedRadix.ps1
# Replays tests/vectors.txt (the results of the JavaScript implementation) with the C# implementation.
$ErrorActionPreference = 'Stop'
$source = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot '../unity/Runtime/BalancedRadix.cs')
Add-Type -TypeDefinition ($source + @'
namespace RadianN.Arithmetic
{
    public static class BalancedRadixTests
    {
        private static int failures;

        private static DigitForm F(string s) { return s == "L" ? DigitForm.Left : s == "R" ? DigitForm.Right : DigitForm.Balanced; }
        private static string A(RadixWord w) { return w.Format(true); }
        private static string D(DualWord d) { return d.FormatDual(true); }
        private static string S(WordSum s) { return A(s.Word) + " " + s.Carry; }
        private static string S(DualSum s) { return D(s.Word) + " " + s.CarryLeft + " " + s.CarryRight; }
        private static RadixWord W(string[] t, int i) { return t[i] == "-" ? null : BalancedRadix.Parse(int.Parse(t[1]), t[i], F(t[2])); }
        private static DualWord Dual(string[] t, int i) { return BalancedRadix.ParseDual(int.Parse(t[1]), t[i] + " " + t[i + 1]); }
        private static RadixWord[] Columns(string[] t, int i)
        {
            string[] parts = t[i].Split(',');
            RadixWord[] columns = new RadixWord[parts.Length];
            for (int k = 0; k < parts.Length; k++) columns[k] = parts[k] == "-" ? null : BalancedRadix.Parse(int.Parse(t[1]), parts[k], F(t[2]));
            return columns;
        }
        private static string Join(RadixWord[] columns)
        {
            string[] parts = new string[columns.Length];
            for (int k = 0; k < parts.Length; k++) parts[k] = A(columns[k]);
            return string.Join(",", parts);
        }

        private static string Eval(string[] t, string expected)
        {
            int b = int.Parse(t[1]);
            switch (t[0])
            {
                case "int": return W(t, 3).ToInteger().ToString();
                case "word": return A(BalancedRadix.Word(b, int.Parse(t[3]), long.Parse(t[4]), F(t[2])));
                case "fmt":
                    // The overline form is also read back.
                    if (!BalancedRadix.Parse(b, expected, F(t[2])).Equals(W(t, 3))) return "(parse differs)";
                    return W(t, 3).Format();
                case "uns":
                    {
                        int[] u = W(t, 3).ToUnsigned();
                        if (!BalancedRadix.FromUnsigned(b, u, F(t[2])).Equals(W(t, 3))) return "(FromUnsigned differs)";
                        System.Array.Reverse(u);
                        return string.Join("", u);
                    }
                case "add": return S(W(t, 3).Add(W(t, 4), int.Parse(t[5])));
                case "sub": return S(W(t, 3).Subtract(W(t, 4), int.Parse(t[5])));
                case "neg": return A(W(t, 3).Negate());
                case "form": return S(W(t, 3).ToForm(F(t[4])));
                case "cmp": return W(t, 3).Compare(W(t, 4)).ToString();
                case "sign": return W(t, 3).Sign().ToString();
                case "shift": return A(W(t, 3).Shift(int.Parse(t[4])));
                case "div":
                    {
                        WordQuotient q = W(t, 3).Divide(W(t, 4));
                        return A(q.Quotient) + " " + A(q.Remainder);
                    }
                case "mul":
                    {
                        WordProduct m = W(t, 3).Multiply(W(t, 4));
                        return A(m.Low) + " " + A(m.High);
                    }
                case "round": return A(W(t, 3).Round(int.Parse(t[4])));
                case "and": return A(W(t, 3).And(W(t, 4)));
                case "or": return A(W(t, 3).Or(W(t, 4)));
                case "not": return A(W(t, 3).Not());
                case "dcheck": return Dual(t, 2).DualCheck() ? "1" : "0";
                case "dint": return Dual(t, 2).DualToInteger().ToString();
                case "dual": return D(BalancedRadix.Dual(b, int.Parse(t[2]), long.Parse(t[3])));
                case "dneg": return D(Dual(t, 2).DualNegate());
                case "dadd": return S(Dual(t, 2).DualAdd(Dual(t, 4), int.Parse(t[6]), int.Parse(t[7])));
                case "dsub": return S(Dual(t, 2).DualSubtract(Dual(t, 4), int.Parse(t[6]), int.Parse(t[7])));
                case "dcmp": return Dual(t, 2).DualCompare(Dual(t, 4)).ToString();
                case "ddiv":
                    {
                        DualQuotient q = Dual(t, 2).DualDivide(Dual(t, 4));
                        return D(q.Quotient) + " " + D(q.Remainder);
                    }
                case "par": return A(BalancedRadix.Parity(Columns(t, 3)));
                case "parq": return A(BalancedRadix.ParityQ(Columns(t, 3)));
                case "chk": return BalancedRadix.CheckParity(Columns(t, 3), W(t, 4), W(t, 5)) ? "1" : "0";
                case "rec": return Join(BalancedRadix.Recover(Columns(t, 3), W(t, 4), W(t, 5)));
                case "pidx": return BalancedRadix.ParityIndex(b, int.Parse(t[2])).ToString();
                default: return "(unknown operation)";
            }
        }

        private static void Check(string what, object actual, object expected)
        {
            if (Equals(actual, expected)) return;
            failures++;
            if (failures <= 20) System.Console.WriteLine("FAIL " + what + ": got " + actual + ", expected " + expected);
        }

        private static bool Throws(System.Action action)
        {
            try { action(); }
            catch (System.ArgumentException) { return true; }
            catch (System.FormatException) { return true; }
            return false;
        }

        private static bool Overflows(System.Action action)
        {
            try { action(); }
            catch (System.OverflowException) { return true; }
            return false;
        }

        // The ends of a long. The expected digits and numbers come from an independent calculation, not from either implementation.
        private static void Ends()
        {
            const string Min3 = "~11~11~1~1~100~1~1~1001~10~111~1~110~10~101010~1~1101~1001";
            const string Max3 = "1~11~11110011100~1101~1~111~101010~10~1011~10~110~11";
            Check("Word MinValue base 3", BalancedRadix.Word(3, 41, long.MinValue).ToString(), Min3);
            Check("Word MaxValue base 3", BalancedRadix.Word(3, 41, long.MaxValue).ToString(), Max3);
            Check("ToInteger MinValue base 3", BalancedRadix.Parse(3, Min3).ToInteger(), long.MinValue);
            Check("ToInteger MaxValue base 3", BalancedRadix.Parse(3, Max3).ToInteger(), long.MaxValue);
            Check("ToInteger 2^63", Overflows(delegate { BalancedRadix.Parse(3, "1~11~11110011100~1101~1~111~101010~10~1011~10~1100~1").ToInteger(); }), true);
            Check("ToInteger -2^63-1", Overflows(delegate { BalancedRadix.Parse(3, "~11~11~1~1~100~1~1~1001~10~111~1~110~10~101010~1~1101~1000").ToInteger(); }), true);
            Check("ToInteger 80 digits", Overflows(delegate { BalancedRadix.Parse(7, new string('3', 80)).ToInteger(); }), true);
            Check("Word MinValue base 4 Left", BalancedRadix.Word(4, 32, long.MinValue, DigitForm.Left).ToString(), "~2" + new string('0', 31));
            Check("Word MaxValue base 4 Left", BalancedRadix.Word(4, 33, long.MaxValue, DigitForm.Left).ToString(), "1~2" + new string('0', 30) + "~1");
            Check("Word MinValue base 7", BalancedRadix.Word(7, 23, long.MinValue).ToString(), "~2~333~10~1~11~1~1~322~12~2~12~2~30~1");
            Check("Word MaxValue base 6 Right", BalancedRadix.Word(6, 25, long.MaxValue, DigitForm.Right).ToString(), "20~203~21003031030222122211");
            Check("Word MaxValue does not fit", Throws(delegate { BalancedRadix.Word(4, 32, long.MaxValue, DigitForm.Left); }), true);
            int[] bases = { 3, 5, 7, 4, 4, 6, 6 };
            DigitForm[] forms = { DigitForm.Balanced, DigitForm.Balanced, DigitForm.Balanced, DigitForm.Left, DigitForm.Right, DigitForm.Left, DigitForm.Right };
            for (int k = 0; k < bases.Length; k++)
                foreach (long value in new[] { long.MinValue, long.MinValue + 1, long.MaxValue - 1, long.MaxValue })
                    Check("round trip base " + bases[k] + " " + forms[k], BalancedRadix.Word(bases[k], 45, value, forms[k]).ToInteger(), value);

            RadixWord one = BalancedRadix.Word(4, 32, 1, DigitForm.Left), min = BalancedRadix.Word(4, 32, long.MinValue, DigitForm.Left);
            Check("1 / MinValue quotient", one.Divide(min).Quotient.ToInteger(), 0L);
            Check("1 / MinValue remainder", one.Divide(min).Remainder.ToInteger(), 1L);
            Check("MinValue / 1", min.Divide(one).Quotient.ToInteger(), long.MinValue);
            Check("MinValue / -1", Overflows(delegate { BalancedRadix.Word(3, 41, long.MinValue).Divide(BalancedRadix.Word(3, 41, -1)); }), true);
            Check("MinValue / 3", Quotient(long.MinValue, 3), "-3074457345618258603 1");
            Check("MinValue / 2", Quotient(long.MinValue, 2), "-4611686018427387904 0");
            Check("MinValue / MaxValue", Quotient(long.MinValue, long.MaxValue), "-1 -1");
            Check("MaxValue / MinValue", Quotient(long.MaxValue, long.MinValue), "-1 -1");
            // Exactly half: the quotient nearer to zero stays.
            Check("MaxValue / 2", Quotient(long.MaxValue, 2), "4611686018427387903 1");
            Check("MaxValue / -2", Quotient(long.MaxValue, -2), "-4611686018427387903 1");
            Check("(MinValue + 1) / 2", Quotient(long.MinValue + 1, 2), "-4611686018427387903 -1");
            Check("MaxValue / 6148914691236517203", Quotient(long.MaxValue, 6148914691236517203L), "2 -3074457345618258599");
            Check("9007199254740981 / 3002399751580331", Quotient(9007199254740981L, 3002399751580331L), "3 -12");

            Check("DualRange(4, 32)", BalancedRadix.DualRange(4, 32)[1], 6148914691236517205L);
            Check("DualRange(4, 32) low", BalancedRadix.DualRange(4, 32)[0], -6148914691236517205L);
            Check("DualRange(6, 24)", BalancedRadix.DualRange(6, 24)[1], 1895352535328646758L);
            Check("DualRange(4, 33)", Overflows(delegate { BalancedRadix.DualRange(4, 33); }), true);
            Check("DualRange(3, 2)", Throws(delegate { BalancedRadix.DualRange(3, 2); }), true);
            Check("Range(3, 39)", BalancedRadix.Range(3, 39)[0], -2026277576509488133L);
            Check("Range(4, 32, Left)", Overflows(delegate { BalancedRadix.Range(4, 32, DigitForm.Left); }), true);
            Check("Range(3, 41)", Overflows(delegate { BalancedRadix.Range(3, 41); }), true);
        }

        private static string Quotient(long a, long b)
        {
            WordQuotient q = BalancedRadix.Word(3, 41, a).Divide(BalancedRadix.Word(3, 41, b));
            return q.Quotient.ToInteger() + " " + q.Remainder.ToInteger();
        }

        // What the vectors do not reach: defaults, equality, the text forms and rejected arguments.
        private static void Api()
        {
            RadixWord w = BalancedRadix.Word(3, 5, -93);
            Check("ToString", w.ToString(), "~10~1~10");
            Check("Width", w.Width, 5);
            Check("indexer", w[0], 0);
            Check("Equals", w.Equals(BalancedRadix.Parse(3, "#0##0")), true);
            Check("GetHashCode", w.GetHashCode() == BalancedRadix.Parse(3, "#0##0").GetHashCode(), true);
            Check("Equals other width", w.Equals(BalancedRadix.Word(3, 6, -93)), false);
            Check("ToDigits is a copy", w.ToDigits() != w.ToDigits(), true);
            Check("Word default", BalancedRadix.Word(5, 3).ToInteger(), 0L);
            Check("DigitRange", BalancedRadix.DigitRange(4, DigitForm.Right)[1], 2);
            Check("Range", BalancedRadix.Range(7, 3)[1], 171L);
            Check("DualRange", BalancedRadix.DualRange(4, 3)[0], -21L);
            Check("Overflow", w.Add(w).Overflow, true);
            Check("Digitwise", BalancedRadix.Digitwise(delegate(int u) { return 2 - u; }, w), w.Negate());
            Check("Digitwise 2", BalancedRadix.Digitwise(System.Math.Min, w, w.Negate()), w.And(w.Negate()));
            DualWord d = BalancedRadix.Dual(4, 3, 17);
            Check("Dual ToString", d.ToString(), "L:101 R:101");
            Check("Dual Equals", d.Equals(BalancedRadix.ParseDual(4, "L:101 R:101")), true);
            Check("DualSum.Overflow", d.DualAdd(d).Overflow, true);
            Check("base 2", Throws(delegate { BalancedRadix.Word(2, 3, 0, DigitForm.Balanced); }), true);
            Check("base 8", Throws(delegate { BalancedRadix.Word(8, 3, 0, DigitForm.Balanced); }), true);
            Check("base 4 without a form", Throws(delegate { BalancedRadix.Word(4, 3); }), true);
            Check("base 3 as Left", Throws(delegate { BalancedRadix.Word(3, 3, 0, DigitForm.Left); }), true);
            Check("width 0", Throws(delegate { BalancedRadix.Word(3, 0); }), true);
            Check("out of range", Throws(delegate { BalancedRadix.Word(3, 2, 5); }), true);
            Check("carry 2", Throws(delegate { w.Add(w, 2); }), true);
            Check("other width", Throws(delegate { w.Add(BalancedRadix.Word(3, 4)); }), true);
            Check("Multiply base 4", Throws(delegate { BalancedRadix.Word(4, 2, 1, DigitForm.Left).Multiply(BalancedRadix.Word(4, 2, 1, DigitForm.Left)); }), true);
            Check("Parse ~0", Throws(delegate { BalancedRadix.Parse(3, "1~0"); }), true);
            Check("Parse # in base 5", Throws(delegate { BalancedRadix.Parse(5, "1#"); }), true);
            Check("Parse digit 2 in base 3", Throws(delegate { BalancedRadix.Parse(3, "12"); }), true);
            Check("Parse empty", Throws(delegate { BalancedRadix.Parse(3, ""); }), true);
            Check("DualWord forms", Throws(delegate { new DualWord(d.Right, d.Left); }), true);
            Check("ParityQ with 3 columns in base 3", Throws(delegate { BalancedRadix.ParityQ(new[] { w, w, w }); }), true);
            RadixWord l = BalancedRadix.Word(4, 1, 1, DigitForm.Left), zero = BalancedRadix.Word(4, 1, 0, DigitForm.Left);
            Check("CheckParity with wrong P and Q in base 4", Throws(delegate { BalancedRadix.CheckParity(new[] { l, l }, zero, zero); }), true);
            RadixWord t = BalancedRadix.Word(3, 1, 1), tZero = BalancedRadix.Word(3, 1, 0);
            Check("CheckParity with wrong P and 3 columns in base 3", Throws(delegate { BalancedRadix.CheckParity(new[] { t, t, t }, t, tZero); }), true);
            Check("CheckParity with wrong P but a valid Q", BalancedRadix.CheckParity(new[] { t }, tZero, t), false);
            Check("Recover with Q in base 4", Throws(delegate { BalancedRadix.Recover(new[] { null, l }, zero, zero); }), true);
            Check("Recover with Q and nothing lost in base 4", Throws(delegate { BalancedRadix.Recover(new[] { l, l }, zero, zero); }), true);
            Check("Recover with P in base 4", BalancedRadix.Recover(new[] { null, l }, zero)[0], BalancedRadix.Word(4, 1, -1, DigitForm.Left));
        }

        public static int Run(string[] lines)
        {
            failures = 0;
            Api();
            Ends();
            foreach (string line in lines)
            {
                int at = line.IndexOf(" = ", System.StringComparison.Ordinal);
                string expected = line.Substring(at + 3), actual;
                try { actual = Eval(line.Substring(0, at).Split(' '), expected); }
                catch (System.ArgumentException) { actual = "!"; }
                catch (System.DivideByZeroException) { actual = "!"; }
                Check(line.Substring(0, at), actual, expected);
            }
            return failures;
        }
    }
}
'@)

$lines = [string[]](Get-Content -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot 'vectors.txt'))
$failures = [RadianN.Arithmetic.BalancedRadixTests]::Run($lines)
if ($failures -gt 0) {
    Write-Host "$failures of $($lines.Count) vectors failed"
    exit 1
}
Write-Host "BalancedRadix.cs: $($lines.Count) vectors passed"
