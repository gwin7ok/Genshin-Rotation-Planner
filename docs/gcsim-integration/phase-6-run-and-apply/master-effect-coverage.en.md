# Master effect ↔ gcsim key coverage

Generated: 2026-12-23 / gcsim dictionary commit f562f01b / by `npm run coverage:master-effects`

Covers passive talents, constellations, weapons, artifacts and elemental resonances. Kept in a separate file from `effect_key_coverage.json` (action effects), using the same `effects` / `targets` / `links` / `unlinked` shape so they can be merged later.
"Unreviewed" means a master target or gcsim key effect that is neither linked, excluded with a reason, nor pending.

## gcsim keys (1193)

| Category / state | Count |
|---|---:|
| artifact / excluded | 56 |
| artifact / linked | 82 |
| burst / linked | 12 |
| character / linked | 6 |
| constellation / excluded | 61 |
| constellation / linked | 297 |
| skill / linked | 12 |
| system / linked | 8 |
| talent / excluded | 30 |
| talent / linked | 186 |
| weapon / excluded | 42 |
| weapon / linked | 401 |

## Master targets (855)

| Type / state | Count |
|---|---:|
| artifact / linked | 52 |
| artifact / unsupported | 3 |
| constellation / linked | 253 |
| constellation / unsupported | 21 |
| resonance / linked | 6 |
| resonance / unsupported | 1 |
| talent / linked | 162 |
| talent / unsupported | 115 |
| weapon / linked | 225 |
| weapon / unsupported | 17 |

## links (1041)

| Role | Count |
|---|---:|
| cooldown | 140 |
| effect | 790 |
| extra | 104 |
| resonance | 7 |

## Pending (0)

None

## Unreviewed (0)

None

Consistency: orphan links 0
