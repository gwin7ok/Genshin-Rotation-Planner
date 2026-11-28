# Phase 5-② ローテーション自動探索の高速化（UX 改善）結果レポート

- 基準コミット: `cd511fa`（Phase 5-① 仕上げ完了時点）
- 計測条件: `--knowledge --screen --loops=5`（知識辞書あり・画面相当条件：初動＋ループ 5 周・開始エネルギー満タン・敵粒子 5〜8 秒に 1 個・敵 Lv100 全耐性 10%・`keep1=300, runs1=1, keep2=12, runs2=10, cores=28`）
- スコープ境界: 幽境の激戦（`startEnergyZero` / `args.energy`）は最適化対象外とし、キャッシュキーへ `args.energy` / `loopsUsed` / `battleSeconds` を含めることで既存動作の分離のみ担保。

---

## 1. Step 1 プロファイリング結果（代表 4 編成・変更前実測）

| 編成 | 合計(s) | `gen+eval` | `quick` | `cross` | `refine` (割合) | `verify` | gcsim実行数 (`quick`/`refine1`/`verify`) | 重複(`script`/`merged`) | `refine` 99%初出 | 1位 DPS |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- | ---: |
| **雷電ハイパー** | `180.4s` | 11.5s | 36.1s | 0.0s | **115.3s** (63.9%) | 15.7s | `327 / 1200 / 120` | `verify: 12 / 12` | `round 2, used 600` | `42.7k ±1.2` |
| **furina-vaporize** | `268.0s` | 13.6s | 49.7s | 4.1s | **128.5s** (48.0%) | 70.3s | `327 / 709 / 330` | `refine1: 0/36`, `verify: 22/30` | `round 0, used 177` | `84.4k ±2.5` |
| **lunar-bloom** | `496.1s` | 21.3s | 48.7s | 5.1s | **374.9s** (75.6%) | 43.1s | `377 / 2000 / 180` | `verify: 14 / 14` | `round 3, used 1400` | `188.6k ±2.6` |
| **sandrone-stellar-conduct** | `200.2s` | 16.1s | 50.0s | 2.9s | **103.4s** (51.6%) | 25.5s | `416 / 1000 / 130` | `0 / 0` | `round 0, used 200` | `157.1k ±5.1` |

- **ボトルネック特定**: 全体の 92〜96% が gcsim 5 周シミュレーション（特に `refine` 48〜76%、`verify` 9〜26%）。`mapLimit` の並列単位が候補ベース（`verify` の `runs=10` で実質直列＆コア遊休）だった点と、`quick`/`refine` で既実行の候補を `verify` 等で再計算していた点もロスとなっていた。
- **並列スケーリング実測**: `cores=16` (`34.52s`) / `cores=24` (`31.57s`) / `cores=28` (`31.75s`)（56 runs・`raiden-national`）で 24〜28 コア帯が飽和点。

---

## 2. 採用した施策一覧（および見送った施策とその理由）

### 採用した施策
1. **Tier 1-1: 正規化スクリプト単位のサンプルキャッシュ（`sampleCache`）**（`src/utils/rotationSearch/search.ts`）:
   - `(loopsUsed, dps/battleSeconds, energy, duration=* 正規化スクリプト)` をキーに `DpsRun[]` を保持し、`quick` / `cross` / `refine` / `cleanup` / `verify` 間で同一スクリプトの再実行を排除（seed 1 の結果を `verify` の 1 回目として再利用、同一スクリプトヒット時は 0 回実行）。
2. **Tier 1-2: インクリメンタルサンプリング（`runs1 >= 2` 対応）**（`search.ts`）:
   - `quick`（`runs1 >= 2`）および `refine` で 1 回先行実行 → 通過分のみ残り `runs1 - 1` 回を追加実行し、`sampleCache` の `DpsRun[]` を `aggregateDps` で厳密統合。
3. **Tier 1-3: サンプル単位の動的ワーカーキュー並列化（`mapLimit`）**（`search.ts`）:
   - 候補単位のバッチ並列を廃し、`args.cores` 個のワーカーが未実行サンプル `(candidate, seed)` を動的に取得して実行する方式へ変更し、`verify` 等のテールレイテンシとコア遊休を解消。
4. **Tier 2-A: 知識辞書あり時の `quick` 上限適正化（`quickWanted`）**（`search.ts`）:
   - `dictSeeds > 0 && !args.seedsOnly` のとき、`quick` の目標件数を `Math.min(keep1Eff, Math.max(150, Math.round(keep1Eff * 0.6)))`（`300 → 180`）へ削減。
5. **Tier 2-B: `refine` の 2 段階ループ評価（2 周プレスクリーニング → 5 周本評価）**（`search.ts`）:
   - `args.dps && args.dps.loops >= 4` のとき、`refine` バッチをまず `2` 周で高速スクリーニングし、`rankScore >= startRank * 0.80` を通過した有望近傍のみフル周数（`5` 周）で本評価。`r1` と `nextStart`・`stage2` には 5 周の実測値のみを使用。
6. **Tier 2-C: `refine` 予算・劣勢グループ早期打ち切り ＆ `verify` 2 段階絞り込み**（`search.ts`）:
   - `DEFAULT_REFINE_BUDGET = 1600`、`climbGroups` 倍増上限 `1.5`、`DICT_GROUP_RATIO = 0.85`、劣勢グループ（`bestIn < curGlobalBest × 0.92`）は `staleLimit = 1` で早期打ち切り（主力グループは `BEAM = 8 / STALE_LIMIT = 3 / REFINE_BATCH = 200` を維持）。
   - `verify`（`runs2 >= 4` かつ `stage2.length > 12`）は全候補を `runs = 2` で評価後、上位 12 件・暫定 1 位の `90%` 以上・`ownKey` のみ `runs2 = 10` まで追加実行。
7. **Tier 2-D: `neighborsOf` の確定無効近傍事前除外**（`src/utils/rotationSearch/candidates.ts`）:
   - `make()` 内で `CHARGE_REQUIRES_ATTACK` 対象キャラへの裸 `ca`（タルタリヤ弓狙い撃ち・イアンサ `e→ca` 除く）を `calculateRotation` 呼び出し前に除外。

### 見送った施策とその理由
- **探索中ループ数キャップ（`exploreLoops = 3` / `4` を `r1` 評価値に直接採用）**:
  - `exploreLoops = 3` は `furina-vaporize`（`-38.5% / 0.0%`）・`lunar-bloom`（`-37.4% / -0.37%`）では有効だった一方、`raiden-hyper`（`-6.8%`）・`raiden-national`（`-10.1%`）・`keqing-intensify`（`-7.7%`）で初動満タン比重の差により 5 周定常収支と順位が逆転して不採用。`exploreLoops = 4` でも `raiden-hyper` が `-4.9%` 劣化したため不採用とし、2 周プレスクリーニング＋5 周本評価（Tier 2-B）へ置換。
- **`REFINE_BATCH` 縮小（`200 → 120/140`）・`BEAM` 縮小（`8 → 4/6`）・主力 `STALE_LIMIT` 縮小（`3 → 2`）**:
  - `keqing-intensify`（`-10.0%`）や `raiden-hyper`（`-1.2%〜-8.0%`）で山登りの必要近傍・到達ラウンドが削られたため不採用とし、主力グループは `200 / 8 / 3` を維持。
- **`quickPool` / `refine` での `triedMerged` 事前除外**:
  - `pool` の構成順位が変わると `raiden-hyper` で別の局所解（`41.5k`, `-2.8%`）へ誘導されることが判明したため見送り、`sampleCache` による無損失重複回避のみ採用。
- **Tier 3（`evaluate.ts` `simpleScore` 変更）**:
  - 調整後すでにスピアマン相関が改善（`raiden-hyper`: `0.16→0.60`, `furina-vaporize`: `-0.43→-0.06`, `lunar-bloom`: `-0.23→-0.10`, `keqing-intensify`: `-0.17→0.17`）し、全 7 編成の 1 位 DPS 劣化も `0.00〜-0.12%` に収まったため変更不要と判断。

---

## 3. 既存ベンチマーク 7 編成 Before / After 完全比較表

| 編成 | Before時間(s) | After時間(s) | 短縮率(%) | Before 1位DPS | After 1位DPS | DPS差分(%) | スピアマン(Before→After) | energyWaits / truncated | 1位ローテ自然さ判定 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |
| **雷電ハイパー** | 180.4 | 126.2 | **-30.0%** | 42,743 | 42,743 | **0.00%** | `0.16 → 0.60` | 待ちなし / `null` | OK（`雷電[E]→↻万葉[tE hP Q]→ベネット[tE Q]→裟羅[E C Q]→雷電[Q...]` 維持） |
| **international-childe** | 79.4 | 47.6 | **-40.1%** | 13,500 | 13,500 | **0.00%** | `-0.28 → -0.35` | 待ちなし / `null` | OK（`ベネット→香菱→↻万葉→ベネット→タルタリヤ` 維持） |
| **raiden-national** | 331.7 | 223.6 | **-32.6%** | 53,691 | 53,691 | **0.00%** | `0.08 → -0.13` | 雷電:0.3回(1.5s) / `null` | OK（`行秋→ベネット→香菱→雷電` 維持） |
| **keqing-intensify** | 380.2 | 247.7 | **-34.9%** | 73,060 | 73,060 | **0.00%** | `-0.17 → 0.17` | 待ちなし / `null` | OK（`万葉[tE hP]` 定着、無意味 `N×2`/単独 `N` なし） |
| **furina-vaporize** | 268.0 | 149.3 | **-44.3%** | 84,437 | 84,437 | **0.00%** | `-0.43 → -0.06` | 香菱:0.7回(1.7s) / `null` | OK（全員非アタッカーフォールバック・`早柚[Q hE(8.85s)]` 維持） |
| **lunar-bloom** | 496.1 | 317.2 | **-36.1%** | 188,555 | 188,328 | **-0.12%** | `-0.23 → -0.10` | コロンビーナ:1回(0.5s) / `null` | OK（`ニィロウ[E N×2 E]→コロンビーナ→ナヒーダ→ラウマ→コロンビーナ`、`truncated` なし） |
| **sandrone-stellar-conduct** | 200.2 | 150.0 | **-25.1%** | 157,112 | 157,112 | **0.00%** | `-0.16 → -0.01` | 待ちなし / `null` | OK（`サンドローネ[E]` 初動定着、`truncated` なし） |

- **7 編成合計時間**: `1936.0s → 1261.6s`（**-34.8%**）
- **7 編成短縮率 平均**: **34.7%**
- **7 編成短縮率 中央値**: **34.9%**（`keqing-intensify`）

---

## 4. 重量編成スポット 2 編成（アルハイゼン超開花・スカーク凍結）Before / After 比較表

| 編成 | Before時間(s) | After時間(s) | 短縮率(%) | Before 1位DPS | After 1位DPS | DPS差分(%) | スピアマン(Before→After) | energyWaits / truncated | 1位ローテ自然さ判定 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |
| **アルハイゼン超開花** | 492.6 | 302.4 | **-38.6%** | 50,965 | 50,965 | **0.00%** | `0.46 → 0.43` | アルハイゼン:0.2回(1.2s), ナヒーダ:0.9回(0.7s), 行秋:0.2回(3.6s) / `null` | OK（`ナヒーダ[tE Q]→行秋→久岐忍→アルハイゼン` 維持） |
| **スカーク凍結** | 319.1 | 262.9 | **-17.6%** | 92,390 | 93,625 | **+1.34%** | `0.00 → 0.05` | エスコフィエ:0.2回(0.0s), フリーナ:1.8回(0.4s) / `null` | OK（`フリーナ[E D Q]→エスコフィエ[tE Q]→夜蘭[Q N E N]→スカーク[tE N Q N×2 C N×14]`） |

---

## 5. 品質ゲート実行結果

- `npm run lint` (`tsc --noEmit`): 終了コード `0`
- `node scripts/check-knowledge-quality.ts --strict`: `error: 0 件`（`strict チェック合格`）
- `npm run check:knowledge`: `OK: 辞書 136 キャラ（版 1）`
- `npm run check:knowledge-seeds`: `OK: 続きの出場を含む出発点の組み立て`
- `npm run check:rotation-search`: `OK: 割り当て 2 通り・候補 20000 個・評価を通った 1492/20000 個`
- `npm run check:snapshots`: `全 157 並び（プリセット 5 編成を含む）が、保存した結果と同じ`
- `npm run check:dps`: すべて合格
