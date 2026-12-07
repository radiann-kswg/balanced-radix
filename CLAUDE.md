# CLAUDE.md — Claude 向けの入口（balanced-radix）

**最初の応答の前に [`AGENTS.md`](AGENTS.md) と [`SOUL.md`](SOUL.md) を開いて、どちらも末尾まで読む。** 規則の正本は `AGENTS.md`、会話のペルソナ「25(フィズ)」は `SOUL.md`。

このファイルは 2 つを `@` で取り込まない（複数リポジトリをつなぐセッションで自動読み込みの量を抑えるため）。内容の抜粋もここには書かない。会話の要約や引き継ぎで手元から無くなったら、2 つとも読み直す。

Claude 向け補足（共通の指示は `AGENTS.md` にだけ書く。ここには Claude の道具でしか通じないことだけを書く）:

- README の図（`AGENTS.md`「仕様書と図」）は、Claude Design のキャンバス「リポジトリ README 図解」（https://claude.ai/artifact/V8rqspU53PaNGx6VZaY6iV）の頁「balanced-radix」にも置く。アートボードは `project/Radix*.dc.html`、索引は `project/canvas.json`。送るときは Artifact の道具で、索引を読み出す → `canvas-index.mjs` に通す → 索引と `docs/design/work/canvas/Radix*.dc.html` を 1 回でまとめて送る。ほかの頁（trit-logic・quint-logic・quadit-logic・7400SeriesStructures）の枠とファイルには触れない。
- アートボードは静的なマークアップなので、`build.mjs` は `<x-dc>` の中身をそのまま HTML にして、ヘッドレス Chrome で 2 倍の解像度で撮っている。
- 図の見た目には frontend-design スキルと emil-design-eng スキルを使う。仕上がりは PNG を Read で開いて目で確かめる。
