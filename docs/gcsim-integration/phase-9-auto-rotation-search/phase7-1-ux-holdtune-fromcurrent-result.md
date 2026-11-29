# Phase 7-①：保持時間微調整・多様性枠の洗練・結果画面 UX 強化・「いまのローテーションから探索」実戦監査 完了レポート

実施日: 2026-11-29

---

## 1. Part 1：保持時間微調整（`holdTune`）＋ 多様性枠の `lead` 1 手違い圧縮

### 1-1. `holdTune` 近傍微調整（`src/utils/rotationSearch/candidates.ts`）
- `neighborsOf` に新操作 `holdTune` を追加：
  - `@sec` を持つステップのうち `defOf(c, base)` が `cooldownStart?.from === 'holdEnd' && HOLD_FRAMES_ACTIONS.has(d.id)` を満たす保持時間アクションについて、現在値 `sec` から `[-1.5, -1.0, -0.5, +0.5, +1.0, +1.5]` 秒ずらした近傍（`[minSeconds, maxSeconds]` クランプ、小数第 1 位丸め、現在値との差 `<= 0.1s` はスキップ）を生成。
  - 保持時間ステップを持たない編成では 0 件となり、非保持編成へのオーバーヘッドは 0。

### 1-2. 多様性枠の `lead` 1 手違い圧縮（`src/utils/rotationSearch/search.ts`）
- `loopOrderKeyOf(candidate)`（`loop` 部のみの連続同一キャラ結合骨格キー）を追加エクスポート。
- `selectWithDiversity` に `maxPerLoopOrder` オプションを追加：
  - `finalOut` / `buildEarlyFromPool`（上位 10 件）に `maxPerOrder = 2`, `maxPerLoopOrder = 3`, `maxPerNoCancel = 1` を適用（1 位候補と `ownKey` は必ず保護）。
  - ※ 初め `stage2`（`verify` 送出前）にも `maxPerLoopOrder = 4` を入れたところ、`raiden-hyper` で同一ループ骨格（`万葉>ベネット>九条裟羅>雷電`）内の `42.7k` 本命候補が `verify` 前に押し出されて `40.5k` へ落ちる回帰を検出したため、`stage2` は `maxPerOrder`（`2` or `3`）のみとし、`maxPerLoopOrder` は `verify` 後の `finalOut` / `buildEarlyFromPool` に限定して 1 位保護と多様性を両立させた。
- `SearchResultItem` に `share?: Record<string, number>` を追加し、`buildOutcome` からキャラ別 DPS 割合を返却。

---

## 2. Part 2：結果画面の「意思決定 UX」強化（`AutoSearchDialog.tsx`・`App.tsx`・日英ロケール）

- **キャラ別 DPS 内訳（`shareBreakdown`）**：各結果行のローテーション表記の下に、寄与 > 0% のキャラ別 DPS 割合を降順で 1 行表示（例：`DPS内訳: フリーナ 68% / 香菱 20% / 早柚 9% / シトラリ 2%`）。
- **現在ローテーションとの DPS 差分**：`isCurrent` 行があるとき、他候補の DPS 横に差分と率（`+4,962 (+6.3%)` 等）を表示。
- **ER 診断バナー → チャージ効率計算直結（`search-apply-and-open-er`）**：`App.tsx` から `onOpenErDialog` を渡し、`search-diag-truncated` / `search-diag-energy-wait` バナー内の「1 位を設定してチャージ効率計算を開く」ボタンから 1 位候補の適用と同時にチャージ効率計算ダイアログを開けるよう連携。
- **日英 i18n**：`src/locales/{ja,en}/gcsim.json` へ `shareBreakdown` / `shareItem` / `shareSep` / `applyAndOpenEr` を追加（`check:i18n` 未訳 0 件）。

---

## 3. Part 3：「いまのローテーションから探索（`fromCurrent`）」実戦 5 ケース監査（`--knowledge --screen --loops=5`, `standard`）

| ケース | 所要時間 | 開始 (`isCurrent`) DPS | 探索 1 位 DPS | 改善幅 | `isCurrent` 保護 |
| :--- | ---: | ---: | ---: | ---: | :---: |
| 1. `furina-vaporize` (`hE@7.0s` 開始) | 277.7s | 78,247 | **83,209** (`hE(8.85s)`) | **+6.34%** | `true` |
| 2. `raiden-national` (プリセット開始) | 260.4s | 50,343 | **53,691** | **+6.65%** | `true` |
| 3. `keqing-intensify` (プリセット開始) | 315.7s | 54,844 | **71,610** | **+30.57%** | `true` |
| 4. `lunar-bloom` (プリセット開始) | 377.4s | 175,248 | **185,430** | **+5.81%** | `true` |
| 5. `sandrone-stellar-conduct` (プリセット開始) | 176.1s | 151,553 | **157,112** | **+3.67%** | `true` |

全 5 ケースで `isCurrent` が正しく保護され、`+3.67%`〜`+30.57%` の改善案を発見。`furina-vaporize` では `hE@7.0s` から `holdTune` により `hE(8.85s)` へ最適化された。

---

## 4. Part 4-1 & 4-2：純新規探索効果 ＆ 既存ベンチマーク 7 編成 回帰確認

- **`furina-vaporize` 純新規探索（`188.7s`）**：1 位 `84,437 ±2,498`（`早柚[Q hE(8.85s)]`）・6 位 `83,508`（`hE(8.85s)`）で中間秒数への最適化を確認。
- **既存ベンチマーク 7 編成（`--knowledge --screen --loops=5`）**：全 7 編成で Phase 6-⑤ 比 **DPS 変化 0.00%**、所要時間も同等〜微短縮（`raiden-hyper` `42,743` / `151.1s`, `furina-vaporize` `84,437` / `180.4s`, `lunar-bloom` `187,572` / `371.7s`, `sandrone-stellar-conduct` `157,112` / `186.8s`, `international-childe` `13,500` / `61.8s`, `raiden-national` `53,691` / `268.5s`, `keqing-intensify` `73,060` / `304.1s`）。

---

## 5. 品質ゲート実行結果

すべてエラー 0 で通過：
- `npm run check:i18n`: OK（名前空間 13 件・キー 1713 件、未訳 0 件）
- `npm run lint`: OK（`tsc --noEmit`）
- `npm run build`: OK（`vite build` 8.10s）
- `node scripts/check-knowledge-quality.ts --strict`: OK（error 0 件 / warn 8 件）
- `npm run check:knowledge`: OK（辞書 136 キャラ、版 1）
- `npm run check:knowledge-seeds`: OK
- `npm run check:rotation-search`: OK（`holdTune` テスト・`loopOrderKeyOf` / `maxPerLoopOrder` テスト含む）
- `npm run check:search-from-current`: OK（`fromCurrent` での `shouldStopEarly` + `isCurrent` 保護テスト含む）
- `npm run check:snapshots`: OK（全 157 並び一致）
- `npm run check:dps`: OK（すべて合格）
