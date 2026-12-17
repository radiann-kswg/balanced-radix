---
name: balanced-radix
description: Fixed-width arithmetic in balanced numeral systems — balanced ternary, quinary and septenary (base 3, 5, 7; digits −(b−1)/2 .. +(b−1)/2) and base 4 and 6 carried as two offset signals (a left word with digits −b/2 .. b/2−1 and a right word with digits −(b/2−1) .. b/2) — with words like a CPU register (add / subtract with carry in and out, wrap-around and an overflow flag, negate, compare, sign, shift, multiply into two words, round by dropping digits, division with the nearest remainder), digitwise min / max / negation (the AND / OR / NOT of the Libra processor), unsigned digits as the bridge to trit-logic / quadit-logic / quint-logic, and RAID 4/5/6-like parity (P, Q, rebuilding one or two lost columns). Use when evaluating or explaining 平衡三進数・平衡五進数・平衡七進数・平衡 n 進・balanced ternary・signed-digit・Setun・Libra・桁上げ・あふれ・下駄履き 2 信号・左寄せと右寄せ・最近接の余り・多値の RAID パリティ, building digit tables (addition with carry, multiplication), converting numbers to and from balanced digits (overline or ~ notation), or writing Python / JavaScript / Unity C# / .NET C# code with the @radiann-kswg/balanced-radix npm package, the com.radiann-kswg.balanced-radix Unity package or the RadianN.BalancedRadix NuGet package.
argument-hint: "<base 3..7> [expression] [name=value ...] [--width N]"
---

# Balanced Radix（平衡 n 進の算術）

このプラグインは、基数 3〜7 の固定幅の語（桁数の決まった数）の算術です。自作 CPU の ALU の参照モデルとして使うことを主な目的にしています。

主役は数の算術（加減乗、桁上げ、あふれ、符号反転、比較、シフト、丸め、除算）。1 桁の論理（小・大・反転）と RAID 風のデータ保守は副。表の正本はリポジトリの `docs/OPERATIONS.md`、要件は `docs/REQUIREMENTS.md`。

## 基数と桁

| 基数 | 形 | 桁 | n 桁の範囲 |
| --- | --- | --- | --- |
| 3・5・7 | 平衡（`BALANCED`） | −(b−1)/2〜+(b−1)/2 | ±(bⁿ−1)/2 |
| 4・6 | 左寄せ（`LEFT`） | −b/2〜b/2−1 | −(b/2)S〜(b/2−1)S |
| 4・6 | 右寄せ（`RIGHT`） | −(b/2−1)〜b/2 | −(b/2−1)S〜(b/2)S |

S は (bⁿ−1)/(b−1)（すべての桁が 1 の数）。3〜7 以外の基数はエラー。

- **偶数の基数には、0 を真ん中にした桁の集合が無い。** そこで同じ数を、左寄せと右寄せの 2 本の信号で持つ（2 信号の語）。両方で表せる範囲は ±(b/2−1)S。
- **2 信号は照合できる。** 2 本が同じ数かを `dualCheck` で確かめる。片方の信号の 1 桁の誤りは必ず見つかる。両方の信号の同じ桁が同じ向きにずれた誤りは見つからない。
- **符号反転は桁ごと。** 平衡の語はすべての桁の符号を変えるだけ（補数が要らない）。左寄せの語を反転すると右寄せの語になるので、2 信号では 2 本を入れ替えて桁を反転する。
- **桁は下から数える。** `digits[0]`（C# は `word[0]`）がいちばん下の桁。文字にするときだけ上の桁から書く。

## 表記

- 出力の正式な形は上線つきの数字（結合文字 U+0305。`1̅` は −1）。
- ASCII では負の桁の前に `~`（5 進の `1~2` は 1×5−2=3）。3 進は Libra と同じ `#`（−1）も読める。
- 2 信号は `L:` と `R:` を付けて 2 本並べる（4 進 3 桁の 7 は `L:1~2~1 R:02~1`）。

## 二進の整数との違い（説明するときの注意）

- **語は固定幅で、範囲を超えると一周する。** `add`・`subtract` は桁上げ（−1・0・+1）を受け取り、桁上げを返す。桁上げが 0 でなければあふれ（`overflow`）。平衡 3 進 5 桁（±121）で 100+50 は −93 になり、桁上げ +1 を返す（−93 + 3⁵ = 150）。
- **符号のビットが無い。** 符号は、0 でないいちばん上の桁の符号。比較は上の桁から順に比べるだけ。
- **平衡の丸めは、下の桁を切るだけで最近接になる**（`round`）。Setun の利点の 1 つ。左寄せ・右寄せでは成り立たないので、`round` は 3・5・7 だけ。
- **除算の余りは最近接**（|余り| ≤ |除数|/2）。ちょうど半分のときは、商を 0 に近い方にする（余りの符号は割られる数と同じ）。`7 ÷ 2` は商 3・余り 1、`−7 ÷ 2` は商 −3・余り −1。除算は語を整数に直して行う（桁ごとの除算回路の再現ではない）。
- **乗算は 2 語ぶん返す。** `multiply(a, b)` は `{ low, high }` で、a×b = high×bⁿ + low。
- **4・6 進の論理は持たない。** 論理が要るときは、符号なしの桁（0〜b−1）に直して兄弟パッケージに渡す（下記）。

## 演算の一覧

| まとまり | 関数 | 基数 |
| --- | --- | --- |
| 語 | `word` `toInteger` `fromDigits` `format` `parse` `digitRange` `range` | 3〜7 |
| 符号なしの桁 | `toUnsigned` `fromUnsigned` `digitwise` | 3〜7 |
| 算術 | `add` `subtract`（結果は `{ word, carry, overflow }`） `negate` `compare` `sign` `shift` `toForm` | 3〜7 |
| 算術 | `multiply`（`{ low, high }`） `round` | 3・5・7 |
| 1 桁の論理 | `and`（小） `or`（大） `not`（反転。`negate` と同じ） | 3・5・7 |
| 除算 | `divide`（`{ quotient, remainder }`） | 3〜7 |
| 2 信号 | `dual` `dualRange` `dualCheck` `dualToInteger` `dualNegate` `dualAdd` `dualSubtract` `dualCompare` `dualDivide` `formatDual` `parseDual` | 4・6 |
| RAID 4/5 風 | `parity` `checkParity` `recover` `parityIndex` | 3〜7 |
| RAID 6 風 | `parityQ`、`recover`（P と Q で 2 列まで） | 3・5・7 |

- `and`・`or`・`not` は桁ごとの小さい方・大きい方・符号反転で、Libra の AND・OR・NOT と同じ。
- `parity`（P）は、列の桁ごとの和を基数で割った余り。`parityQ`（Q）は、列 k に係数 k+1 を掛けた和の余り。Q は素数の基数（3・5・7）だけで、データ列は b−1 本まで（3 進は 2 本、5 進は 4 本、7 進は 6 本）。
- `recover` は、失われた列（`null`）を埋めて返す。P だけなら 1 列、P と Q があれば 2 列まで。Q を渡すときは、P だけで足りる場合でも `parityQ` と同じ条件（3・5・7 進、列は b−1 本まで）を確かめる。JavaScript では `undefined` と配列の穴（`[a, , c]`）も失われた列として扱う。
- 2 信号の加減算は信号ごとに行う。片方だけが範囲を超えると 2 本が食い違い、`dualCheck` が偽になる。

## 兄弟パッケージとのつなぎ方

`toUnsigned` は桁を 0〜b−1 に直す。平衡は u = d + (b−1)/2、左寄せは u = d + b/2、右寄せは u = d + b/2 − 1。

| 基数 | 渡す先 | 並び |
| --- | --- | --- |
| 3 | trit-logic | `false` 0・`null` 1・`true` 2 |
| 4 | quadit-logic | W 0・X 1・Y 2・Z 3 |
| 5 | quint-logic | 0〜4 |
| 6 | sext-logic | 0〜5 |
| 7 | sept-logic | 0〜6 |

- **つなぐのは並びの番号だけで、値の意味は重ねない。** trit-logic の `null` は平衡三進数の `0` ではない。「並びの 1 番に当てる」とだけ言う。
- 3・5 進の `and`・`or`・`not` は、兄弟の `and`・`or`・`not`（quint は `min`・`max`・`mirror`）を `digitwise` で当てた結果と同じ（テストで照合済み）。
- 4 進の符号反転は、符号なしの桁では quadit-logic の `not`（3−u）になる。
- このパッケージは兄弟を読み込まない。兄弟の関数は、使う側が `digitwise(fn, a, b)` に渡す。

### 符号なしの整数を固定値で割るとき

「積の下位桁から余り」と聞かれたら、[2〜7 進の比較](https://github.com/radiann-kswg/bit-logic-cheatsheat/blob/main/docs/radix.md)と、該当する兄弟の `cheatsheat/README.md` 第 1 節を参照する。例えば[三進の教材](https://github.com/radiann-kswg/trit-logic/tree/main/cheatsheat)は trit-logic 直下で `node cheatsheat/examples/demo.mjs` を実行する。

この教材は `0 ≤ r < d` となる余りを求める。例えば 8 ÷ 3 は商 2・余り 2。こちらの `divide`・`dualDivide` は最近接の商 3・余り −1 を返す。

## 式を評価するとき

手計算せず、同梱スクリプトで評価してから答える（ライブラリ本体の関数を使うので、パッケージと同じ結果になる）。Node.js 18 以上が必要。

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" <基数> "<式>" [name=値 ...] [--width N] [--json]
```

- 基数: `3`〜`7`。3・5・7 は平衡の語、4・6 は 2 信号の語で計算する。語の桁数は `--width`（既定は 6）。
- 値: 十進の整数（`17`、`-5`）か、桁の並び。桁の並びは形の頭文字を付けて `B:1~101`（3・5・7）、`L:1~2~1`・`R:02~1`（4・6）と書く。`"L:1~2~1 R:020"` のように 2 本とも書くと、食い違った 2 信号も作れる。
- 中置演算子: `*` `/` `%`（余り）、`+` `-`、`<<` `>>`（桁のシフト）、`&`（小）、`|`（大）、単項の `-`、括弧。先に計算する順に 単項 `-`、`* / %`、`+ -`、`<< >>`、`&`、`|`。
- 関数: `add` `subtract` `multiply` `divide` `remainder` `negate` `compare` `sign` `and` `or` `not` `round(a, 桁数)` `shift(a, 桁数)` `parity(a, b, …)` `parityQ(a, b, …)`（大文字小文字を区別しない）。日本語の別名は `和` `差` `積` `商` `余り` `反数` `比較` `符号` `小` `大` `反転` `丸め` `シフト`。
- 4・6 進で使えるのは `add` `subtract` `negate` `divide` `remainder` `compare` `sign` だけ。
- 結果は `十進  ASCII の桁  上線つきの桁` の順に出す。あふれたときは `(overflow: carry +1)`、積が 1 語に収まらなかったときは `(overflow: high …)` が付く。途中で 2 回あふれたときに出るのは、最後の桁上げ。`compare`・`sign` の結果は `-1`・`0`・`+1`。
- 値を与えなかった変数は、語の範囲を総当たりして Markdown の表を出す（343 行まで）。1 桁の加算表は `--width 1` で出す。表では、値の決まらない行（0 での割り算など）は `—`。
- `--json` を付けると `{ base, width, expression, assigned, variables, rows }` を出す。`rows` の各行は `inputs`・`result`・`word`・`overline`・`unsigned`・`overflow`・`carry`（4・6 進は `check` も）。
- `name=値` の値は、変数を含まない式（`a=17`、`a=B:1~101`、`a=2 * 3`）。`round`・`shift`・`<<`・`>>` の桁数には、変数や式も書ける（`shift(1, n)` に `n=1`）。
- 安全な整数に入らない幅の語は、桁はそのまま出し、十進の数を `?`（`--json` は `result: null`）にする。
- `--json` の `assigned` と各行の `inputs` では、代入値を安全な整数なら数値、それ以外なら `B:…` または `L:… R:…` の桁表記の文字列で返す。
- 構文エラー、範囲に入らない値、0 での割り算、変数の残る代入（`x=y`）、長すぎる式や括弧の深すぎる式は終了コード 2。

例:

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 3 "100"                # => 100  011~101  0111̅01
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 3 "100 + 50" --width 5  # => -93  ~10~1~10  1̅01̅1̅0  (overflow: carry +1)
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 3 "a + b" --width 1     # 1 桁の加算表（桁上げつき）
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 5 "B:1~2 * 6"           # => 18  0001~1~2  00011̅2̅
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 7 "100 % 7"             # => 2  000002  000002
node "${CLAUDE_PLUGIN_ROOT}/skills/balanced-radix/scripts/balanced-radix-eval.mjs" 4 "7" --width 3         # => 7  L:1~2~1 R:02~1  L:12̅1̅ R:021̅
```

`/balanced-radix:balanced-radix 3 100 + 50` のように、スキル呼び出しの引数（ARGUMENTS）として基数・式・代入が渡された場合は、それをそのままこのスクリプトに渡して評価し、結果を示す。

## コードを書くとき

### Python

Python 3.10 以上。リポジトリ直下で `python -m pip install .`。関数は snake_case（toInteger → to_integer）。予約語には `_` を付ける。語の `digits` は下位桁からのタプルです。整数変換は Python の任意精度 `int` を使い、指定幅を超える値からは語を作れません。

```python
import balanced_radix as R

s = R.add(R.word(3, 5, 100), R.word(3, 5, 50))
assert (R.to_integer(s.word), s.carry, s.overflow) == (-93, 1, True)
```

### JavaScript（ES modules）

```sh
npm install git+https://github.com/radiann-kswg/balanced-radix.git#v0.2.0
```

```js
import { word, toInteger, format, add, negate, divide, dual, formatDual, dualCheck } from '@radiann-kswg/balanced-radix';
const a = word(3, 5, 100);               // 平衡 3 進 5 桁の 100
format(a, true);                         // '11~101'（format(a) は上線つき）
toInteger(negate(a));                    // -100
const sum = add(a, word(3, 5, 50));      // { word, carry, overflow }
toInteger(sum.word);                     // -93（150 は範囲 ±121 の外なので一周）
sum.carry;                               // 1
toInteger(divide(a, word(3, 5, 7)).remainder);   // 2
const d = dual(4, 3, 7);                 // 4 進 3 桁の 2 信号 { left, right }
formatDual(d, true);                     // 'L:1~2~1 R:02~1'
dualCheck(d);                            // true
```

- 語は `{ base, form, digits }` の凍結されたオブジェクト。`form` は `BALANCED`・`LEFT`・`RIGHT`。4・6 進の `word` は形を渡す（`word(4, 3, 7, LEFT)`）。2 信号の語は `{ left, right }`。
- 整数は JavaScript の安全な整数の範囲。語そのものは桁の配列なので、幅に上限は無い（`toInteger` が範囲を超えるとき、`range`・`dualRange` の端点が範囲を超えるときは `RangeError`）。桁の配列は、穴の無い整数の配列で渡す。
- 範囲に入らない値、基数や形の違う語どうしの演算、0 での割り算などは `RangeError`。

### C#（Unity / .NET 共通）

Unity と素の .NET は同じソース `unity/Runtime/BalancedRadix.cs` を使う。名前空間は `RadianN.Arithmetic`。

```csharp
using RadianN.Arithmetic;

RadixWord a = BalancedRadix.Word(3, 5, 100);
WordSum sum = a.Add(BalancedRadix.Word(3, 5, 50));   // sum.Word.ToInteger() は -93、sum.Carry は 1、sum.Overflow は true
long r = a.Divide(BalancedRadix.Word(3, 5, 7)).Remainder.ToInteger();   // 2
DualWord d = BalancedRadix.Dual(4, 3, 7);            // d.ToString() は "L:1~2~1 R:02~1"
```

- 型は `RadixWord`（変更できない語。`Base`・`Form`・`Width`・`word[i]`）、`DualWord`（`Left`・`Right`）、`DigitForm`（`Balanced`・`Left`・`Right`）。結果の型は `WordSum`（`Word`・`Carry`・`Overflow`）、`WordProduct`（`Low`・`High`）、`WordQuotient`（`Quotient`・`Remainder`）、`DualSum`（`Word`・`CarryLeft`・`CarryRight`・`Overflow`）、`DualQuotient`。
- メソッドは `BalancedRadix` の静的メソッドで、JavaScript の関数名の先頭を大文字にしたもの。語を受け取るものは拡張メソッドとしても書ける（`a.Add(b)`）。
- 整数は `long`。`ToString()` は ASCII の桁（`~`）、`Format()` は上線つき。
- 範囲や形の誤りは `ArgumentException`（`ArgumentOutOfRangeException` を含む）、読めない文字は `FormatException`、0 での割り算は `DivideByZeroException`、`long` に入らないときは `OverflowException`。
- 名前空間は兄弟（`RadianN.Logic`）と分けてあるので併用できる。

導入方法:

- **Unity**: Package Manager の **Install package from git URL** に `https://github.com/radiann-kswg/balanced-radix.git?path=/unity#v0.2.0` を入力する。アセンブリ定義は `RadianN.BalancedRadix`（`noEngineReferences: true`）。
- **.NET（C#）**: `dotnet/RadianN.BalancedRadix.csproj`（.NET Standard 2.0、PackageId `RadianN.BalancedRadix`）を使う。リポジトリを手元に置いて `ProjectReference` で参照するか、`dotnet pack dotnet -c Release -o artifacts` で作った `.nupkg` をローカルソースとして `dotnet add package RadianN.BalancedRadix --source ./artifacts` で追加する。nuget.org への公開は、所有者が行うまでは前提にしない。

## 先行事例（確かめた範囲）

- **Libra the Processor**（きっちー電子）: 値は −1・0・+1、AND＝min、OR＝max、NOT＝符号反転、語は 5 トリット。このパッケージの 3 進の `and`・`or`・`not` と 5 桁の語が対応する。
- **Setun**（Brusentsov ら）: 桁は {−1, 0, 1}。補数が要らないこと、符号が 3 値であること、下の桁を切るだけで最適な丸めになることを利点に挙げている。
- 平衡 n 進は奇数の基数で定義される（OEIS Wiki）。偶数の基数の「左寄せ・右寄せの 2 信号」はこのパッケージの取り決めで、一般論としては確かめていない。出典は `docs/REQUIREMENTS.md` 8 節。

## テスト

Python はリポジトリ直下で `python -m unittest discover -s tests`。

リポジトリのルートで `npm test`。Windows では `powershell -NoProfile -File tests/Test-BalancedRadix.ps1` で、JavaScript の結果（`tests/vectors.txt`）を C# の実装で 1 件ずつ確かめられる。
