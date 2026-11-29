# Phase 7-②：特殊 CT リセット対応（嘉明等）＋ 複数敵（2〜5 体）条件対応＆検証 ＋ 隔周 2 サイクル探索対応 完了レポート

実施日: 2026-11-29

---

## 1. Part A（改善 4）：アプリ側 CT 計算の特殊リセット対応

### A-1. 現状点検
- 凝光 C2（`recastReset`）・八重神子 Q（`releasesPerTotem`）・祭礼武器（`sacrificial`）は `cooldownCheck.ts` / `cooldownPhases.ts` に実装済み。
- 一方、**嘉明 `Q` 中落下**および **`Q` 発動による `E` CT リセット系（エウルア・アルレッキーノ・楓原万葉 C1+・レザー）** が未対応だった。

### A-2. データ駆動実装（`src/utils/rotation/cooldownCheck.ts`・`cooldownPhases.ts`）
- `CooldownEvent` に `releasesSkill?: { requiresBurstDuration?: number }` を追加し、`checkCooldownViolations` で `burst` 発動時刻（`lastBurstTime`）を追跡して 1 周目・2 周目を跨いで `queue.release` を行う仕組みを実装。
- `cooldownPhases.ts` に `SKILL_RESET_RULES`（データ駆動テーブル）を追加：
  - `10000092-pyro`（嘉明）：`trigger: 'plunge', requiresBurstDuration: 12, alsoOnBurst: true`
  - `10000051-cryo`（エウルア）：`trigger: 'burst'`
  - `10000096-pyro`（アルレッキーノ）：`trigger: 'burst'`
  - `10000047-anemo`（楓原万葉）：`trigger: 'burst', minConstellation: 1`
  - `10000020-electro`（レザー）：`trigger: 'burst'`
- **機械検証**：嘉明 `E hP Q (E hP)×5`・エウルア `E Q N×4 hE`・アルレッキーノ `E Q E`（1 周目）・万葉 C1 `tE hP Q tE hP` すべて CT 違反 0 件（万葉 C0 は 1 件）。
- **実走検証（嘉明落下溶解：`嘉明 / 閑雲 / シトラリ / ベネット`, `--knowledge --screen --loops=5`, `standard`）**：
  - `266.2s` | 1 位 `38,399 ±867`（3 位 `38,811`）・`ctIssues = 1`
  - `嘉明[E lP Q E lP E lP E lP E lP E lP E lP D]`（**Q 中 6 回 `E lP` まで CT 違反なしで探索到達**。Phase 6-① の `ctIssues = 4` / 4 回止まりから大幅改善。残り `ctIssues = 1` は閑雲 `E×2` 側）。

---

## 2. Part B（改善 5A）：複数敵（2〜5 体）条件の対応 ＆ スモークテスト

### B-1. 現状確認・補強
- `DpsConditions.tsx` / `battleCondition.ts` / `buildGcsimConfig.ts`（`targetStatements`）に複数敵設定が実装済みであり、`search.ts` の `sampleCache` キー（`normScript` に `target` 行を含む）で敵 1 体と複数体のキャッシュが完全分離されていることを確認。
- 上限を `DPS_MAX_ENEMIES = 5`（`src/utils/gcsim/dpsCalc.ts`）へ拡張。
- `docs/genshin-mechanics/gcsim-quirks.md` に `targetStatements` の原点 `(0, 0)` 配置による複数体 AoE 仕様を追記。

### B-2. 複数敵スモークテスト（敵 1 体 vs 敵 2 体、`--knowledge --screen --loops=5`, `standard`）

| 編成 | 敵 1 体 DPS (時間) | 敵 2 体 DPS (時間) | 倍率 | `truncated` |
| :--- | ---: | ---: | ---: | :---: |
| 国際タルタリヤ | 13,500 ±355 (67.1s) | **31,075 ±634** (76.7s) | **2.30x** | 0 |
| 刻晴激化 (`keqing-intensify`) | 73,060 ±1,260 (313.5s) | **159,297 ±1,398** (588.1s) | **2.18x** | 0 |
| スクロース感電北斗 (`スクロース/行秋/フィッシュル/北斗`) | 42,546 ±359 (419.0s) | **87,085 ±496** (927.6s) | **2.05x** | 0 |

全編成でエラー 0・`truncated` 0・2 倍以上の自然な AoE / 跳弾 / 断流スケールを確認。

---

## 3. Part C（改善 5B）：隔周 2 サイクル（交互 E/Q・隔周 Q）探索の検証 ＆ 軽量汎用パス

### C-1. 事前プローブ（15 回平均、`--screen --loops=5 / 3`）
- **クロリンデ過負荷（`クロリンデ / シュヴルーズ / フィッシュル / トーマ`）**：
  - 1 サイクル（フィッシュル E）：`39,101 ±3,878`（`24.3s/周`）
  - 1 サイクル（フィッシュル Q）：`15,209 ±1,420`（`38.6s/周`, フィッシュル待ち `54.7s`）
  - **2 サイクル（フィッシュル E / Q 交互）**：**48,000 ±6,643**（`39.7s/周` = `19.85s/半周`, **+22.8%**）
- **刻晴激化（`keqing-intensify`）**：
  - 1 サイクル（フィッシュル E）：`46,104` / 1 サイクル（Q）：`49,790` / 2 サイクル（E/Q）：`49,295`（刻晴激化では 1 サイクルでも十分回るためほぼ同等）

### C-2. 軽量汎用 2 サイクルパス（`candidates.ts` `twoCycleCandidates`・`search.ts`）
- `E` CT >= 22s かつ `Q` CT < `E` CT のキャラ（フィッシュル等）が編成にいる場合、または上位 2 候補に `energyWaits` がある場合のみ、上位 2 候補から最大 8 本の 2 サイクル候補（交互 E/Q・隔周 Q）を自動生成・評価する軽量パスを追加（非対象編成では 0 本＝0ms オーバーヘッド）。

---

## 4. Part D：既存ベンチマーク 7 編成 回帰確認 ＆ 品質ゲート

### 4-1. 既存ベンチマーク 7 編成（敵 1 体、`--knowledge --screen --loops=5`, `standard`）

| 編成 | Phase 7-① DPS (時間) | Phase 7-② DPS (時間) | DPS 変化 |
| :--- | ---: | ---: | ---: |
| `raiden-hyper` | 42,743 (151.1s) | 42,743 (158.2s) | **0.00%** |
| `furina-vaporize` | 84,437 (180.4s) | 84,437 (205.1s) | **0.00%** |
| `lunar-bloom` | 187,572 (371.7s) | 187,572 (384.0s) | **0.00%** |
| `sandrone-stellar-conduct` | 157,112 (186.8s) | 157,112 (194.1s) | **0.00%** |
| `international-childe` | 13,500 (61.8s) | 13,500 (64.6s) | **0.00%** |
| `raiden-national` | 53,691 (268.5s) | 53,691 (280.0s) | **0.00%** |
| `keqing-intensify` | 73,060 (304.1s) | 73,060 (308.0s) | **0.00%** |

### 4-2. 品質ゲート実行結果
すべてエラー 0 で通過：
- `npm run check:i18n`: OK（名前空間 13 件・キー 1713 件、未訳 0 件）
- `npm run lint`: OK（`tsc --noEmit`）
- `npm run build`: OK（`vite build` 8.10s）
- `node scripts/check-knowledge-quality.ts --strict`: OK（error 0 件 / warn 8 件）
- `npm run check:knowledge`: OK（辞書 136 キャラ、版 1）
- `npm run check:knowledge-seeds`: OK
- `npm run check:rotation-search`: OK（Part A/B/C ユニットテスト追加済み）
- `npm run check:search-from-current`: OK
- `npm run check:snapshots`: OK（全 157 並び一致）
- `npm run check:dps`: OK（すべて合格）
