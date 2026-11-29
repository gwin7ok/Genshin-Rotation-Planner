# Phase 6-③：ブラウザ実環境（4〜8 コア）向け UX 改善 完了レポート

実施日: 2026-11-29

## 1. 実装内容サマリー

### 1-1. 探索エンジン（`src/utils/rotationSearch/search.ts`）
- **探索プリセット定義（`SEARCH_PRESETS`）**:
  - `quick`（クイック）: `keep1: 120, runs1: 1, refineBatch: 100, refineBudget: 280, beamWidth: 6, keep2: 6, runs2: 4, maxCandidates: 20000`
  - `standard`（標準 / `DEFAULT_SEARCH_SETTINGS`）: `keep1: 300, runs1: 1, refineBatch: 200, refineBudget: 1600, beamWidth: 8, keep2: 12, runs2: 10, maxCandidates: 20000`
  - `thorough`（精密）: `keep1: 600, runs1: 2, refineBatch: 200, refineBudget: 2000, beamWidth: 8, keep2: 20, runs2: 10, maxCandidates: 20000`
- **進捗通知拡張（`SearchProgress`）**:
  - `bestDps?: number` / `bestSeconds?: number` / `elapsedMs?: number` を追加し、`quick` / `cross` / `refine` / `verify` の全フェーズで暫定最良結果をリアルタイム通知。
- **途中採用（`SearchArgs.shouldStopEarly` / `SearchOutcome.stoppedEarly`）**:
  - 既存の `shouldCancel`（破棄）に加え、`shouldStopEarly` を追加。呼び出し時、`okAll`（検証済み・探索済み候補プール）に有効な候補が 1 件以上あれば追加の `runs2` 待ちなしで即座に上位 10 件を `status: 'ok', stoppedEarly: true` で返却（0 件時のみ `cancelled`）。

### 1-2. UI・i18n（`src/components/AutoSearchDialog.tsx`・`src/locales/{ja,en}/gcsim.json`）
- **探索プリセット 3 択 UI**（`data-testid="search-preset-quick|standard|thorough"`）:
  - 既定は `standard`（`keep1=300, runs1=1, keep2=12, runs2=10`）。
  - 詳細設定（`<details>`）はデフォルト折りたたみとし、手動編集時は「カスタム」表示へ自動切替。
  - 実行時の並列ワーカー数（`wasmParallelism()`）を UI 上に表示（`coresInfo`）。
- **実行中の暫定 1 位表示・途中採用ボタン**:
  - 経過秒数（`elapsed`）と暫定 1 位 DPS・ローテ秒数（`data-testid="search-best-so-far"`）をリアルタイム表示。
  - 「ここまでの結果で終了」ボタン（`data-testid="search-stop-early"`）を追加し、クリックで `shouldStopEarly` を立てて即座に暫定結果を採用。途中採用時は結果欄に案内バナー（`stoppedEarlyNotice`）を表示。
- **ER 不足診断バナー**:
  - 1 位候補に `truncated` がある場合、警告バナー（`data-testid="search-diag-truncated"`）で元素チャージ効率（ER）不足による周回打ち切りの可能性を通知。
  - 1 位候補の `energyWaits` 合計が `0.5s/周` 以上（または待ち合計 `1.0s` 以上）の場合、注意バナー（`data-testid="search-diag-energy-wait"`）で爆発待ち時間と ER 調整の目安を表示。
- **i18n**: `src/locales/ja/gcsim.json` と `src/locales/en/gcsim.json` の `"search"` 配下に全追加キーを実装（`npm run check:i18n` 通過）。

---

## 2. 4 コア・8 コア環境での速度・精度ベンチマーク（`--knowledge --screen --loops=5`）

計測環境: Node.js WASM ワーカー（`GCSIM_NODE_WORKERS=8` / `4`）、代表 4 編成。

### 8 コア環境（`GCSIM_NODE_WORKERS=8`）

| 編成 | 標準 (`standard`) 時間 | 標準 1位 DPS | クイック (`quick`) 時間 | クイック 1位 DPS | 時間短縮率 | DPS 維持率 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 雷電ハイパー (`raiden-hyper`) | 341.7s | 39,384 ±1,384 | 110.3s | 39,984 ±989 | 3.10x | 101.5% |
| 刻晴激化 (`keqing-intensify`) | 684.3s | 73,060 ±1,260 | 180.7s | 67,612 ±1,161 | 3.79x | 92.5% |
| `furina-vaporize` | 396.9s | 84,437 ±2,498 | 170.9s | 87,806 ±2,533 | 2.32x | 104.0% |
| `lunar-bloom` | 825.9s | 188,328 ±2,556 | 173.0s | 186,611 ±1,247 | 4.77x | 99.1% |
| **平均** | **562.2s** | — | **158.7s** | — | **3.54x** | **99.3%** |

### 4 コア環境（`GCSIM_NODE_WORKERS=4`）

| 編成 | クイック (`quick`) 時間 | クイック 1位 DPS | 8コア比 | 備考（`standard-4c` 実測） |
| :--- | ---: | ---: | ---: | :--- |
| 雷電ハイパー (`raiden-hyper`) | 186.7s | 39,984 ±989 | 1.69x | `standard-4c`: 648.7s / 39,384（3.47x 高速） |
| 刻晴激化 (`keqing-intensify`) | 316.6s | 67,612 ±1,161 | 1.75x | — |
| `furina-vaporize` | 298.7s | 87,806 ±2,533 | 1.75x | — |
| `lunar-bloom` | 297.0s | 186,611 ±1,247 | 1.72x | — |
| **平均** | **274.8s** | — | **1.73x** | — |

### `SEARCH_PRESETS.quick` チューニングのトレードオフ考察
- 初期設定（`keep1: 150, refineBudget: 400, beamWidth: 4`）では 8 コアで 145.1s〜257.2s（平均 215.2s）・`keqing-intensify` 92.5% であった。
- 中間テスト（`keep1: 70, refineBudget: 180, beamWidth: 6`）では 8 コアで 89.0s〜158.7s（平均 117.9s）まで短縮できたものの、`keqing-intensify` が 54,519（74.6%）へ大きく低下した。
- そのため `keep1: 120, refineBatch: 100, refineBudget: 280, beamWidth: 6, keep2: 6, runs2: 4` を採用し、**`standard` 比平均 3.54 倍高速化（8 コア平均 158.7s）かつ平均 DPS 維持率 99.3%** を確保した（4 コア環境や重い編成で 90 秒以内に止めたい場合は「ここまでの結果で終了」の途中採用 UI で即時確定可能）。

---

## 3. キィニチ燃焼 `エミリエ[N×16]` 調査メモ（1点事実確認）

Phase 6-② 申し送りの `06-kinich-burn.json` におけるエミリエの役割設定を確認した：
- `src/data/characters_master_data.json` 上のエミリエ（`10000099-dendro`）：`roles: ['subAttacker']`
- `scratch/partB/06-kinich-burn.json` 上のエミリエ：`roles: undefined`（プリセット固有の役割上書きはなく、マスターの `['subAttacker']` がそのまま使われている。武器 `13513`、凸数 `0`、`artifactSetIds: undefined`）

---

## 4. 品質ゲート実行結果

全項目エラー 0 で通過：
- `npm run check:i18n`: OK（名前空間 13 件・キー 1709 件、未訳 0 件）
- `npm run lint`: OK（`tsc --noEmit`）
- `npm run build`: OK（`vite build` 7.20s）
- `node scripts/check-knowledge-quality.ts --strict`: OK（error 0 件 / warn 8 件）
- `npm run check:knowledge`: OK（辞書 136 キャラ、版 1）
- `npm run check:knowledge-seeds`: OK
- `npm run check:rotation-search`: OK（割り当て・候補生成・プリセット順序・`shouldStopEarly` / `onProgress` ユニットテスト含む）
- `npm run check:snapshots`: OK（全 157 並び一致）
- `npm run check:dps`: OK（すべて合格）
