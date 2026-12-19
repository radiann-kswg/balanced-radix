# Balanced Radix

**平衡 3・5・7 進と、2 本の信号で持つ 4・6 進で、桁数の決まった数（語）の加減乗除・桁上げ・あふれ・丸めを計算する、依存ライブラリなしの算術パッケージです。**

JavaScript・Python・Unity C#・.NET C#・Claude Code プラグインで使えます。三値論理の [trit-logic](https://github.com/radiann-kswg/trit-logic)、四値論理の [quadit-logic](https://github.com/radiann-kswg/quadit-logic)、五値論理の [quint-logic](https://github.com/radiann-kswg/quint-logic)、六値論理の [sext-logic](https://github.com/radiann-kswg/sext-logic)、七値論理の [sept-logic](https://github.com/radiann-kswg/sept-logic) の兄弟パッケージです。兄弟が 1 つの値の論理を扱うのに対して、こちらは複数桁の数の算術を扱います。自作 CPU の ALU の参照モデルとして使うことを、主な目的にしています。

## 基数と桁

| 基数 | 形 | 桁 | 3 桁の語の範囲 |
| --- | --- | --- | --- |
| 3 | 平衡 | 1̅ 0 1 | −13〜13 |
| 5 | 平衡 | 2̅ 1̅ 0 1 2 | −62〜62 |
| 7 | 平衡 | 3̅ 2̅ 1̅ 0 1 2 3 | −171〜171 |
| 4 | 左寄せ（L） | 2̅ 1̅ 0 1 | −42〜21 |
| 4 | 右寄せ（R） | 1̅ 0 1 2 | −21〜42 |
| 6 | 左寄せ（L） | 3̅ 2̅ 1̅ 0 1 2 | −129〜86 |
| 6 | 右寄せ（R） | 2̅ 1̅ 0 1 2 3 | −86〜129 |

![基数ごとの桁の集合を、0 の位置をそろえて並べた図。3・5・7 進は 0 の左右が同じ個数。4・6 進は、負の側が 1 つ多い左寄せと、正の側が 1 つ多い右寄せの 2 通り。右の列は符号なしの桁への直し方](docs/design/images/digits.png)

- 上線つきの数字は負の桁です（`1̅` は −1）。ASCII では前に `~` を付けて `~1` と書きます。
- 3・5・7 進は、0 を真ん中にした桁で書く平衡 n 進です。符号のための桁が無く、符号反転は桁ごとに符号を変えるだけです。
- 4・6 進は、0 を真ん中にできません。そこで同じ数を、左寄せと右寄せの 2 本の信号で持ちます。2 本を照合すると、片方の 1 桁の誤りが見つかります。
- 数は、桁数の決まった「語」で持ちます。範囲を超えると一周し、超えた向きを桁上げで返します。

## まず試す

[Python](#python) はリポジトリ直下で `python -m pip install .` を実行し、`import balanced_radix` で使えます。

```sh
npm install git+https://github.com/radiann-kswg/balanced-radix.git#v0.2.0
```

```js
import { word, toInteger, format, add, negate, divide, dual, formatDual } from '@radiann-kswg/balanced-radix';
const a = word(3, 5, 100);                       // 平衡 3 進 5 桁の 100
format(a, true);                                 // '11~101'（format(a) は上線つき）
toInteger(negate(a));                            // -100: 桁ごとに符号を変える
const sum = add(a, word(3, 5, 50));              // 150 は範囲（±121）の外
toInteger(sum.word);                             // -93: 一周した語
sum.carry;                                       // 1: 桁上げ（−93 + 3⁵ = 150）
toInteger(divide(a, word(3, 5, 7)).remainder);   // 2: 100 = 14 × 7 + 2
formatDual(dual(4, 3, 7), true);                 // 'L:1~2~1 R:02~1': 4 進は 2 本の信号
```

Unity C#・.NET・Claude Code プラグインでの入れ方は、下の「使い方」にあります。

## 演算の早見表

| まとまり | 基数 | 演算 |
| --- | --- | --- |
| 語を作る・読む | 3〜7 | `word`・`toInteger`・`fromDigits`・`format`・`parse`・`range`・`digitRange` |
| 算術 | 3〜7 | `add`・`subtract`・`negate`・`compare`・`sign`・`shift`・`toForm` |
| 算術 | 3・5・7 | `multiply`・`round` |
| 除算 | 3〜7 | `divide`（余りは最近接） |
| 2 本の信号 | 4・6 | `dual`・`dualCheck`・`dualNegate`・`dualAdd`・`dualSubtract`・`dualCompare`・`dualDivide` |
| 1 桁の論理 | 3・5・7 | `and`（小）・`or`（大）・`not`（反転） |
| 兄弟へのつなぎ | 3〜7 | `toUnsigned`・`fromUnsigned`・`digitwise` |
| RAID 風のデータ保守 | 3〜7 | `parity`・`checkParity`・`recover`・`parityIndex`、3・5・7 は `parityQ` も |

![平衡 3 進 5 桁の語。100 の桁と重み、3 通りの書き方、語の範囲。下は 100 + 50 が範囲を超えて、語が −93、桁上げが +1 になる様子](docs/design/images/word.png)

主役は算術です。1 桁の論理は 3・5・7 進の小・大・反転だけを持ち、4・6 進の論理は兄弟パッケージに任せます。

1 つずつの内容は下の「演算の一覧」、すべての表と出典は [docs/OPERATIONS.md](docs/OPERATIONS.md) にあります。

## 詳しく

見出しを押すと開きます。

<details>
<summary><b>語と表記</b>　語の作り方、桁の書き方、言語ごとの型、エラー</summary>

![語の中身と書き方。平衡 3 進 5 桁の 100 の桁を、書く順・digits の番号・重みで並べた図。4 進の 7 の左寄せと右寄せ。上線つき・ASCII・Libra の #・2 信号の 4 通りの書き方](docs/design/images/layout.png)

#### 語

語は、基数・形・桁の並びの 3 つで決まります。桁数（幅）は作るときに決め、演算で変わりません。

| | 語 | 2 信号の語 | 形 |
| --- | --- | --- | --- |
| JavaScript | `{ base, form, digits }`（凍結されたオブジェクト） | `{ left, right }` | `BALANCED`・`LEFT`・`RIGHT` |
| C# | `RadixWord`（`Base`・`Form`・`Width`・`word[i]`） | `DualWord`（`Left`・`Right`） | `DigitForm.Balanced`・`Left`・`Right` |

- 桁は下から数えます。`digits[0]`（C# は `word[0]`）がいちばん下の桁です。文字にするときだけ、上の桁から書きます。
- 3・5・7 進では、形を省けます。4・6 進の語は、形を渡して作ります。

```js
import { LEFT, RIGHT, word, fromDigits, toInteger, range, digitRange } from '@radiann-kswg/balanced-radix';
word(3, 5, 100).digits.join(' ');            // '1 0 -1 1 1': 下の桁から
toInteger(fromDigits(5, [-2, 1]));           // 3: 1 × 5 − 2
range(3, 5)[1];                              // 121: 平衡 3 進 5 桁の上限
range(4, 3, LEFT)[0];                        // -42
digitRange(6, RIGHT)[1];                     // 3
toInteger(word(4, 3, 7, RIGHT));             // 7
```

#### 桁の書き方

| 書き方 | 例（平衡 3 進の 100） | 出力 | 入力 |
| --- | --- | --- | --- |
| 上線つき（結合文字 U+0305） | `111̅01` | `format(w)`、C# は `w.Format()` | 読める |
| ASCII（負の桁の前に `~`） | `11~101` | `format(w, true)`、C# は `w.ToString()` | 読める |
| Libra の `#`（−1。3 進だけ） | `11#01` | — | 読める |
| 2 信号（`L:` と `R:`） | `L:1~2~1 R:02~1`（4 進の 7） | `formatDual`、C# は `d.ToString()` | `parseDual` |

```js
import { parse, parseDual, format, toInteger, dualToInteger } from '@radiann-kswg/balanced-radix';
toInteger(parse(3, '11~101'));                    // 100
toInteger(parse(3, '11#01'));                     // 100
toInteger(parse(5, '1~2'));                       // 3
format(parse(3, '11~101')) === '111̅01';           // true
dualToInteger(parseDual(4, 'L:1~2~1 R:02~1'));    // 7
```

#### エラー

| 場合 | JavaScript | C# | 式評価 |
| --- | --- | --- | --- |
| 3〜7 以外の基数、基数に合わない形 | `RangeError` | `ArgumentException` | エラー |
| 語の範囲に入らない整数、桁の範囲に入らない桁 | `RangeError` | `ArgumentOutOfRangeException` | エラー |
| 基数・形・幅の違う語どうしの演算 | `RangeError` | `ArgumentException` | — |
| 読めない文字 | `RangeError` | `FormatException` | エラー |
| 0 での割り算 | `RangeError` | `DivideByZeroException` | エラー（表ではマスが「—」） |
| 整数に直せない幅の語（`toInteger`）、端点が整数に入らない幅（`range`・`dualRange`） | `RangeError`（安全な整数の外） | `OverflowException`（`long` の外） | 数が「?」 |

加算・減算が範囲を超えるのはエラーではありません。一周した語と桁上げを返します。

</details>

<details>
<summary><b>平衡三進の桁和と整数値</b>　符号付き桁和が 0 になる 7 通り</summary>

#### 同じ桁和でも、整数値はどう変わるか

上の桁から `(a, b, c)` と書きます。符号付き桁和は **a + b + c**、位取りで読んだ整数値は **9a + 3b + c** です。

| 平衡三進 | ASCII | (a, b, c) | 桁和 | 整数値 | 非ゼロ桁数 |
|---|---|---|---:|---:|---:|
| `000` | `000` | (0, 0, 0) | 0 | 0 | 0 |
| `101̅` | `10~1` | (+1, 0, −1) | 0 | 8 | 2 |

右から左へ 1 単位移すと、桁和の増減は +1 − 1 = 0 ですが、整数値は 9 − 1 = 8 増えます。これは下図の 4 番と 7 番を比べた例です。配分の変更と、数値演算の桁上げ・正規化は区別します。

```js
import { fromDigits, format, toInteger, toUnsigned } from '@radiann-kswg/balanced-radix';
const eight = fromDigits(3, [-1, 0, 1]);  // 配列は下の桁から
format(eight);                           // '101̅'
format(eight, true);                     // '10~1'
toInteger(eight);                        // 8
toUnsigned(eight).reverse().join('');    // '210' 上の桁から表示
```

#### 1 単位ずつ移す順

各桁は −1・0・+1 の 3 通りです。全 27 語のうち桁和が 0 になるのは、`000` と (−1, 0, +1) の並べ替え 6 通りです。各桁に 1 を足すと通常三進の桁和 **3** に対応します。移動前後の両方に 1 を足すので、各桁の差は変わりません。

![各桁に 1 を足した反射順は 012、021、120、111、102、201、210。対応する平衡三進の整数値は −8、−6、2、0、−2、6、8。4 番と 7 番では桁和が同じでも整数値が 8 違う](docs/design/images/signed_sum.png)

通常三進で先頭桁を 0、1、2 の順に置き、残りの桁を再帰的に並べます。先頭桁が 1 のときだけ残りの並びを逆にします。この反射 Gray 順から桁和 3 の語を選び、各桁から 1 を引いて平衡三進に戻します。

- 先頭 `~101` から末尾 `10~1` までの 6 回は、毎回 1 桁が +1、別の 1 桁が −1 変わります。差の絶対値の和（L1 距離）は 2 です。
- **末尾で止めます。** `10~1 → ~101` の差は上から (−2, 0, +2) で L1 は 4 です。別の順での周回や、偶数基数の桁の範囲はこの例からは判断できません。

リポジトリ直下で `node docs/examples/signed-sum.mjs` を実行すると、[独立した検証例](docs/examples/signed-sum.mjs)が符号付きの全 27 語を直接調べた結果と照合し、7 語と各移動の差を表示します。

[Vajnovszki・Vernay の命題 1(ii) と定理 1](https://v.vincent.u-bourgogne.fr/0ABS/0ART/bound_comp_rev2.pdf#page=5) の固定和での 2 桁の変化を利用しています。平衡三進への移し方と 3 桁の数値は[この教材の例](https://github.com/radiann-kswg/balanced-radix/issues/1)です。

</details>

<details>
<summary><b>桁上げとあふれ</b>　<code>add</code>・<code>subtract</code> と、語をつなぐ方法</summary>

![3 進と 5 進の、1 桁の加算表（桁上げつき）と乗算表](docs/design/images/tables.png)

`add(a, b, carry)` は a + b + carry、`subtract(a, b, carry)` は a − b + carry です。

| | 入力の桁上げ | 結果 |
| --- | --- | --- |
| JavaScript | 3 つ目の引数。−1・0・+1（省くと 0） | `{ word, carry, overflow }` |
| C# | 同じ | `WordSum`（`Word`・`Carry`・`Overflow`） |

- 結果が語の範囲を超えると、bⁿ だけ一周した語を返します。超えた向きが `carry`（−1・0・+1）で、`overflow` は `carry` が 0 でないことと同じです。
- どの基数と形でも、`語の値 + carry × bⁿ` が正しい答えです。
- 語をつなぐときは、下の語が返した `carry` を、上の語の同じ演算に渡します。減算も同じ向きで、「借り」に読み替える必要はありません。

```js
import { word, toInteger, add, subtract } from '@radiann-kswg/balanced-radix';
const low = add(word(3, 2, 4), word(3, 2, 3));     // 2 桁（±4）で 4 + 3
toInteger(low.word);                               // -2: 7 − 9
low.carry;                                         // 1
const high = add(word(3, 2, 1), word(3, 2, 0), low.carry);   // 上の語へ桁上げを渡す
toInteger(high.word) * 9 + toInteger(low.word);    // 16: (1 × 9 + 4) + 3
subtract(word(3, 2, -4), word(3, 2, 1)).carry;     // -1: −5 は下へはみ出す
add(word(5, 3, 62), word(5, 3, 0)).overflow;       // false
```

</details>

<details>
<summary><b>符号反転・比較・シフト・丸め</b>　補数も符号の桁も要らない</summary>

![符号反転は桁ごとに符号を変える、比較と符号は上の桁から見る、シフトは基数を掛ける・割る、丸めは下の桁を 0 にするだけ、の 4 つを桁のマスで示した図](docs/design/images/sign_shift.png)

| 演算 | 決まり | 基数 |
| --- | --- | --- |
| `negate(w)` | すべての桁の符号を変える。左寄せの語は右寄せに、右寄せの語は左寄せになる | 3〜7 |
| `compare(a, b)` | 上の桁から順に比べる。−1・0・+1 | 3〜7 |
| `sign(w)` | 0 でないいちばん上の桁の符号。−1・0・+1 | 3〜7 |
| `shift(w, places)` | 桁を上へ（負なら下へ）ずらす。空いた桁は 0、はみ出した桁は捨てる | 3〜7 |
| `round(w, places)` | 下の桁を 0 にする。平衡では、これがいちばん近い丸めになる | 3・5・7 |
| `toForm(w, form)` | 同じ数を、もう一方の形の桁で書き直す。入らなければ桁上げが出る | 4・6 |

```js
import { LEFT, RIGHT, word, toInteger, negate, compare, sign, shift, round, toForm } from '@radiann-kswg/balanced-radix';
negate(word(4, 3, 7, LEFT)).form;                   // 'right': 左寄せの反転は右寄せ
toInteger(negate(word(4, 3, 7, LEFT)));             // -7
toInteger(toForm(word(4, 3, 7, LEFT), RIGHT).word); // 7
compare(word(5, 3, -8), word(5, 3, 3));             // -1
sign(word(7, 4, -100));                             // -1
toInteger(shift(word(3, 5, 17), 1));                // 51: 3 倍
toInteger(shift(word(3, 5, 17), -1));               // 6: 17 ÷ 3 のいちばん近い整数
toInteger(round(word(5, 3, 38), 1));                // 40: 5 の倍数へ
toInteger(round(word(5, 3, 37), 1));                // 35
```

下の桁を切るだけでいちばん近い丸めになるのは、平衡 n 進の性質です（Setun の設計者が利点に挙げています）。左寄せ・右寄せでは成り立たないので、`round` は 3・5・7 進だけにあります。

</details>

<details>
<summary><b>乗算と除算</b>　2 語ぶんの積、最近接の余り</summary>

![平衡 3 進 5 桁の 100 × 50 が、上の語 21 と下の語 −103 の 2 語になる筆算。8 ÷ 3 の商が 3、余りが −1 になる数直線と、3 で割ったときの商と余りの表](docs/design/images/mul_div.png)

| 演算 | 結果 | 基数 |
| --- | --- | --- |
| `multiply(a, b)` | `{ low, high }`（C# は `WordProduct`）。a × b = high × bⁿ + low | 3・5・7 |
| `divide(a, b)` | `{ quotient, remainder }`（C# は `WordQuotient`）。a = 商 × b + 余り | 3〜7 |

- 余りは最近接です。|余り| ≤ |除数|/2 になるように商を選びます。
- ちょうど半分のときは、商を 0 に近い方にします。余りの符号は、割られる数と同じになります。
- 除算は、語を整数に直して行います。桁ごとに商を決める除算回路の再現ではありません。

```js
import { word, toInteger, multiply, divide } from '@radiann-kswg/balanced-radix';
const p = multiply(word(3, 5, 100), word(3, 5, 50));   // 5000 は 1 語（±121）に入らない
toInteger(p.high) * 243 + toInteger(p.low);            // 5000
toInteger(p.high);                                     // 21
toInteger(divide(word(3, 5, 100), word(3, 5, 7)).quotient);    // 14
toInteger(divide(word(3, 5, 8), word(3, 5, 3)).quotient);      // 3: 8 = 3 × 3 − 1
toInteger(divide(word(3, 5, 8), word(3, 5, 3)).remainder);     // -1
toInteger(divide(word(3, 5, 7), word(3, 5, 2)).quotient);      // 3: ちょうど半分は 0 に近い商
toInteger(divide(word(3, 5, -7), word(3, 5, 2)).remainder);    // -1
```

</details>

<details>
<summary><b>2 本の信号（4・6 進）</b>　左寄せと右寄せ、照合、符号反転</summary>

![4 進 3 桁の 7 を、左寄せと右寄せの 2 本の信号で持つ図。照合、入れ替えて桁を反転する符号反転、片方の 1 桁の誤りが照合で見つかること、片方だけがあふれる加算](docs/design/images/dual.png)

偶数の基数では、桁の集合を 0 の左右で同じ個数にできません。そこで同じ数を、負の側が 1 つ多い左寄せ（L）と、正の側が 1 つ多い右寄せ（R）の 2 本で持ちます。

| 演算 | 決まり |
| --- | --- |
| `dual(base, width, value)` | 2 信号の語を作る。両方で表せる範囲は `dualRange`（4 進 3 桁は ±21） |
| `dualCheck(d)` | 照合。2 本が同じ数なら真 |
| `dualNegate(d)` | 2 本を入れ替えて、桁を反転する |
| `dualAdd`・`dualSubtract` | 信号ごとに計算する。桁上げも信号ごと |
| `dualCompare`・`dualDivide` | 照合の合う語だけを受け取る |

- 左寄せの N の桁を反転すると、右寄せの −N になります。符号反転が「入れ替えて反転」で済むのは、このためです。
- 片方の信号の 1 桁の誤りは、照合で必ず見つかります。両方の信号の同じ桁が同じ向きにずれた誤りは、見つかりません（4 進 3 桁の総当たりで確かめています）。
- 2 本の範囲は違うので、加算で片方だけがあふれることがあります。そのときは 2 本が食い違い、照合が合わなくなります。

```js
import { dual, dualRange, dualCheck, dualToInteger, dualNegate, dualAdd, formatDual } from '@radiann-kswg/balanced-radix';
const d = dual(4, 3, 7);
formatDual(d, true);                             // 'L:1~2~1 R:02~1'
dualRange(4, 3)[1];                              // 21
formatDual(dualNegate(d), true);                 // 'L:0~21 R:~121'
dualToInteger(dualAdd(d, dual(4, 3, 9)).word);   // 16
dualCheck(dualAdd(dual(4, 3, 17), dual(4, 3, 17)).word);   // false: 34 は左寄せ（上限 21）からあふれる
dualAdd(dual(4, 3, 17), dual(4, 3, 17)).carry.left;        // 1
```

</details>

<details>
<summary><b>1 桁の論理と兄弟パッケージ</b>　小・大・反転、符号なしの桁</summary>

![3 進 3 桁の and・or・not を桁ごとの小・大・反転で示した図と、3・5・4 進の桁を符号なしの桁に直して trit-logic・quint-logic・quadit-logic の並びへ渡す対応表](docs/design/images/digit_logic.png)

3・5・7 進には、桁ごとの論理が 3 つあります。Libra の AND・OR・NOT と同じ決まりです。

| 演算 | 決まり |
| --- | --- |
| `and(a, b)` | 桁ごとの小さい方 |
| `or(a, b)` | 桁ごとの大きい方 |
| `not(w)` | 桁ごとの符号反転（`negate` と同じ結果） |

ほかの論理は、桁を符号なし（0〜b−1）に直して、兄弟パッケージに渡します。

| 基数 | 符号なしの桁 u | 渡す先 | 並び（0 から） |
| --- | --- | --- | --- |
| 3 | d + 1 | trit-logic | `false`・`null`・`true` |
| 5 | d + 2 | quint-logic | 0〜4 |
| 7 | d + 3 | — | 0〜6 |
| 4 | 左寄せは d + 2、右寄せは d + 1 | quadit-logic | W・X・Y・Z |
| 6 | 左寄せは d + 3、右寄せは d + 2 | —（変換だけ） | 0〜5 |

- つなぐのは並びの番号だけで、値の意味は重ねません。trit-logic の `null` は「並びの 1 番」に当たるだけで、平衡三進数の 0 と同じものではありません。
- `digitwise(fn, a, b)` は、符号なしの桁ごとに関数を当てます。兄弟の関数は、使う側が渡します。このパッケージは兄弟を読み込みません。
- 3・5 進の `and`・`or`・`not` は、兄弟の `and`・`or`・`not`（quint-logic は `min`・`max`・`mirror`）を当てた結果と同じです。サブモジュール `trit/`・`quadit/`・`quint/` を使って、テストで照合しています。

```js
import { word, toInteger, and, or, not, toUnsigned, digitwise } from '@radiann-kswg/balanced-radix';
toInteger(and(word(3, 3, 5), word(3, 3, -5)));       // -13: 11̅1̅ と 1̅11 の桁ごとの小さい方は 1̅1̅1̅
toInteger(or(word(3, 3, 5), word(3, 3, -5)));        // 13: 大きい方は 111
toInteger(not(word(5, 3, 38)));                      // -38
toUnsigned(word(3, 3, 5)).join('');                  // '002': 下の桁から 1̅・1̅・1 が 0・0・2
toInteger(digitwise(Math.min, word(3, 3, 5), word(3, 3, -5)));   // -13: and と同じ
```

</details>

<details>
<summary><b>RAID 風のデータ保守</b>　パリティ P・Q と、失われた列の復元</summary>

![5 進 3 桁の 4 列から P と Q を作り、失われた 2 列を復元する図。下は RAID 5 風に、段ごとにパリティの列を回す様子](docs/design/images/raid.png)

同じ基数・形・幅の語を「列」として並べ、パリティの語を足して、失われた列を復元します。

| 演算 | 決まり | 基数 |
| --- | --- | --- |
| `parity(columns)` | P。列の桁ごとの和を基数で割った余り（桁上げなし） | 3〜7 |
| `parityQ(columns)` | Q。列 k に係数 k+1 を掛けた和の余り。列は b−1 本まで | 3・5・7 |
| `checkParity(columns, p, q)` | 列から作り直した P（と Q）が同じか。Q を渡した場合は先に基数と列数の条件を確認する | 3〜7 |
| `recover(columns, p, q)` | 失われた列（`null`・`undefined`・配列の穴）を埋める。P だけなら 1 列、P と Q で 2 列。Q を渡すときは `parityQ` と同じ条件（3・5・7 進、列は b−1 本まで） | 3〜7 |
| `parityIndex(stripe, columns)` | RAID 5 風のパリティ列の番号。段ごとに最後の列から前へ回す | — |

```js
import { word, toInteger, parity, parityQ, checkParity, recover, parityIndex } from '@radiann-kswg/balanced-radix';
const columns = [38, -17, 5, 60].map(n => word(5, 3, n));
const p = parity(columns), q = parityQ(columns);
checkParity(columns, p, q);                                               // true
toInteger(recover([columns[0], null, columns[2], columns[3]], p)[1]);     // -17: P だけで 1 列
toInteger(recover([columns[0], null, columns[2], null], p, q)[3]);        // 60: P と Q で 2 列
parityIndex(0, 4);                                                        // 3
parityIndex(1, 4);                                                        // 2
```

Q は、係数どうしの差に逆数が要るので、素数の基数（3・5・7）だけにあります。データ列は、3 進で 2 本、5 進で 4 本、7 進で 6 本までです。

</details>

<details>
<summary><b>先行事例との対応</b>　Libra、Setun</summary>

![Libra the Processor、Setun、OEIS Wiki について、確かめたことと、このパッケージで当たるものを並べた図](docs/design/images/prior.png)

確かめた範囲だけを書いています。出典は [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) の 8 節です。

| 先行事例 | 確かめたこと | このパッケージで当たるもの |
| --- | --- | --- |
| Libra the Processor（きっちー電子） | 値は −1・0・+1。AND は min、OR は max、NOT は符号反転。語は 5 トリット。−1 を `#` と書く | 3 進・幅 5 の語、`and`・`or`・`not`、`parse` の `#` |
| Setun（Brusentsov ら） | 桁は {−1, 0, 1}。補数が要らない、符号が 3 値、下の桁を切るだけで最適な丸めになる | `negate`、`sign`・`compare`、`round` |
| OEIS Wiki | 平衡 n 進は奇数の基数で定義される | 3・5・7 進の桁 |

- Libra の命令セットや回路の動作は再現していません。
- 4・6 進の「左寄せ・右寄せの 2 本の信号」は、このパッケージの取り決めです。偶数の基数の符号付き桁の一般論は、確かめていません。

</details>

<details>
<summary><b>演算の一覧</b>　すべての演算と、言語ごとの書き方</summary>

| | 書き方 | 例 |
| --- | --- | --- |
| JavaScript | 関数 | `add(a, b)` |
| C# | `BalancedRadix` の静的メソッド。語を受け取るものは拡張メソッドでも書ける。名前は JavaScript の関数名の先頭を大文字にしたもの | `a.Add(b)`、`BalancedRadix.Word(3, 5, 100)` |
| 式評価 | 基数を先に渡して、関数、記号、日本語名 | `3 "add(a, b)"`、`3 "a + b"`、`3 "和(a, b)"` |

| JavaScript | 基数 | 内容 |
| --- | --- | --- |
| `digitRange(base, form)`・`range(base, width, form)` | 3〜7 | 桁の範囲・語の範囲 |
| `word(base, width, value, form)`・`toInteger(w)` | 3〜7 | 整数との変換 |
| `fromDigits(base, digits, form)` | 3〜7 | 桁の配列（下の桁から）から語を作る |
| `format(w, ascii)`・`parse(base, text, form)` | 3〜7 | 文字との変換 |
| `toUnsigned(w)`・`fromUnsigned(base, unsigned, form)`・`digitwise(fn, a, …)` | 3〜7 | 符号なしの桁との変換、桁ごとに関数を当てる |
| `add(a, b, carry)`・`subtract(a, b, carry)` | 3〜7 | 加算・減算。語と桁上げを返す |
| `negate(w)`・`toForm(w, form)` | 3〜7 | 符号反転、形の書き直し |
| `compare(a, b)`・`sign(w)` | 3〜7 | 比較と符号。−1・0・+1 |
| `shift(w, places)` | 3〜7 | 桁のシフト |
| `multiply(a, b)`・`round(w, places)` | 3・5・7 | 乗算（2 語ぶん）、丸め |
| `and(a, b)`・`or(a, b)`・`not(w)` | 3・5・7 | 桁ごとの小・大・反転 |
| `divide(a, b)` | 3〜7 | 商と最近接の余り |
| `dual(base, width, value)`・`dualRange(base, width)` | 4・6 | 2 信号の語、両方で表せる範囲 |
| `dualCheck(d)`・`dualToInteger(d)` | 4・6 | 照合、整数にする |
| `dualNegate(d)`・`dualAdd(a, b, carry)`・`dualSubtract(a, b, carry)` | 4・6 | 符号反転、信号ごとの加算・減算 |
| `dualCompare(a, b)`・`dualDivide(a, b)` | 4・6 | 比較、除算 |
| `formatDual(d, ascii)`・`parseDual(base, text)` | 4・6 | 文字との変換 |
| `parity(columns)`・`checkParity(columns, p, q)`・`recover(columns, p, q)` | 3〜7 | P、照合、復元 |
| `parityQ(columns)` | 3・5・7 | Q |
| `parityIndex(stripe, columns)` | — | パリティ列の番号 |

式評価だけで使える記号と日本語名は、次のとおりです。

| 記号（結び付きの強い順） | `-a` | `a * b`・`a / b`・`a % b` | `a + b`・`a - b` | `a << n`・`a >> n` | `a & b` | `a \| b` |
| --- | --- | --- | --- | --- | --- | --- |
| 演算 | `negate` | `multiply`・`divide` の商・余り | `add`・`subtract` | `shift` | `and` | `or` |

| 日本語名 | 演算 |
| --- | --- |
| 和・差・積・商・余り・反数 | `add`・`subtract`・`multiply`・`divide` の商・余り・`negate` |
| 比較・符号 | `compare`・`sign` |
| 小・大・反転 | `and`・`or`・`not` |
| 丸め・シフト | `round`・`shift` |

入れていないもの: 桁ごとに商を決める除算回路の再現、基数をまたぐ変換、4・6 進の論理・乗算・丸め、RAID 6 風の GF(pᵏ) への拡張。

</details>

<details>
<summary><b>使い方</b>　JavaScript／Python／Unity C#／.NET／Claude Code プラグイン</summary>

#### Python

Python 3.10 以上で、リポジトリ直下から `python -m pip install .` で導入します。[実装](python/balanced_radix.py)の実行には標準ライブラリだけを使います。

```python
import balanced_radix as R

s = R.add(R.word(3, 5, 100), R.word(3, 5, 50))
assert (R.to_integer(s.word), s.carry, s.overflow) == (-93, 1, True)
```

語の `digits` は下位桁からのタプルです。整数変換は Python の任意精度 `int` を使い、指定幅を超える値からは語を作れません。

| 項目 | Python での扱い |
| --- | --- |
| 論理演算の予約語 | `and_`・`or_`・`not_` |
| 関数名 | snake_case（`toInteger → to_integer`） |
| 整数以外（`bool` を含む） | `TypeError` |
| 範囲外の値 | `ValueError` |
| 0 での除算 | `ZeroDivisionError` |
| 2 信号の桁上げ入力 | `R.DualCarry(left=1, right=-1)` |
| 欠けた列 | `None` |

リポジトリ直下で `python -m unittest discover -s tests` を実行します。JavaScript・C# と共通の [照合データ](tests/vectors.txt) を使います。

#### JavaScript (ES modules)

```sh
npm install git+https://github.com/radiann-kswg/balanced-radix.git#v0.2.0
```

```js
import { word, toInteger, add, multiply, round } from '@radiann-kswg/balanced-radix';
toInteger(add(word(7, 4, 1000), word(7, 4, 200)).word);    // 1200
toInteger(multiply(word(5, 4, 12), word(5, 4, -9)).low);   // -108
toInteger(round(word(7, 4, 1000), 2));                     // 980: 49 の倍数へ
```

#### Unity C#

Package Manager の **Install package from git URL** に次を入力します（[Unity公式手順](https://docs.unity3d.com/jp/current/Manual/upm-git.html)）。

```text
https://github.com/radiann-kswg/balanced-radix.git?path=/unity#v0.2.0
```

```csharp
using RadianN.Arithmetic;

RadixWord a = BalancedRadix.Word(3, 5, 100);
WordSum sum = a.Add(BalancedRadix.Word(3, 5, 50));       // sum.Word.ToInteger() は -93、sum.Carry は 1
long r = a.Divide(BalancedRadix.Word(3, 5, 7)).Remainder.ToInteger();   // 2
DualWord d = BalancedRadix.Dual(4, 3, 7);                // d.ToString() は "L:1~2~1 R:02~1"
bool ok = d.DualCheck();                                 // true
```

名前空間は `RadianN.Arithmetic` です。兄弟パッケージの `RadianN.Logic` と分けてあるので、併用できます。整数は `long` で受け渡しします。

#### C# (.NET)

`dotnet/RadianN.BalancedRadix.csproj` は .NET Standard 2.0 向けのパッケージです。Unity 版と同じ `unity/Runtime/BalancedRadix.cs` をビルドするので、API は Unity 版と同じです。

```sh
dotnet pack dotnet -c Release -o artifacts
dotnet add package RadianN.BalancedRadix --source ./artifacts
```

リポジトリを手元に置く場合は、`ProjectReference` で `dotnet/RadianN.BalancedRadix.csproj` を参照しても使えます。

#### Claude Code プラグイン

このリポジトリは Claude Code のプラグイン兼マーケットプレイスでもあります。演算の決まり、式の評価、JavaScript・Python・C# での使い方をまとめたスキル `balanced-radix` が入ります。

```text
/plugin marketplace add radiann-kswg/balanced-radix
/plugin install balanced-radix@balanced-radix
```

入れた後は、基数と式を渡すと結果や表を出します。式の評価には、同梱の `skills/balanced-radix/scripts/balanced-radix-eval.mjs`（Node.js 18 以上）を使います。

```text
/balanced-radix:balanced-radix 3 100 + 50 --width 5
/balanced-radix:balanced-radix 3 a + b --width 1
/balanced-radix:balanced-radix 4 7 --width 3
```

| 式評価の値 | 書き方 |
| --- | --- |
| 十進の整数 | `17`、`-5` |
| 桁の並び（3・5・7 進） | `B:1~101` |
| 桁の並び（4・6 進） | `L:1~2~1`、`R:02~1`、2 本とも書くなら `"L:1~2~1 R:02~1"` |
| 変数 | `a`・`b` など。値を与えなければ、語の範囲を総当たりした表になる（`--width 1` で 1 桁の表）。値は `a=17`・`a=B:1~101`・`a=2 * 3` のように、変数を含まない式で与える |

4・6 進の `L:` または `R:` の片側だけを指定したときは、両方の信号で表せる値を受け付けます。安全な整数の外にある語も桁表記で代入できます。`--json` では、安全な整数の代入値は数値、それ以外の代入値は桁表記の文字列になります。

</details>

<details>
<summary><b>テストと図</b>　確かめ方、図の作り方、サブモジュール</summary>

- テスト: `npm test`（整数の計算との総当たりの照合、式評価スクリプト、この README の例の確認を含む）と、Windows で `powershell -NoProfile -File tests/Test-BalancedRadix.ps1` を実行します。後者は、JavaScript の結果を書き出した `tests/vectors.txt` を、C# の実装で 1 件ずつ確かめます。
- サブモジュール: `trit/`・`quadit/`・`quint/` は、兄弟パッケージとの照合にだけ使います。取っていなければ、その照合は省かれます。取るときは `git submodule update --init` を実行します。
- 図: 作図スクリプト（`docs/design/work/`）で組み立てて PNG に書き出したもので、同じ図を Claude Design のキャンバスにも置いています。図の中の数は `js/balanced-radix.js` の実行結果です。図の一覧、対応する正本、直し方、色と線の約束は [docs/design/images/README.md](docs/design/images/README.md) にあります。
- 要件と、決めたことの経緯は [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) にあります。

</details>

## ライセンス

[MIT License](LICENSE)。`SOUL.md`（開発時の会話のペルソナ）だけは MIT License の対象外で、条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。
