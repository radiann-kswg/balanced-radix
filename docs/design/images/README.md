# 閲覧用の図

平衡 n 進の桁と語、桁上げ、1 桁の表、2 本の信号、RAID 風のデータ保守と、「詳しく」の各章（語と表記、符号反転・比較・シフト・丸め、乗算と除算、1 桁の論理、先行事例）を人が読み取るための図です。作図スクリプトで HTML を組み立て、PNG に書き出しました。図 1〜10 は Claude Design のキャンバス「リポジトリ README 図解」の頁「balanced-radix」に置き、2026-12-14 にリポジトリ別のキャンバス「balanced-radix README 図解」へ写しました。図 11 はリポジトリ別のキャンバスの頁「balanced-radix：算術」にだけ置いています。

- 正本ではありません。内容の正本は下の表の「対応する箇所」です。食い違ったら正本を正とし、図を直します。
- 図の中の桁・数・表のマスは、作図時に `js/balanced-radix.js` の関数を実行して得た値です。図に書いた文（「片方の 1 桁の誤り 774 通りは、すべて見つかる」「3 進の積は、いつも 1 桁に収まる」など）は、作図スクリプトの `assert` で確かめています。確かめに失敗すると図は書き出されません。
- 図を直すときは、作図スクリプトを直して書き出し直します。この PNG を画像編集で直しません。

| 図 | ファイル | アートボード | 内容 | 対応する箇所 |
|---|---|---|---|---|
| 1 | `digits.png` | RadixDigits | 基数 3〜7 の桁の集合を、0 の位置をそろえて並べた表。3・5・7 進は平衡、4・6 進は左寄せ（L）と右寄せ（R）。3 桁の語の範囲、符号なしの桁への直し方、渡す先の兄弟パッケージ | `README.md`「基数と桁」、`docs/OPERATIONS.md`「基数と桁」「符号なしの桁と兄弟パッケージ」 |
| 2 | `word.png` | RadixWord | 平衡 3 進 5 桁の語。100 の桁と重み、3 通りの書き方、語の範囲。100 + 50 の筆算と数直線で、語が −93、桁上げが +1 になる様子 | `README.md`「演算の早見表」「語と表記」「桁上げとあふれ」、`docs/OPERATIONS.md`「語と表記」「加算と減算」 |
| 3 | `tables.png` | RadixTables | 3 進と 5 進の、1 桁の加算表（桁と桁上げ）と乗算表（下の桁と上の桁） | `README.md`「桁上げとあふれ」「乗算と除算」、`docs/OPERATIONS.md`「加算と減算」「乗算」 |
| 4 | `dual.png` | RadixDual | 4 進 3 桁の 7 を 2 本の信号で持つ図。照合、入れ替えて桁を反転する符号反転、片方の 1 桁の誤りの検出、片方だけがあふれる加算 | `README.md`「2 本の信号（4・6 進）」、`docs/OPERATIONS.md`「2 信号」 |
| 5 | `raid.png` | RadixRaid | 5 進 3 桁の 4 列から P と Q を作り、失われた 2 列を復元する図。RAID 5 風に、段ごとにパリティの列を回す表 | `README.md`「RAID 風のデータ保守」、`docs/OPERATIONS.md`「RAID 風のデータ保守」 |
| 6 | `layout.png` | RadixLayout | 語の中身と書き方。100 の桁を書く順・`digits` の番号・重みで並べた表、4 進の 7 の左寄せと右寄せ、4 通りの書き方と `format`・`parse` の対応 | `README.md`「語と表記」、`docs/OPERATIONS.md`「語と表記」 |
| 7 | `sign_shift.png` | RadixSign | 符号反転（3 進の 17、4 進の 7 の左寄せ・右寄せ）、比較と符号（5 進の −8 と 3）、シフト（17 を上・下へ 1 桁）、丸め（5 進の 38 と 37） | `README.md`「符号反転・比較・シフト・丸め」、`docs/OPERATIONS.md`「符号反転」「比較と符号」「シフト」「丸め（3・5・7）」 |
| 8 | `mul_div.png` | RadixMulDiv | 100 × 50 が上の語 21 と下の語 −103 になる筆算。8 ÷ 3 の数直線と、3 で割ったときの商と余りの表 | `README.md`「乗算と除算」、`docs/OPERATIONS.md`「乗算（3・5・7）」「除算」 |
| 9 | `digit_logic.png` | RadixLogic | 3 進 3 桁の `and`・`or`・`not`。3・5・4 進の桁を符号なしの桁に直して、兄弟パッケージの並びへ渡す対応表 | `README.md`「1 桁の論理と兄弟パッケージ」、`docs/OPERATIONS.md`「1 桁の論理（3・5・7）」「符号なしの桁と兄弟パッケージ」 |
| 10 | `prior.png` | RadixPrior | Libra the Processor、Setun、OEIS Wiki について、確かめたことと、このパッケージで当たるもの | `README.md`「先行事例との対応」、`docs/OPERATIONS.md`「先行事例との対応」、`docs/REQUIREMENTS.md` の 8 節 |
| 11 | `signed_sum.png` | RadixSignedSum | 平衡三進で桁和が 0 の 7 語と、各桁を 1 増やした表現、整数値、6 回の移動と両端の差。4 番と 7 番の比較 | `README.md`「平衡三進の桁和と整数値」、[検証例](../../examples/signed-sum.mjs) |

図 1〜10 は 2026-12-07 に書き出しました（v0.1.0）。図 11 は 2026-12-19 に書き出しました（v0.2.0 の後、`Refs #1`）。

## 図の直し方

作図スクリプトは `docs/design/work/` にあります。Node.js 18 以上と Google Chrome が要ります（Chrome の場所が既定と違うときは環境変数 `CHROME` で指定します）。

```sh
node docs/design/work/build.mjs radix            # 11 枚すべて
node docs/design/work/build.mjs radix RadixSignedSum  # 桁和の図だけ
```

| ファイル | 役割 |
|---|---|
| `work/radix.mjs` | 11 枚の図の定義。`js/balanced-radix.js` を実行して桁と表を作り、図の文を `assert` で確かめる |
| `work/lib.mjs` | 図の共通部品（書体、カード、矢印） |
| `work/build.mjs` | 高さを測り、PNG を 2 倍の解像度で撮って `docs/design/images/` へ写す。キャンバス用の `.dc.html` を `work/canvas/` に、撮影用の HTML を `work/out/radix/` に書く（どちらも Git には入れない） |
| `work/canvas-index.mjs` | キャンバスの索引 `project/canvas.json` に、頁「balanced-radix」と 11 枚の枠（高さと名前）を書き足す |
| `work/operations.mjs` | `docs/OPERATIONS.md` を `js/balanced-radix.js` の実行結果から組み立てる（図ではなく仕様書の生成） |

キャンバスも直すときは、キャンバスの `project/canvas.json` を読み出して `node docs/design/work/canvas-index.mjs <読み出した canvas.json> <書き出し先>` に通し、書き出した索引と `work/canvas/Radix*.dc.html` をキャンバスの `project/` へ送ります。

## 図の約束

- マスの色は桁の符号を表します。負の桁が赤 `#a52f25`、0 が灰、正の桁が青 `#1e4f8f` で、絶対値が大きいほど塗りが濃くなります。色だけに頼らず、どのマスにも桁の数字を書きます。
- 負の桁は上線で書きます（`format` の既定の出力と同じ書き方）。文中の数は −7 のように負号で書きます。
- 語は左が上の桁、右が下の桁です。
- 左寄せ（L）の札は緑 `#2f7d5a`、右寄せ（R）の札は紫 `#6b4aa0` です。
- 図 3 の表は行と列が 2 つの入力です。マスの大きい字が結果の桁、その左の小さい字が桁上げ（乗算では上の桁）です。
- 黒い輪郭のマスは、その図で注目する桁です（図 2 は桁上げの出力、図 7 は最初に違う桁と、丸めで 0 にする桁）。赤い輪郭のマスは誤りを入れた桁、緑の枠は復元した列です。赤い破線の「×」は失われた列です。
- 文字は図の幅 1128 px に対して 13 px 以上です。
- 書体は見出しが明朝（Noto Serif JP）、本文がゴシック（BIZ UDP ゴシック）、コードが等幅です。
