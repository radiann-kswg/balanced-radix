# RadianN.BalancedRadix

Fixed-width arithmetic in balanced numeral systems for plain C# / .NET. A `RadixWord` is a number of a
fixed count of digits in base 3 to 7, like a CPU register: `Add` and `Subtract` take and return a carry,
and a result past the range wraps around and reports it (`Overflow`).

- Base 3, 5, 7 are balanced: the digits run from -(b-1)/2 to +(b-1)/2 (`DigitForm.Balanced`).
- Base 4 and 6 have no centred digit set, so the same number is carried as two signals: `DigitForm.Left`
  (-b/2 .. b/2-1) and `DigitForm.Right` (-(b/2-1) .. b/2). A `DualWord` holds both; `DualCheck` tells
  whether they still agree, and negating swaps them.

```csharp
using RadianN.Arithmetic;

RadixWord a = BalancedRadix.Word(3, 5, 100);   // 5 digits of balanced ternary
a.ToString();                                  // "11~101": a negative digit is ~ and the digit
a.Format();                                    // the same with an overline (U+0305) on the digit
a.Negate().ToInteger();                        // -100: every digit negated
WordSum sum = a.Add(BalancedRadix.Word(3, 5, 50));
sum.Word.ToInteger();                          // -93: 150 is past +121, so the word wrapped around
sum.Carry;                                     // 1 (sum.Overflow is true)
a.Divide(BalancedRadix.Word(3, 5, 7)).Remainder.ToInteger();   // 2: the nearest remainder, 100 = 14 * 7 + 2

DualWord d = BalancedRadix.Dual(4, 3, 7);      // base 4 as two signals
d.ToString();                                  // "L:1~2~1 R:02~1"
d.DualCheck();                                 // true
```

Also here: `Compare`, `Sign`, `Shift`, `Multiply` (a product over two words), `Round`, the digitwise
`And` / `Or` / `Not` of base 3, 5, 7, `ToUnsigned` / `FromUnsigned` / `Digitwise` (digits as 0 .. b-1,
the bridge to the logic packages trit-logic, quadit-logic and quint-logic), and RAID-like parity
(`Parity`, `ParityQ`, `CheckParity`, `Recover`, `ParityIndex`). The remainder of `Divide` is the nearest
one (|r| <= |divisor| / 2); on a tie the quotient goes toward zero. Every table is in `docs/OPERATIONS.md`
of the repository.

Targets .NET Standard 2.0, so it works on .NET Framework 4.6.1+, .NET Core 2.0+ and .NET 5+.
The source file is shared with the Unity package (`unity/Runtime/BalancedRadix.cs`).

MIT License — https://github.com/radiann-kswg/balanced-radix
