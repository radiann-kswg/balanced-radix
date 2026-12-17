# balanced-radix 要件定義

2026-12-07 に所有者が承認した。このファイルをもとに実装する。実装のスレッドは 1 本。

## 1. これは何か

平衡 n 進数（3・5・7 進）と、偶数の基数（4・6 進）の「下駄履き 2 信号」で、固定幅の数の算術を行うパッケージ。自作 CPU の ALU の参照モデルとして使うことを主な目的にし、RAID 4/5/6 風のデータ保守を副の目的にする。

| | trit / quadit / quint-logic（既存） | balanced-radix（新規） |
| --- | --- | --- |
| 主役 | 1 つの値の多値論理 | 複数桁の数の算術（桁上げ・あふれ・符号反転・丸め） |
| 値 | 0〜n−1 の並び（または `true`・`null`・`false`） | 平衡の桁 −(b−1)/2〜+(b−1)/2、または 2 信号 |
| 論理 | 主 | 桁ごとの小・大・反転だけ（3・5・7）。ほかは兄弟に任せる |

既存の 3 つは変えない。trit-logic の「`null` は平衡三進数の `0` ではない」という規則もそのまま。2 つをつなぐのは「並びの番号」への変換だけで、値の意味は同一視しない。

## 2. 基数と桁

| 基数 | 形 | 桁 | n 桁の範囲 |
| --- | --- | --- | --- |
| 3・5・7 | 平衡 | −(b−1)/2〜+(b−1)/2 | ±(bⁿ−1)/2 |
| 4・6 | 下駄履き 2 信号 | 左寄せ L: −b/2〜b/2−1、右寄せ R: −(b/2−1)〜b/2 | 両方で表せる ±(b/2−1)(bⁿ−1)/(b−1) |

- 3〜7 以外の基数はエラーにする。
- 2 信号の性質（基数 4・3 桁で総当たりして確かめた）:
  - 片方の信号の 1 桁の誤りは、照合ですべて検出できる。両方の信号の同じ桁が同じ向きにずれる誤りは、検出できない。
  - R(−N) は L(N) の桁ごとの反転になる。だから符号反転は、信号を入れ替えて桁を反転すればよい。
  - 各信号は、普通の b 進（0〜b−1）に一定の数を足したもの。L は N+(b/2)S、R は N+(b/2−1)S（S=(bⁿ−1)/(b−1)）。

## 3. 数の持ち方と表記

- 数は固定幅の語で持つ。基数と桁数を決めて作る。
  - 加減算は、桁上げを受け取り、桁上げを返す。範囲を超えたら一周させ、あふれの印を立てる。
  - 整数との変換は、JavaScript の安全な整数（±(2^53 − 1)）、C# の long、Python の任意精度 int で行う。
- 文字の表記:
  - 出力は上線つきの数字（U+0305 の結合文字。1̄ は −1）を正式にする。
  - 入力は ASCII でも書ける。負の桁の前に `~` を付ける（5 進の `1~2` は 1×5−2=3）。3 進では Libra と同じ `#`（−1）も読む。
  - 2 信号は `L:` と `R:` を付けて 2 本並べる。

## 4. 演算

| まとまり | 中身 |
| --- | --- |
| 語 | 作成、整数・文字・桁の配列との変換、符号なしの桁（0〜b−1）との変換（下記） |
| 算術（3・5・7） | 加算・減算（桁上げ入出力、あふれ）、符号反転（桁ごと）、乗算（下の語と上の語）、比較と符号（3 値）、桁のシフト、丸め（下の桁を切る） |
| 2 信号（4・6） | L・R への変換、照合、符号反転（入れ替え＋反転）、加算・減算、比較 |
| 1 桁の論理（3・5・7） | 桁ごとの小（AND）・大（OR）・反転（NOT）。Libra の AND・OR・NOT と同じ |
| RAID 4/5 風（3〜7） | パリティ（桁ごとの mod b の和）、消えた 1 列の復元、照合、RAID 5 のパリティ列の番号 |
| RAID 6 風（3・5・7） | P と Q（列ごとに 0 以外の違う係数）、消えた 2 列の復元。データ列は p−1 本まで（3→2、5→4、7→6）、超えたらエラー |
| 除算（3〜7） | 語を整数に直して割り、商と余りを語に戻す。余りは最近接（\|r\| ≤ \|除数\|/2）。ちょうど半分のときの向きは実装で決めて報告する |
| 道具 | Claude Code プラグインのスキルと式評価スクリプト（兄弟と同じ形） |

入れないもの（必要になったら足す）: 桁ごとに商を決める専用の除算回路の再現、基数をまたぐ変換、4・6 の論理（兄弟に任せる）、RAID 6 風の GF(pᵏ) 拡張。

## 5. 兄弟との接続（符号なしへの変換とサブモジュール）

- 符号なしの桁 u は 0〜b−1 で、次のように対応させる。
  - 3・5・7 は u = d + (b−1)/2。
  - 4・6 は信号ごとに、L が u = d + b/2、R が u = d + b/2 − 1。
- この u を兄弟パッケージの値に対応させる。
  - 3 進は trit-logic の並び（`false` 0・`null` 1・`true` 2）、5 進は quint-logic の 0〜4、4 進は quadit-logic の W〜Z（0〜3）。
  - 6 進は変換だけを持つ。6 値の論理パッケージは作らない。
- 3・5・7 では、u への対応が順序を保つ。そのため、桁ごとの小・大・反転は、兄弟の `min`・`max`・`not`（quint は `mirror`）と一致するはず（未確認。テストで照合する）。
- サブモジュール: `trit/`・`quadit/`・`quint/` に、それぞれ https の URL で入れる。BiQuinaryDecimalistStructure の `quint/` と同じ流儀にする。
  - 実行時のコードはサブモジュールを読み込まない（依存ライブラリを足さない）。
  - テストは、サブモジュールがあるときだけ兄弟と照合する。無ければ、照合を省いたことを結果に書く。

## 6. 作法（兄弟と同じ）

- 言語: Python 3.10 以上（標準ライブラリのみ）、JavaScript（標準の機能だけ）、Unity C#、.NET C#（.NET Standard 2.0、C# 5 の構文。Windows PowerShell 5.1 の `Add-Type` でテストする）、Claude Code プラグイン。
- 名前:
  - Python の import 名は `balanced_radix`、npm は `@radiann-kswg/balanced-radix`、Unity は `com.radiann-kswg.balanced-radix`、.NET は `RadianN.BalancedRadix`。
  - 名前空間は `RadianN.Arithmetic`（兄弟の `RadianN.Logic` とは分ける）。
  - 2026-12-07 の時点で、npm・NuGet・GitHub に同名は無い。
- ライセンス: 本体は MIT。`SOUL.md` は CC BY-NC 4.0（`ROLEPLAY-LICENSE.md`）。
- ペルソナ: 「25(フィズ)」。
  - 正本は CreationsDB の `data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-25.md`（develop、`9132b754`）。読み取りだけ。
  - `SOUL.md`・`AGENTS.md`・`CLAUDE.md` は trit-logic と同じ形で置く。
- 版: 0.1.0 から。版を書く場所は兄弟と同じ 5 か所（`pyproject.toml` を含む）と、README・SKILL.md の導入 URL。
- 文書:
  - 表の正本は `docs/OPERATIONS.md` で、実装の実行結果から作る。
  - README は兄弟と同じ構成にする。冒頭は要点だけにし、ほかは章ごとの `<details>` に畳む。js の例は `tests/readme.test.js` で照合する。
  - 書くときは emil-design-eng と ponytail を使う。
- 図:
  - Claude Design のキャンバス「リポジトリ README 図解」に頁「balanced-radix」を足し、PNG を `docs/design/images/` に置く。
  - 工程は、メモリ `diagrams-workflow.md` に balanced-radix の節を足して残す。

## 7. 段取り

1. `D:\VisualStudio Code Userfile\MultiValuedLogic\_balanced-nary-reserved` を `balanced-radix` に改名し、`main` で `git init` する。この要件定義書は `docs/REQUIREMENTS.md` に移す。
2. 実装、テスト（`npm test` と `tests/Test-BalancedRadix.ps1`）、文書、図の順に進める。
3. GitHub の `radiann-kswg/balanced-radix` は所有者が作る（こちらの権限では作れない）。push・タグは所有者の合図があるときだけ行う。
4. 公開後、サブモジュールを足す。既存 3 リポジトリの README に兄弟として 1 行足すかどうかは、所有者に確かめる。

## 8. 出典と未確認の点

- Libra the Processor（きっちー電子）: [3値論理回路](https://rikeden.net/libra-logic/)、[仕様](https://rikeden.net/libra-spec/)。
  - 値 −1・0・+1 は −5V・0V・+5V で、10V 電源とオペアンプの仮想グランドで作る。
  - AND＝min、OR＝max、NOT＝符号反転。
  - 語は 5 トリット。
- Setun: Brusentsov & Ramil Alvarez, "Ternary Computers: The Setun and the Setun 70"（[PDF](https://dl.ifip.org/db/conf/ifip9/sorucom2006/BrusentsovA06.pdf)）。
  - 桁は {−1, 0, 1}。1958 年末に稼働した。
  - 利点として、補数が要らないこと、符号が 3 値であること、下の桁を切るだけで最適な丸めになることを挙げている。
- 平衡 n 進は奇数の基数で定義される: [OEIS Wiki](https://oeis.org/wiki/Balanced_numeral_systems)。
- 未確認:
  - 偶数の基数の符号付き桁の一般論。Wikipedia の該当箇所には出典が無い。
  - 5 節の「兄弟の演算と一致するはず」（実装のテストで確かめる）。
