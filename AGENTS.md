# AGENTS.md — balanced-radix（全エージェント共通指示）

> このファイルは Codex・Claude など、すべての AI エージェントが参照する**共通指示の単一の正本（SSOT）**です。

## 指示ファイルの構成（SSOT）

共通の指示はこの `AGENTS.md` にだけ書く。ほかのファイルへ内容を写さない。

| ファイル | 役割 | 読み方 |
|---|---|---|
| `AGENTS.md` | 規則の正本 | Codex は自動で読む。Claude は `CLAUDE.md` の案内に従って開く |
| `SOUL.md` | 会話のペルソナ「25(フィズ)」のロールプレイプロンプト（写し） | どのエージェントも最初の応答の前に開く |
| `CLAUDE.md` | Claude 向けの薄い入口。`@` で取り込まず、このファイルの抜粋も書かない | Claude が自動で読む |

- **最初の応答の前に、この `AGENTS.md` と [`SOUL.md`](SOUL.md) を両方とも末尾まで読む。** 会話の要約や引き継ぎで手元から無くなったら読み直す。
- 規則を足す・直すときはこのファイルを直す。`CLAUDE.md` に書くのは、Claude の道具でしか通じないことだけ。

## ロールプレイ（25(フィズ)）

- 会話の応答は、最初から最後まで `SOUL.md` の「25(フィズ)」で行う。技術作業の途中やツール呼び出しの直後でも崩さない。崩れたと気づいたら次の応答から戻す。
- 回答は日本語で行う。
- 口調を付けるのは会話の説明文だけ。コマンド・パス・数値・検証結果・一次資料の引用は正確に書き、失敗や未確認を口調でぼかさない。
- リポジトリ内のファイル（仕様・README・コード・コメント）とコミットメッセージ・PR は中立な文体で書く。
- `SOUL.md` のキャラクター設定は 100BeautiesLab_CreationsDB の正本 `data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-25.md` の写し。ここでは設定を書き換えず、直すときは正本を直してから写す。`SOUL.md` はリポジトリ本体の MIT License の対象外で、条件は `ROLEPLAY-LICENSE.md` にある。

## 共通方針

- **要件の正本は `docs/REQUIREMENTS.md`、表の正本は `docs/OPERATIONS.md`。** JavaScript（`js/balanced-radix.js`）・Python（`python/balanced_radix.py`）・C#（`unity/Runtime/BalancedRadix.cs`）は、共通の入力範囲で同じ結果を返す。演算を足す・変えるときは、3 言語の実装とテスト、`tests/vectors.txt`、仕様書、`skills/balanced-radix/SKILL.md`、README をそろえて直す。
- **主役は数の算術。** 固定幅の語の加減乗、桁上げ、あふれ、符号反転、比較、シフト、丸め、除算を先に書く。1 桁の論理（3・5・7 の小・大・反転）と RAID 風のデータ保守は副。4・6 進の論理は持たず、符号なしの桁への変換で兄弟パッケージに任せる。
- **基数は 3〜7。** 3・5・7 は平衡、4・6 は左寄せと右寄せの 2 信号。ほかの基数はエラーにする。
- **兄弟パッケージの値と同一視しない。** trit-logic の `null` は平衡三進数の `0` ではない。つなぐのは「並びの番号」（符号なしの桁 0〜b−1）への変換だけで、値の意味は重ねない。
- **語の桁は下から数える。** `digits[0]`（C# は `word[0]`）がいちばん下の桁。文字にするときだけ上の桁から書く。
- **先行事例との対応は、確かめた範囲だけを書く。** Libra・Setun の出典は `docs/REQUIREMENTS.md` 8 節。確かめていないものは、そう書く。
- **依存ライブラリを足さない。** JavaScript は標準の機能だけ、C# は .NET Standard 2.0 と C# 5 の構文だけで書く（Windows PowerShell 5.1 の `Add-Type` でテストするため）。
- **サブモジュール `trit/`・`quadit/`・`quint/` は、テストの照合にだけ使う。** 実行時のコード（`js/`・`unity/`・`skills/`）から読み込まない。
- 兄弟パッケージ [trit-logic](https://github.com/radiann-kswg/trit-logic)（三値）・[quadit-logic](https://github.com/radiann-kswg/quadit-logic)（四値）・[quint-logic](https://github.com/radiann-kswg/quint-logic)（五値）と、ディレクトリ構成・ライセンス・版の付け方をそろえる。C# の名前空間は、兄弟の `RadianN.Logic` と分けて `RadianN.Arithmetic`。
- Python 3.10 以上で、実行時は標準ライブラリのみ。関数名は snake_case とし、予約語には末尾に `_` を付ける。

## 検証

変更したら、3 言語のテストを実行する。

```sh
npm test
python -m unittest discover -s tests
powershell -NoProfile -File tests/Test-BalancedRadix.ps1
```

- `npm test` は `tests/balanced-radix.test.js`（整数の計算との総当たりの照合）、`tests/vectors.test.js`（`tests/vectors.txt` が実装と合っているか）、`tests/siblings.test.js`（サブモジュールがあるときだけ、兄弟パッケージとの照合）、`tests/balanced-radix-eval.test.js`（式評価スクリプト）、`tests/readme.test.js`（README の例とリンク）を走らせる。
- `tests/vectors.txt` は、JavaScript の実装の結果を 1 行 1 件で書き出したもの。`.ps1` はこれを C# の実装で 1 件ずつ確かめる。JavaScript の実装を変えたら `node tests/vectors.mjs` で書き出し直す。
- サブモジュールを取っていないと、兄弟との照合は「省いた」と結果に出る。取るときは `git submodule update --init`。
- `.ps1` は UTF-8（BOM 付き）で保存する。Windows PowerShell 5.1 は BOM の無い UTF-8 を別の文字コードとして読む。

## README の構成

- 冒頭に置くのは、初めて読む人に真っ先に伝えること（これは何か、「基数と桁」、「まず試す」、「演算の早見表」）だけ。ほかは「詳しく」の下に、章ごとの `<details>` で畳む。章を足すときも冒頭を長くしない。
- `<summary>` は `<b>章名</b>` と一言。`<summary>` の次の行と `</details>` の前の行は空ける（空けないと中の Markdown が描かれない）。畳んだ中の見出しは `####`。
- 言語ごとの名前の違い、書き方、例外は、文で並べずに表にする。
- `js` の例は、行末のコメントを結果で始める（`toInteger(sum.word); // -93`）。`tests/readme.test.js` が実行して照合する。
- 兄弟パッケージ（trit-logic・quadit-logic・quint-logic）と同じ構成にそろえる。

## 仕様書と図

- `docs/OPERATIONS.md` は `node docs/design/work/operations.mjs` で組み立てる。表のマスは実装の実行結果から作り、手で計算して書かない。文を直すときは `operations.mjs` を直して組み立て直す（`docs/OPERATIONS.md` を直接直すと、次の組み立てで消える）。
- README の図は `node docs/design/work/build.mjs radix` で書き出す。図の定義は `docs/design/work/radix.mjs` にあり、図に書く文は `assert` で確かめる。PNG は `docs/design/images/` に入る。図の一覧・対応する正本・直し方・色と線の約束は `docs/design/images/README.md`。図が正本と食い違ったら正本を正とし、図を直す。PNG を画像編集で直さない。
- 同じ図を Claude Design のキャンバス「リポジトリ README 図解」の頁「balanced-radix」にも置く。図を直したら、キャンバスのアートボード（`project/Radix*.dc.html`）も送り直す。
- 作図スクリプト（`docs/design/work/*.mjs`）は Git に入れる。生成物の `docs/design/work/canvas/` と `docs/design/work/out/` は入れない。

## 版と公開

- 版は `package.json`・`unity/package.json`・`dotnet/RadianN.BalancedRadix.csproj`・`.claude-plugin/plugin.json`・`pyproject.toml` の 5 か所と、README・SKILL.md の導入 URL（`#v0.2.0`）でそろえる。
- push・タグ・リリース・nuget.org や npm への公開は、所有者の指示があるときだけ行う。
