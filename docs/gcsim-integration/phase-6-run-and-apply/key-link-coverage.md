# gcsim の効果キーの紐付け: 全体のカバレッジ

作成: 2026-12-14 / gcsim の辞書のコミット 34604750 / 生成: `npm run coverage:links`（`scripts/coverage-links.ts`）

新キャラ・gcsim の更新のときは、この文書の「未検討」だけを見る。詳しい内訳は、A（スキル・爆発）= `effect-key-coverage.md`、B（固有天賦・命ノ星座・武器・聖遺物・元素共鳴）= `master-effect-coverage.md`。
決定（紐づけない理由・個別の例外）の置き場は、`src/masterdata/keyLinkDecisions.ts`（一覧と、実際の場所の案内）。

## 未検討・保留

- 未検討: **0 件**（なし）
- 保留: 1 件
- アクション定義の紐付けと入力の食い違い（check:action-links）: なし

## A: スキル・爆発（アクション定義の gcsimEffect・gcsimExtras・gcsimIncluded。中間データ ＋ 手で補う一覧から取り込む）

- gcsim の効果 313 件: linked 205 / decided-not-linked 50 / covered-by-master 20 / covered-by-main 19 / grace-window 10 / permanent 5 / covered-by-passive 4
- アプリの対象（アクション定義）347 件: linked 208 / no-bar 75 / covered-by-passive 16 / not-in-gcsim 16 / no-event 13 / app-bar 12 / decided-not-linked 6 / deferred 1

## B: 固有天賦・命ノ星座・武器・聖遺物・元素共鳴（定義の gcsimKeys など。辞書から自動で結び付ける）

- gcsim の効果 1187 件: linked 998 / excluded 189
- アプリの対象（定義）841 件: linked 693 / excluded 148
