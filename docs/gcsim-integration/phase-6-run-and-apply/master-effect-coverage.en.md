# Master effect ↔ gcsim key coverage

Generated: 2026-12-14 / gcsim dictionary commit 34604750 / by `npm run coverage:master-effects`

Covers passive talents, constellations, weapons, artifacts and elemental resonances. Kept in a separate file from `effect_key_coverage.json` (action effects), using the same `effects` / `targets` / `links` / `unlinked` shape so they can be merged later.
"Unreviewed" means a master target or gcsim key effect that is neither linked, excluded with a reason, nor pending.

## gcsim keys (1187)

| Category / state | Count |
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

## Master targets (841)

| Type / state | Count |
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

## links (1035)

| Role | Count |
|---|---:|
| cooldown | 140 |
| effect | 784 |
| extra | 104 |
| resonance | 7 |

## Pending (0)

None

## Unreviewed (0)

None

Consistency: orphan links 0
