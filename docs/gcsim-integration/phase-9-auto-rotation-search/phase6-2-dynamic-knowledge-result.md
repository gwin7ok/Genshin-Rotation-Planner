# Phase 6-② 知識辞書の質的進化（装備連動・主要凸分岐・チーム条件 `when` フィルタ）結果レポート

- 基準コミット: `0aef742`（Phase 6-① 完了時点）
- 計測条件: `--knowledge --screen --loops=5`

---

## 1. 追加したスキーマ・シード生成仕様

### 1-1. `src/masterdata/knowledge/types.ts`
`Archetype` へ 100% 後方互換のオプショナル項目を追加：
- `requiresSacrificial?: boolean`: 祭礼シリーズ武器装備時のみ有効
- `when?: ArchetypeCondition`:
  - `elements?: KnowledgeElement[]`（指定元素が各 1 人以上）
  - `onlyElements?: KnowledgeElement[]`（編成全員が指定元素のみ）
  - `minSameElement?: number` / `maxSameElement?: number`（同元素人数の下限/上限）
  - `noOtherAttacker?: boolean`（当人以外の専任アタッカー不在時のみ有効）

### 1-2. `src/utils/rotationSearch/knowledgeSeeds.ts`
- **祭礼シリーズ判定（`SACRIFICIAL_WEAPON_IDS` / `isSacrificialWeapon`）**: `weapons_master_data.json` と照合した 4 種（`11403` 祭礼の剣 / `12403` 祭礼の大剣 / `14403` 祭礼の断片 / `15403` 祭礼の弓）。
- **`when` 条件フィルタと 0 件安全弁**: `applicableArchetypes` で `when` を評価し、絞り込み結果が 0 件となった場合は `when` のみ外した `baseList`（`constellation` / `withCharacters` / `requiresFavonius` / `requiresSacrificial` は維持）へフォールバック。
- **龍殺しの英傑譚（TTDS `14302` / `isTtdsWeapon`）汎用 `slot` 最適化**: `variantsOf` にて、龍殺し装備の非アタッカー（`role !== 'attacker'`）の最終出場 `slot` を、他の非アタッカーより後ろ（`maxSupporterSlot + 1`、かつアタッカー `slot: 40` 手前）へ寄せて ATK +48% バフをメインアタッカーへ確実に渡す。

### 1-3. ビルド・品質監査スクリプト同期
- `scripts/build-knowledge.ts`: `when` の不正元素名・`minSameElement > maxSameElement`・1 未満値の検証を追加。
- `scripts/check-knowledge-quality.ts`: `bad-first-entry` 監査へ `requiresSacrificial` および `when` を追加し、条件付き運用型の `o[0]` 配置を防止。

---

## 2. 辞書を更新したキャラ一覧（`src/masterdata/knowledge/characters.ts`）

| キャラ | 付与・更新した条件 | 変更内容（前後） |
| :--- | :--- | :--- |
| **ニィロウ** (`10000070-hydro`) | `when: { onlyElements: ['hydro', 'dendro'] }` | `#1: E→N×2→E のあと Q` へ開花縛り条件を付与（安全弁付き） |
| **行秋** (`10000025-hydro`) | `requiresSacrificial: true` | `#4: Q→E×2→N（祭礼2連スキル）` を新規追加（計 5 件） |
| **雷電将軍** (`10000052-electro`) | `when: { noOtherAttacker: true }` | `#2: E・Q のあと N3C 連打` へ他専任アタッカー不在条件を付与 |
| **魈** (`10000026-anemo`) | `constellation: { min: 1 }` | `#4: E×3→Q→（ジャンプ→落下）×n（1凸）` を追加（計 5 件） |
| **スクロース** (`10000043-anemo`) | `when: { noOtherAttacker: true }` | `#3: E→Q のあと N2C 連打（ドライバー）` へ他専任アタッカー不在条件を付与 |
| **ディオナ** (`10000039-cryo`) | `requiresSacrificial: true` | `#2: Q→E_HOLD×2（KQM）` へ祭礼限定を付与 |
| **ゴロー** (`10000055-geo`) | `when: { minSameElement: 3 }` | `#2: E→Q のあと N×2→E→Q` へ岩 3 以上条件を付与 |
| **九条裟羅** (`10000056-electro`) | `constellation: { min: 2 }` | `#1: E→Q` を 2 凸以上（烏羽直出し）限定へ整理 |
| **ムアラニ** (`10000102-hydro`) | `when: { maxSameElement: 1 }` | 汎用先頭 `#0` を `E・Q→噛みつき` とし、単水 Q なし型を `#1`（`maxSameElement: 1`）へ配置 |
| **マーヴィカ** (`10000106-pyro`) | `when: { noOtherAttacker: true }` | `#1: E→Q のあと重撃連打` へ他専任アタッカー不在条件を付与 |

※胡桃（1 凸 `N2CD`）・リオセスリ（1 凸 `N5C`）・ファルザン（6 凸単体 `Q`）・申鶴（1 凸 2 チャージ `E→Q→E`）・夜蘭（1 凸 `E×2`）は既存の `constellation` 条件を確認済み。

---

## 3. 条件分岐 5 ケースの実走検証結果（`--knowledge --screen --loops=5`）

| ケース | 所要(s) | groups | 1位 DPS(±SD) | 1位ローテーション | 確認結果 |
| :--- | ---: | ---: | ---: | :--- | :--- |
| **胡桃 0凸 + 行秋西風** | 102.0 | 1 | `30.9k ±1.0k` | `行秋[Q N] → 夜蘭[Q N E N] → 鍾離[hE D N] → 行秋[E D N×2] → 胡桃[E (N C J)×6 N C]` | 0凸 `N1CJ` を自動選択 |
| **胡桃 1凸 + 行秋西風** | 347.6 | 1 | **`37.5k ±1.5k`** | `鍾離[hE] → 行秋[E D N Q N] → 夜蘭[Q N E N] → 胡桃[N E N C D (N×2 C D)×5 ...]` | **+21.4%**、1凸 `N2CD` へ自動切替 |
| **胡桃 0凸 + 行秋祭礼** | 85.2 | 1 | **`33.1k ±1.1k`** | `行秋[Q N] → 夜蘭[Q N E N] → 鍾離[hE D N] → 行秋[E D N×2] → 胡桃[E (N C J)×6 N C]` | 西風比 +2.2k・16.8s 短縮 |
| **リオセスリ 0凸** | 119.2 | 2 | `29.7k ±2.8k` | `楓原万葉[tE hP Q] → ベネット[Q] → 香菱[Q E] → リオセスリ[E N×9 C N×5 C N×2]` | 0凸コンボ |
| **リオセスリ 1凸** | 173.1 | 2 | **`36.5k ±0.8k`** | `ベネット[tE Q] → 香菱[Q E] → リオセスリ[E N×5 C D N×5 C D N×5 C] → 楓原万葉[tE hP]` | **+22.9%**、1凸 `N5C D` へ自動切替 |
| **ムアラニ + スクロース龍殺し** | 83.5 | 4 | `26.5k ±1.1k` | `ムアラニ[Q] → ↻シロネン[E N×2] → マーヴィカ[Q tE] → スクロース[E D] → ムアラニ[E N×5]` | 龍殺し持ちスクロースがムアラニ攻撃直前へ配置 |
| **キィニチ燃焼 (`noOtherAttacker`)** | 340.5 | 3 | `34.1k ±0.6k` | `エミリエ[Q N] → キィニチ[tE] → エミリエ[E] → マーヴィカ[Q tE] → ベネット[tE Q] → エミリエ[N×16]` | ※`エミリエ` の master `roles` に `attacker` が残っていたため 3 グループ化（要観察） |

---

## 4. 既存ベンチマーク 7 編成 回帰確認表（Phase 5-② 比）

| 編成 | Phase 5-② 時間(s) | Phase 6-② 時間(s) | 時間差分 | Phase 5-② DPS | Phase 6-② DPS | DPS差分 | 自然さ判定 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **雷電ハイパー** | 126.2 | 127.9 | +1.3% | 42,743 | 42,743 | **0.00%** | OK（完全一致） |
| **international-childe** | 47.6 | 49.4 | +3.8% | 13,500 | 13,500 | **0.00%** | OK（完全一致） |
| **raiden-national** | 223.6 | 234.7 | +5.0% | 53,691 | 53,691 | **0.00%** | OK（完全一致） |
| **keqing-intensify** | 247.7 | 259.0 | +4.6% | 73,060 | 73,060 | **0.00%** | OK（完全一致） |
| **furina-vaporize** | 149.3 | 154.5 | +3.5% | 84,437 | 84,437 | **0.00%** | OK（完全一致） |
| **lunar-bloom** | 317.2 | 319.0 | +0.6% | 188,328 | 188,328 | **0.00%** | OK（完全一致） |
| **sandrone-stellar-conduct** | 150.0 | 154.3 | +2.9% | 157,112 | 157,112 | **0.00%** | OK（完全一致） |

---

## 5. 品質ゲート実行結果
- `node scripts/build-knowledge.ts` / `--check`: `OK: 辞書 136 キャラ（版 1）`
- `node scripts/check-knowledge-quality.ts --strict`: `error: 0 件`（`bad-first-entry: 0`, `duplicate-shape: 0`, `excessive-length: 0`, `bloat-or-sparse: 0`）
- `npm run lint` (`tsc --noEmit`): 終了コード `0`
- `npm run build` (`vite build`): 成功
- `npm run check:knowledge` / `npm run check:knowledge-seeds`（追加 4 系統テスト含む） / `npm run check:rotation-search` / `npm run check:snapshots`（157 件） / `npm run check:dps`: **すべて合格**
