# マスター効果とgcsimキーの対応表（カバレッジ）

作成: 2026-12-14 / gcsim辞書コミット 34604750 / 生成: `npm run coverage:master-effects`

対象は固有天賦・命ノ星座・武器・聖遺物・元素共鳴。アクション効果用の `effect_key_coverage.json` とは別ファイルで管理し、将来統合できる `effects` / `targets` / `links` / `unlinked` 形式を使う。
「未確認」はマスター側の対象またはgcsimキー側の効果について、対応付け・理由付き対象外・保留のいずれも無い状態。

## gcsimキー（1187件）

| 分類 / 状態 | 件数 |
|---|---:|
| artifact / excluded | 56 |
| artifact / linked | 82 |
| burst / linked | 12 |
| character / linked | 6 |
| constellation / excluded | 61 |
| constellation / linked | 293 |
| skill / linked | 12 |
| system / linked | 8 |
| talent / excluded | 30 |
| talent / linked | 184 |
| weapon / excluded | 42 |
| weapon / linked | 401 |

## マスター対象（841件）

| 種別 / 状態 | 件数 |
|---|---:|
| artifact / linked | 52 |
| artifact / unsupported | 3 |
| constellation / linked | 250 |
| constellation / unsupported | 18 |
| resonance / linked | 6 |
| resonance / unsupported | 1 |
| talent / linked | 160 |
| talent / unsupported | 112 |
| weapon / linked | 225 |
| weapon / unsupported | 14 |

## links（1035件）

| 関係 | 件数 |
|---|---:|
| cooldown | 140 |
| effect | 784 |
| extra | 104 |
| resonance | 7 |

## 保留（0件）

なし

## 未確認（0件）

なし

整合性: 孤立リンク 0件
