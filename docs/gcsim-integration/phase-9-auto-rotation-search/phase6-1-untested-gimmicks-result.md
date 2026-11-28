# Phase 6-① 既知残件 2 点の整理 ＋ 未踏ギミック帯 9 編成スモークテスト結果レポート

- 基準コミット: `9015a75`（Phase 5-② 完了時点）
- 計測条件: `--knowledge --screen --loops=5`（知識辞書あり・画面相当条件：初動＋ループ 5 周・開始エネルギー満タン・敵粒子 5〜8 秒に 1 個・敵 Lv100 全耐性 10%・`keep1=300, runs1=1, keep2=12, runs2=10, cores=28`）

---

## 1. Part A（スカーク凍結・クロリンデ過負荷）の原因特定と Before / After

Phase 5-② で導入した `candidates.ts` の `CHARGE_REQUIRES_ATTACK` 裸 `ca` 事前除外・`sampleCache`・2 段階ループ評価を適用した状態で再診断した結果、両編成ともすでに大幅に改善していることを確認した。

| 編成 | Phase 5-① 時点 | Phase 6-① 再診断結果 | 残存エラー・改善内容 |
| :--- | :--- | :--- | :--- |
| **スカーク凍結** (`09-skirk-freeze.json`) | `92.4k ±1.4k` / `quickFailed 20.8%` (483/2323) | **`93.6k ±1.6k`** / `quickFailed` **`1.06%`** (`10/946`) | 残り 10 件はすべて `skirk: cannot use skill in seven-phase flash`（1.1% 未満のため `gcsim-quirks.md` へ記録し過学習回避） |
| **クロリンデ過負荷** (`04-clorinde-overload.json`) | `30.4k ±7.3k` / `quickFailed 4.7%` (111/2372) | **`38.1k ±0.6k`** / `quickFailed` **`2.8%`** (`37/1343`) | **+7.7k 向上＆SD `±7.3k → ±0.6k` 解消**（1 位: `フィッシュル[E] → トーマ[E N Q N C] → シュヴルーズ[hE N Q] → フィッシュル[Q] → クロリンデ[...]` で 2 周目オズ途切れ解消）。残り 37 件は `clorinde: need to use attack right before charge`（`2.8%`・`gcsim-quirks.md` へ記録） |

---

## 2. Part B（未踏ギミック帯 9 編成）スモークテスト結果一覧表

| # | 編成名 | 判定 | 王道プローブDPS | 探索1位DPS(±SD) | 所要(s) | quickFailed率＆主エラー | 1周秒 | energyWaits | truncated | 1位ローテーション |
| -: | :--- | :--- | ---: | ---: | ---: | :--- | ---: | :--- | :--- | :--- |
| 1 | **チャスカ混色溶解蒸発** | **OK** | `57.5k ±0.5k` | **`53.3k ±1.5k`** | 219.2 | `0%` (0/768) | 38.7s | シトラリ:0.1回(1.3s), フリーナ:0.3回(0.7s) | なし | `フリーナ[E D] → シトラリ[E Q C] → ベネット[Q N] → フリーナ[Q] → チャスカ[E C×4 E]` |
| 2 | **リネモノパイロ** | **OK** | `28.1k ±4.7k` | **`42.2k ±0.8k`** | 140.6 | `0%` (0/596) | 27.6s | 楓原万葉:1.9回(0.4s), ベネット:0.2回(0.6s) | なし | `鍾離[hE D N] → 楓原万葉[tE hP Q] → ベネット[tE D Q] → 楓原万葉[tE hP] → リネ[C×3 E Q E C×2]` |
| 3 | **ティナリ激化** | **OK** | `37.8k ±0.5k` | **`43.7k ±0.7k`** | 278.1 | `0%` (0/978) | 27.4s | なし | なし | `八重神子[E×3] → ナヒーダ[tE Q] → 鍾離[hE] → ティナリ[E C×3 Q] → 八重神子[E×2 D E] → ティナリ[C×2 E C×3]` |
| 4 | **甘雨燃焼溶解** | **OK** | `17.5k ±2.7k` | **`43.2k ±1.3k`** | 225.1 | `0%` (0/852) | 21.2s | ベネット:0.1回(0.5s) | なし | `ナヒーダ[C] → ↻ディシア[E] → ナヒーダ[tE] → ベネット[N Q] → 甘雨[C×8]` |
| 5 | **魈落下ハイパー(FFXX)** | **OK** | `39.4k ±0.4k` | **`44.3k ±0.9k`** | 239.8 | `0%` (0/917) | 26.1s | なし | なし | `ファルザン[Q] → フリーナ[E D Q] → 閑雲[Q N E lP] → 魈[E×2 Q J hP N J hP N J hP J hP J hP J hP N J hP N]` |
| 6 | **荒瀧一斗岩モノ** | **OK** | `34.6k ±0.9k` | **`38.8k ±1.4k`** | 242.1 | `2.2%` (25/1146: `Saichi Slash into Saichi Slash is invalid`) | 39.9s | なし | なし | `鍾離[hE D] → ゴロー[E Q] → 千織[tE×2] → 荒瀧一斗[Q N E N×3 C×4 N×3 C×4 E C×2]` |
| 7 | **放浪者風キャリー** | **OK** | `9.0k ±0.9k` | **`30.6k ±1.3k`** | 185.8 | `4.7%` (51/1090: `only plunge after skill ends`) | 20.4s | 放浪者:0.6回(1.3s) | なし | `鍾離[N hE D] → ベネット[tE Q] → ファルザン[E Q] → 放浪者[E N×2 C N×2 C N C N×2 C N×2 D C N×2 Q N]` |
| 8 | **リオセスリ溶解** | **Level A → 調整後OK** | `27.1k ±0.4k` | `27.5k` → **`29.7k ±2.8k`** | 128.4 | `0%` (0/601) | 20.8s | ベネット:0.1回(1.6s), 香菱:3回(2.6s), 万葉:1.1回(0.7s) | なし | `楓原万葉[tE hP Q] → ベネット[Q] → 香菱[Q E] → リオセスリ[E N×9 C N×5 C N×2]` |
| 9 | **嘉明落下溶解** | **Level A+B → 修正後OK** | `20.5k ±2.4k` | `12.1k` → **`46.5k ±3.7k`** | 113.6 | `7.9%` → **`0.3%`** (2/578: `high_plunge airborne`) | 17.7s | 嘉明:1.1回(1.2s), 閑雲:0.1回(0.5s), シトラリ:0.1回(0.2s) | なし | `閑雲[E lP Q] → ベネット[Q N tE] → シトラリ[E Q] → 嘉明[E hP Q E hP E hP E hP]` |

- **弓 `aim` 主軸（チャスカ・リネ・ティナリ・甘雨）**: 全 4 編成で `quickFailed 0%`・`aim` 連打正常動作を確認。
- **両手剣特殊重撃（荒瀧一斗）・純落下（魈）・法器浮遊（放浪者）・法器近接拳（リオセスリ）・両手剣スキル落下（嘉明）**: すべて正常動作を確認。

---

## 3. 検出した未知の gcsim 罠・修正一覧

1. **`src/data/plungeRules.ts`（嘉明 `10000092-pyro` の落下前提漏れ修正）**:
   - **原因**: `PLUNGE_RULES` に嘉明が未登録だったため、既定の `AIRBORNE_ONLY`（閑雲 Q 中の `jump` 後のみ許可）が適用され、嘉明の知識シード **`300/300` 件すべてが `嘉明: 落下攻撃の前提` でリジェクト** されていた（結果、`N×3 E N×6` のみ残り `12.1k` に墜落）。
   - **修正**: `'10000092-pyro'` に `low/high: { after: ['skill'], needs: t('messages:plunge.afterLeapSkill') }` を追加。知識シード **`257/300` 件通過**、探索 1 位が **`46.5k`**（`閑雲[E lP Q] → ベネット[Q N tE] → シトラリ[E Q] → 嘉明[E hP Q E hP E hP E hP]`）へ劇的回復。
2. **`docs/genshin-mechanics/gcsim-quirks.md` 追記**:
   - `plungeRules.ts` における嘉明の `after: ['skill']` 登録必須仕様を追記。
   - スカーク（`cannot use skill in seven-phase flash`）、荒瀧一斗（`Saichi Slash into Saichi Slash is invalid`）、放浪者（`only plunge after skill ends`）、クロリンデ（`need to use attack right before charge`）の固有遷移制約を追記。

---

## 4. 回帰確認 ＆ 品質ゲート実行結果
- 探索エンジン本体（`src/utils/rotationSearch/*`・`src/utils/gcsim/*`）は変更なし（`src/data/plungeRules.ts` への嘉明 1 エントリ追加のみ）。
- 品質ゲート（すべて終了コード 0 合格）:
  - `node scripts/check-knowledge-quality.ts --strict`: `error: 0 件`（`strict チェック合格`）
  - `npm run lint` (`tsc --noEmit`): 合格
  - `npm run build` (`vite build`): 合格（`dist/` ビルド成功）
  - `npm run check:knowledge`: `OK: 辞書 136 キャラ（版 1）`
  - `npm run check:knowledge-seeds`: `OK: 続きの出場を含む出発点の組み立て`
  - `npm run check:rotation-search`: `OK: 割り当て 2 通り・候補 20000 個・評価を通った 1492/20000 個`
  - `npm run check:snapshots`: `全 157 並び（プリセット 5 編成を含む）が、保存した結果と同じ`
  - `npm run check:dps`: すべて合格

---

## 5. Phase 6-②（辞書の装備連動・凸分岐・編成条件）への申し送りメモ
1. **嘉明 `Q` 中の `E` CT リセットと `TOLERATED_CT_ISSUES`**:
   - 現在アプリ側の CT 判定が嘉明 `Q`（猊獣回収による `E` CT リセット）を未考慮のため、`E hP Q (E hP)×3` は `ctIssues = 4` でギリギリ通過しているが、4 回目以降（`E hP` ×5 連打等）は CT 違反で弾かれる。
2. **ベネット `E` 抜きの ER 依存（リオセスリ溶解）**:
   - リオセスリ溶解のように裏で香菱が回る編成で、探索が `ベネット[Q]`（粒子なし）を選ぶと香菱の要求 ER が跳ね上がる。編成全体の粒子収支に応じたサポート `E` 維持や ER 連動が今後の改善候補。
3. **凸・武器依存の辞書分岐候補**:
   - **リオセスリ**: 0 凸は 5 秒に 1 回の強化重撃（`N5C` 等）だが、1 凸で N5 後に常時強化重撃が可能（現在の辞書 `#2: 通常5→強化重撃の繰り返し（1 凸）` に `constellation` 分岐を適切に紐付ける余地あり）。
   - **放浪者 / 魈 / リネ / チャスカ**: 編成の自由枠・武器（西風・祭礼・白辰/龍殺し）や凸数（ファルザン 6 凸の `Q` 単独運用 vs 低凸 `E C Q`）による分岐を Phase 6-② で整理する。
