# Phase 6-⑤：祭礼武器（Sacrificial Series）運用の探索エンジン＆知識辞書 徹底強化 完了レポート

実施日: 2026-11-29

---

## 1. Step 1 監査結果（`src/data/skill_hit_frames.json` ＆ 主力祭礼キャラ辞書）

主力祭礼ユーザー 20 キャラを点検した結果：
- **19 / 20 キャラ**が `skill_hit_frames.json` に有効な `hits` を保持している（例：シトラリ `[20]`、行秋 `[12,36]`、楓原万葉 `e:[10] / e_hold:[33]`、ディオナ `e:[10,11] / e_hold:[34,35,36,37,38]`、夜蘭 `[36]`、珊瑚宮心海 `[24,150,...]` 等）。
- **例外 1 件**：**九条裟羅 (`10000056-electro`)** のみ `e: hits=[]`（E 発動自体にヒット判定がなく追撃の烏羽のみのため、祭礼発動対象外）。
- **長押しスキルの CT 開始位置**：綺良々・早柚・リネットの `e_hold` は `cooldownStart.from = 'holdEnd'` のため、汎用自動派生では `holdEnd` を除外して誤派生を防止。
- 現行辞書件数：ファルザン・ゴロー・リネット・行秋が上限 `5/5`、シトラリ `3/5`、楓原万葉・ディオナ・スクロース・コレイ・北斗・ドリー・夜蘭・綺良々・白朮・重雲が `4/5`、心海・レイラ・七七・早柚・九条裟羅が `3/5`。

---

## 2. 実装したエンジン強化＆辞書更新一覧

### 2-1. 探索エンジン（`src/utils/rotationSearch/knowledgeSeeds.ts`・`candidates.ts`）
- **`sacBase` 優先シード（`combosOf`）**：`sacrificialIcdSeconds(refine) < 25`（R3〜R5）のキャラが編成にいる場合、`requiresSacrificial` 型を優先採用した `sacBase` を `bases` へ追加し、探索初期グループへ確実に投入。**R1〜R2（ICD 26〜30s）では最優先昇格を行わず**、通常候補として `calculateRotation` の CT 判定に委ねる。
- **全キャラ向け「汎用・祭礼 2E 運用型」動的合成（`synthesizeSacrificialArchetypes`）**：
  - 祭礼武器を装備し、辞書に明示 `requiresSacrificial` 型が無いキャラに対し、`charges === 1`・`!mode?.repress`・`!mode?.cooldownAtEnd`・`skill_hit_frames` 有り（`e_hold` は `cooldownStart?.from !== 'holdEnd'`）の条件を満たす場合のみ、`['e', 'q', 'e']`・`['e', 'e', 'q']`（Q なし時は `['e', 'e']`、`e_hold` 時は `['e_hold', 'q', 'e_hold']` / `['e_hold', 'e_hold']`）を動的合成。
  - 非祭礼武器・ヒットフレーム空（九条裟羅等）では一切候補を増やさない。
- **`useOptions`（`candidates.ts`）**：祭礼武器装備の通常スキル持ちキャラに `['e', 'e']` を追加し、`supporter` でも祭礼装備時の `es.length === 2` に限り `q: true` と組み合わせ可能に緩和（非祭礼サポーターは従来通り `es.length <= 1` を維持）。

### 2-2. 知識辞書（`src/masterdata/knowledge/characters.ts` → `public/knowledge/` 再生成）
- **シトラリ (`10000107-cryo`)**：`E→Q→E（祭礼2連スキル）`（`requiresSacrificial: true`、計 `4/5` 件）を追加。
- **楓原万葉 (`10000047-anemo`)**：`E→落下→Q→E→落下（祭礼2連落下）`（`requiresSacrificial: true`、計 `5/5` 件）を追加。
- 既存の **行秋 (`Q→E×2→N`)**・**ディオナ (`Q→E_HOLD×2`)** は維持し、コレイ・北斗・夜蘭・心海等は汎用自動派生により 5 件上限を圧迫せず対応。

---

## 3. 祭礼実戦 5 ケース検証結果（`--knowledge --screen --loops=5`, `standard` プリセット）

| ケース | 所要時間 | 1 位 DPS (±SD) | `energyWaits` | 1 位ローテーション |
| :--- | ---: | ---: | :--- | :--- |
| 1. ゴロゴロ蒸発フリーナ改 (シトラリ祭礼 R5) | 222.1s | **84,437 ±2,498** | 香菱 0.7 回(1.7s) | `フリーナ[E D] → シトラリ[E N Q] → 香菱[Q E D] → フリーナ[Q] → 早柚[Q hE(8.85s)]` |
| 2. 雷電ハイパー (万葉祭礼 R5) | 217.6s | **38,619 ±1,302** | **なし** | `雷電[E] → ↻万葉[tE hP] → ベネット[Q] → 九条裟羅[E C Q] → 万葉[tE hP Q] → 雷電[Q N C...]` |
| 3. 胡桃往生夜行 (行秋祭礼 R5) | 109.3s | **38,870 ±2,437** | 夜蘭 1.8 回(1.4s) | `行秋[Q E×2] → 夜蘭[E C Q N] → 鍾離[hE] → 胡桃[E (N C J)×8]` |
| 4. 汎用自動派生 (夜蘭祭礼 R5) | 100.7s | **36,969 ±3,459** | 夜蘭 1.2 回(0.8s) | `行秋[Q N] → 夜蘭[E×2 Q] → 鍾離[hE D N] → 行秋[E D N×2] → 胡桃[E (N C J)×6 N C]` |
| 5. 低精錬対照 (シトラリ祭礼 R1) | 225.4s | **79,311 ±2,352** | 香菱 0.1 回(1.4s) | `フリーナ[E] → シトラリ[E Q] → 香菱[E Q] → フリーナ[Q] → 早柚[Q hE(10.85s)] → シトラリ[C]` |

- **行秋祭礼 R5** では `行秋[Q E×2]` が自力で 1 位を獲得。
- **夜蘭祭礼 R5**（明示 `requiresSacrificial` なし）では汎用自動派生だけで `夜蘭[E×2 Q]` が 1 位に浮上。
- **シトラリ祭礼 R1**（ICD 30s）では無理な 2E を押し付けず、`シトラリ[E Q]`（1E）を安全に選択。

---

## 4. 既存ベンチマーク 7 編成 回帰確認（`--knowledge --screen --loops=5`）

| 編成 | Phase 6-④ DPS (時間) | Phase 6-⑤ DPS (時間) | DPS 変化 | 1 位自然さ |
| :--- | ---: | ---: | ---: | :--- |
| `raiden-hyper` | 42,743 (131.3s) | 42,743 (152.1s) | **0.00%** | 維持 |
| `furina-vaporize` | 84,437 (171.3s) | 84,437 (199.4s) | **0.00%** | 維持（`hE(8.85s)` 構成が 84.4k で維持） |
| `lunar-bloom` | 187,966 (354.7s) | 187,572 (380.4s) | **-0.21%** | 維持 |
| `sandrone-stellar-conduct` | 157,112 (173.8s) | 157,112 (190.9s) | **0.00%** | 維持 |
| `international-childe` | 13,500 (56.5s) | 13,500 (63.3s) | **0.00%** | 維持 |
| `raiden-national` | 53,691 (254.2s) | 53,691 (284.3s) | **0.00%** | 維持 |
| `keqing-intensify` | 73,060 (284.4s) | 73,060 (312.9s) | **0.00%** | 維持 |

---

## 5. 品質ゲート実行結果

すべてエラー 0 で通過：
- `npm run lint`: OK（`tsc --noEmit`）
- `npm run build`: OK（`vite build` 8.19s）
- `npm run check:i18n`: OK（名前空間 13 件・キー 1709 件、未訳 0 件）
- `node scripts/check-knowledge-quality.ts --strict`: OK（error 0 件 / warn 8 件）
- `npm run check:knowledge`: OK（辞書 136 キャラ、版 1）
- `npm run check:knowledge-seeds`: OK（シトラリ/万葉/行秋祭礼・夜蘭/心海汎用自動派生・九条裟羅除外・R5/R1 `sacBase` 分岐テスト含む）
- `npm run check:rotation-search`: OK（`useOptions` 祭礼サポーターテスト含む）
- `npm run check:snapshots`: OK（全 157 並び一致）
- `npm run check:dps`: OK（すべて合格）
