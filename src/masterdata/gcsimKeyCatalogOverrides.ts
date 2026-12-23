/**
 * gcsim キーの辞書の「手で補う一覧」（フェーズ5 / 5-2b、D10）
 *
 * 自動生成（gcsimKeyCatalog.ts）で決まらないもの・誤るものを、ここで上書きする。
 *   - name: 日本語の表示名（必須）
 *   - nameEn: 英語の表示名（持ち主が無いなど、自動で組み立てられないときだけ）
 *   - kind: 種類の確定（effect = 効果 / cooldown = ユーザーに見せる発動制限 / internal = 内部。名前からの候補を変えるときだけ）
 *   - category: 分類の確定（複数の定義場所にまたがるキーなど。変えるときだけ）
 *   - cooldownOf: CT のとき、どの効果（キー）の CT か
 * キーは gcsim のログに出る名前そのまま（パターンは辞書の表記。例: `a-thousand-floating-dreams-party-*`）。
 * gcsim の更新でキーが無くなったら、`npm run build:catalog` のレポートに出る。
 *
 * 現在の対象: ナヒーダ・ニィロウ・コロンビーナ・ラウマと、その編成の武器・聖遺物・元素共鳴など（5-2b の最初の対象。順次広げる）。
 * 名前は、マスターデータのアクション名・固有天賦名・命ノ星座名・武器名・聖遺物名に合わせた。
 */
import type { AmbiguousKeyPin, KeyOverride } from './gcsimKeyCatalog.ts';

const o = (name: string, extra: Partial<Omit<KeyOverride, 'name'>> = {}): KeyOverride => ({ name, ...extra });

export const KEY_OVERRIDES: Record<string, KeyOverride> = {
  // --- ナヒーダ ---------------------------------------------------------------
  'nahida-e': o('ナヒーダ 元素スキル「所聞遍計」: 蘊種印'),
  'nahida-e-icd': o('ナヒーダ 元素スキル: 三業の因の発動間隔', { kind: 'internal', note: 'skill.go: triKarmaInterval（ダメージの間隔）' }),
  'nahida-e-particle-icd': o('ナヒーダ 元素スキル: 元素粒子の発生間隔'),
  'nahida-q': o('ナヒーダ 元素爆発「心景幻成」'),
  'nahida-q-within': o('ナヒーダ 元素爆発「心景幻成」: 領域内'),
  'nahida-a1': o('ナヒーダ 固有天賦1「浄善摂受明論」'),
  'nahida-a4': o('ナヒーダ 固有天賦2「慧明縁覚智論」'),
  'nahida-c2': o('ナヒーダ 命ノ星座2「正覚善見の根」'),
  'nahida-c2-lunarbloom': o('ナヒーダ 命ノ星座2「正覚善見の根」: 月開花'),
  'nahida-c4': o('ナヒーダ 命ノ星座4「比量現行の茎」'),
  'nahida-c6': o('ナヒーダ 命ノ星座6「大辯円成の実」', { category: 'constellation', note: 'burst.go で登録（元素爆発に付随する効果）' }),
  'nahida-c6-icd': o('ナヒーダ 命ノ星座6「大辯円成の実」: 発動間隔', { kind: 'internal', cooldownOf: 'nahida-c6' }),

  // --- ニィロウ ---------------------------------------------------------------
  'pirouette': o('ニィロウ 元素スキル「七域のダンス」: 旋舞（剣舞・ステップ）状態'),
  'lunarprayer': o('ニィロウ 元素スキル: 祈月'),
  'tranquilityaura': o('ニィロウ 元素爆発「浮蓮のダンス・遠夢聆泉」: 天を滌う水環'),
  'lingeringaeon': o('ニィロウ 元素爆発「浮蓮のダンス・遠夢聆泉」: 遠夢'),
  'nilou-initial-particle-icd': o('ニィロウ 元素スキル: 元素粒子の発生間隔（初撃）'),
  'nilou-pirouette-particle-icd': o('ニィロウ 元素スキル: 元素粒子の発生間隔（旋舞）'),
  'nilou-a1': o('ニィロウ 固有天賦1「落花廻旋の庭」(30秒)'),
  'nilou-a1-em': o('ニィロウ 固有天賦1「落花廻旋の庭」(10秒): 元素熟知'),
  'nilou-a4': o('ニィロウ 固有天賦2「軽やかに舞う永世の夢」'),
  'nilou-c1': o('ニィロウ 命ノ星座1「却月の舞踊」'),
  'nilou-c2-dendro': o('ニィロウ 命ノ星座2「星天の花雨」: 草元素耐性ダウン'),
  'nilou-c2-hydro': o('ニィロウ 命ノ星座2「星天の花雨」: 水元素耐性ダウン'),
  'nilou-c4': o('ニィロウ 命ノ星座4「清漣の音節」'),
  'nilou-c6-cd': o('ニィロウ 命ノ星座6「霜絶の弦歌」: 会心ダメージ', { kind: 'effect', note: 'cd = crit dmg（クールダウンではない）' }),
  'nilou-c6-cr': o('ニィロウ 命ノ星座6「霜絶の弦歌」: 会心率'),

  // --- コロンビーナ -----------------------------------------------------------
  'columbina-skill': o('コロンビーナ 元素スキル「万古の潮汐」'),
  'columbina-gravity': o('コロンビーナ 元素スキル「万古の潮汐」: 引力のさざ波'),
  'columbina-particle-icd': o('コロンビーナ 元素スキル: 元素粒子の発生間隔'),
  'columbina-q': o('コロンビーナ 元素爆発「月明かりの郷愁」'),
  'columbina-q-buff': o('コロンビーナ 元素爆発「月明かりの郷愁」: 強化'),
  'columbina-a1': o('コロンビーナ 固有天賦1「月が呼んだ狂気」'),
  'moonridge-dew-icd': o('コロンビーナ 固有天賦: 月露の蓄積の間隔', { kind: 'internal', cooldownOf: 'moonridge-dew-timer' }),
  'moonridge-dew-timer': o('コロンビーナ 固有天賦: 月露'),
  'columbina-c1-icd': o('コロンビーナ 命ノ星座1「花照らし峰に隠れ入る光」: 発動間隔', { cooldownOf: 'columbina-c1' }),
  'columbina-c2': o('コロンビーナ 命ノ星座2「夜輝かす君と共に在る光」'),
  'columbina-c2-lb': o('コロンビーナ 命ノ星座2: 月開花'),
  'columbina-c2-lc': o('コロンビーナ 命ノ星座2: 月感電'),
  'columbina-c2-lcr': o('コロンビーナ 命ノ星座2: 月結晶'),
  'columbina-c4-icd': o('コロンビーナ 命ノ星座4「花の嵐や雲と木と岩の陰」: 発動間隔', { cooldownOf: 'columbina-c4' }),
  'columbina-c6-lb': o('コロンビーナ 命ノ星座6「暗き夜の月と共に往く道」: 月開花'),
  'columbina-c6-lc': o('コロンビーナ 命ノ星座6「暗き夜の月と共に往く道」: 月感電'),
  'columbina-c6-lcr': o('コロンビーナ 命ノ星座6「暗き夜の月と共に往く道」: 月結晶'),

  // --- ラウマ -----------------------------------------------------------------
  'lauma-a1-ascendant': o('ラウマ 固有天賦1「霜夜に捧ぐ光」: 月兆'),
  'light-for-the-frosty-night': o('ラウマ 固有天賦1「霜夜に捧ぐ光」', { category: 'talent', note: 'skill.go で登録' }),
  'lauma-a4': o('ラウマ 固有天賦2「甘泉に捧ぐ禊」'),
  'lauma-frostgrove-sanctuary': o('ラウマ 元素スキル「聖言のルノ・永夜の眠り」: 霜林の聖域'),
  'lauma-frostgrove-sanctuary-particle-icd': o('ラウマ 元素スキル: 元素粒子の発生間隔'),
  'lauma-skill-shred-dendro': o('ラウマ 元素スキル: 草元素耐性ダウン'),
  'lauma-skill-shred-hydro': o('ラウマ 元素スキル: 水元素耐性ダウン'),
  'moonsong-icd': o('ラウマ 元素スキル: 詠月の発動間隔', { kind: 'internal' }),
  'lauma-spirit-envoy': o('ラウマ 通常攻撃: 精霊の使者'),
  'lauma-burst': o('ラウマ 元素爆発「聖言のルノ・月の心」'),
  'lauma-pale-hymn-burst': o('ラウマ 元素爆発「聖言のルノ・月の心」: 蒼の讃歌'),
  'lauma-pale-hymn-moonsong': o('ラウマ 元素爆発「聖言のルノ・月の心」: 蒼の讃歌・詠月'),
  'lauma-pale-hymn-c6': o('ラウマ 命ノ星座6「我が血と涙を 月に捧げ奉らん」: 蒼の讃歌', { category: 'constellation', note: 'burst.go で登録' }),
  'lauma-c1': o('ラウマ 命ノ星座1「唇よ歌を紡ぎて 詩を織りなせ」', { category: 'constellation', note: 'cons.go と skill.go の両方で登録' }),
  'lauma-c1-icd': o('ラウマ 命ノ星座1: 発動間隔', { cooldownOf: 'lauma-c1' }),
  'lauma-c2-lunarbloom-buff': o('ラウマ 命ノ星座2「北の戒めを綴りて 伝承を語れ」: 月開花'),
  'lauma-c4-icd': o('ラウマ 命ノ星座4「巨熊の力を 恋い慕うこと勿れ」: 発動間隔', { cooldownOf: 'lauma-c4' }),

  // --- ヴォジャニーツァ -------------------------------------------------------
  'vodyanitsa-skill': o('ヴォジャニーツァ 元素スキル「流れる朝のレチタティーヴォ」: 悠久の歌'),
  'vodyanitsa-skill-cryo': o('ヴォジャニーツァ 元素スキル: 氷元素耐性ダウン', { nameEn: 'Vodyanitsa Elemental Skill: Cryo RES Down' }),
  'vodyanitsa-skill-hydro': o('ヴォジャニーツァ 元素スキル: 水元素耐性ダウン', { nameEn: 'Vodyanitsa Elemental Skill: Hydro RES Down' }),

  // --- リンネア ---------------------------------------------------------------
  'linnea-super-power': o('リンネア 元素スキル「ルミのやっふー作戦」: 超級パワー（ルミ）', { nameEn: 'Linnea Elemental Skill: Super Power (Lumi)' }),
  'linnea-standard-power': o('リンネア 元素スキル「ルミのやっふー作戦」: 標準パワー（ルミ）', { nameEn: 'Linnea Elemental Skill: Standard Power (Lumi)' }),
  'linnea-skill-recast': o('リンネア 元素スキル: 再発動受付', { nameEn: 'Linnea Elemental Skill: Recast Window' }),

  // --- 武器 -------------------------------------------------------------------
  'a-thousand-floating-dreams': o('千夜に浮かぶ夢: 元素熟知（自身）'),
  'a-thousand-floating-dreams-party-*': o('千夜に浮かぶ夢: パーティの元素バフ'),
  'khaj-nisut': o('聖顕の鍵: HP'),
  'khaj-nisut-buff': o('聖顕の鍵: 元素熟知（自身）'),
  'khaj-nisut-team-buff': o('聖顕の鍵: 元素熟知（チーム）'),
  'khaj-nisut-icd': o('聖顕の鍵: 発動間隔', { kind: 'internal', cooldownOf: 'khaj-nisut-buff', note: '0.3 秒（効果を重ねる間隔）' }),
  'nocturnes-curtain-call-hp': o('帳の夜曲: HP'),
  'nocturnes-curtain-call-icd': o('帳の夜曲: 発動間隔（18秒）', { cooldownOf: 'nocturnes-curtain-call-buff-hp' }),
  'nocturnes-curtain-call-buff-hp': o('帳の夜曲: HP（12秒）'),
  'nocturnes-curtain-call-buff-cd': o('帳の夜曲: 会心ダメージ（12秒）', { kind: 'effect', note: 'cd = crit dmg（クールダウンではない）' }),
  'skyward-atlas': o('天空の巻: 元素ダメージ'),
  'skyward-atlas-icd': o('天空の巻: 発動間隔（30秒）'),
  'starsealed-cd': o('秘星の聖典: 会心ダメージ', { kind: 'effect', note: 'cd = crit dmg（クールダウンではない）' }),
  'starsealed-em-buff': o('秘星の聖典: 元素熟知（20秒）'),
  'starsealed-ssc-cd': o('秘星の聖典: 星電導会心ダメージ', { kind: 'effect', nameEn: "Starsealed Edict (Dawnstar's Flowing Trail): Stellar-Conduct CRIT DMG", note: 'cd = crit dmg（クールダウンではない）' }),
  'maelstrom-heal-bonus': o('旋流の讃美歌: 与える治療効果'),
  'maelstrom-atkp-bonus': o('旋流の讃美歌: 攻撃力（真実を告げる蜜酒）'),
  'maelstrom-buff': o('旋流の讃美歌: 真実を告げる蜜酒（10秒）'),
  'maelstrom-bonus': o('旋流の讃美歌: 凍結・星拡散強化（5秒）'),
  'breezeborne-refrain-er': o('風に遊ぶ弦: 元素チャージ効率', { nameEn: "Breezeborne Refrain (Viper's Ballad): Energy Recharge" }),
  'thus-lied-the-viper': o('風に遊ぶ弦: 蛇舌の猛毒（12秒）', { nameEn: "Breezeborne Refrain (Viper's Ballad): Thus Lied the Viper (12s)" }),
  'breezeborne-stellar': o('風に遊ぶ弦: 蛇舌の猛毒（星反応ダメージ）'),
  'breezeborne-icd': o('風に遊ぶ弦: 純潔なる者の聖歌 獲得間隔', { kind: 'internal', note: '0.03 秒（効果を重ねる間隔）' }),

  // --- 聖遺物 -----------------------------------------------------------------
  'dm-2pc': o('深林の記憶 2セット'),
  'dm-4pc': o('深林の記憶 4セット: 草元素耐性ダウン'),
  'tom-2pc': o('千岩牢固 2セット'),
  'tom-4pc': o('千岩牢固 4セット'),
  'tom-4pc-icd': o('千岩牢固 4セット: 発動間隔', { kind: 'internal', cooldownOf: 'tom-4pc', note: '0.5 秒' }),
  'silken-moon-2pc': o('月を紡ぐ夜の歌 2セット'),
  'gleaming-moon-devotion-em': o('月を紡ぐ夜の歌 4セット: 元素熟知'),
  'gleaming-moon-devotion-reaction': o('月を紡ぐ夜の歌 4セット: 月兆反応ボーナス'),
  'gd-2pc': o('金メッキの夢 2セット'),
  'gd-4pc': o('金メッキの夢 4セット'),
  'gd-4pc-icd': o('金メッキの夢 4セット: 発動間隔（8秒）', { cooldownOf: 'gd-4pc' }),

  // --- 元素共鳴・システム -----------------------------------------------------
  'hydro-res-hpp': o('元素共鳴（水）: HP', { nameEn: 'Elemental Resonance (Hydro): HP' }),
  'dendro-res-50': o('元素共鳴（草）: 元素熟知（常時）', { nameEn: 'Elemental Resonance (Dendro): Elemental Mastery (always)' }),
  'dendro-res-30': o('元素共鳴（草）: 元素熟知（反応時）', { nameEn: 'Elemental Resonance (Dendro): Elemental Mastery (on reaction)' }),
  'ascendant-gleam': o('月兆: 反応ボーナス（月兆・満輝）', { nameEn: 'Moonsign: Reaction Bonus (Moonsign: Ascendant Gleam)' }),
};

/**
 * 手で補うパターンのキー（gcsim のソースから自動で読めないもの）。自動抽出で同じキーが見つかれば無視する。
 * 翠緑の影4セットの拡散耐性ダウン: `viridescent.go` が `key := "vv" + ele.String()` で組み立て、変数 `key` 経由で登録するため、自動では読めない
 * （接頭辞 `vv` は 2 文字で、パターンの 3 文字以上の条件にも満たない）。
 */
export interface ManualPatternKey {
  /** true のとき、パターンではなく、そのままのキー */
  exact?: boolean;
  /** 種類（既定 effect） */
  kind?: import("./gcsimKeyCatalog.ts").KeyKind;
  key: string;
  elements: string[];
  /** 定義場所のファイル（分類・持ち主を決める） */
  file: string;
  name: string;
  /** 英語の表示名 */
  nameEn?: string;
  durationFrames?: number;
  note?: string;
}

export const MANUAL_PATTERN_KEYS: ManualPatternKey[] = [
  {
    key: 'vv{element}',
    elements: ['cryo', 'electro', 'hydro', 'pyro'],
    file: 'internal/artifacts/viridescent/viridescent.go',
    name: '翠緑の影 4セット: 拡散した元素の耐性ダウン',
    durationFrames: 600,
    note: 'viridescent.go: key := "vv" + ele.String()。拡散した元素（氷・雷・水・炎）の耐性を 40% 下げる（10 秒）',
  },
];

MANUAL_PATTERN_KEYS.push({
  key: 'kazuha-a4-{element}',
  elements: ['cryo', 'electro', 'hydro', 'pyro'],
  file: 'internal/characters/kazuha/asc.go',
  name: '楓原万葉 固有天賦2「風物の詩吟」: 拡散した元素の元素ダメージ+',
  durationFrames: 480,
  note: 'asc.go: swirlfunc が "kazuha-a4-"+key（元素名。変数経由）で登録する。拡散した元素（氷・雷・水・炎）の元素ダメージ+（8 秒）',
});

MANUAL_PATTERN_KEYS.push({
  key: 'wineandsong-*',
  elements: [],
  file: 'internal/weapons/catalyst/wine/wine.go',
  name: 'ダークアレイの酒と詩（千変万化）: スタミナ消費-・攻撃力+（キャラ別のキー）',
  durationFrames: 300,
  note: 'wine.go: fmt.Sprintf("wineandsong-%v", char.Base.Key.String())。通常攻撃が命中するとダッシュのスタミナ消費減（stam mod）、ダッシュ・ダッシュ代替の使用で攻撃力+（stat mod）。どちらも同じキー・5 秒',
});

/**
 * 定義場所が複数の分類にまたがる「曖昧な」キーの、分類の確定（2026-10-01）。
 * 辞書の生成は、gcsim のファイルをパス順に処理する。曖昧なキーの分類はファイル名の順では決まらないので、ここで理由つきで確定する
 * （値は、確定前の辞書の分類。対応表の範囲〔skill / burst / character / attack〕が動かないようにしている）。
 * 新しい曖昧なキーが出たら、`npm run build:catalog` のレポートの「分類が未確定の曖昧なキー」に出るので、ここに追加する。
 */
export const AMBIGUOUS_KEY_CATEGORIES: Record<string, AmbiguousKeyPin> = {
  'alyosha-hunters-mark': { category: 'skill', reason: 'アリョーシャ: スキル（skill.go）が敵に付ける狩人の印（定義もスキル）。凸（cons.go）でも付与する' },
  'a1-icd': { category: 'talent', reason: 'キニチ・クレーの固有天賦1の発動間隔（どちらも asc.go）' },
  'chasca-plunge-available': { category: 'burst', reason: 'チャスカ: 爆発（burst.go）で落下攻撃が可能な窓を開く。スキル終了（skill.go）でも登録' },
  'cyno-q': { category: 'burst', reason: 'セノ: 爆発（burst.go）の冥祭状態（712f）。v2.49.5 の諭示で、スキル（stellar.go の revelationOnSkill）も 379f で同じキーを登録する' },
  'dehya-skill-icd': { category: 'skill', reason: 'ディシア: スキルの発動間隔（内部）。爆発の連撃（burst.go）でも使う' },
  'forest-sanctuary': { category: 'weapon', reason: '森林のレガリア・樹液の刃で共通（持ち主は両方）' },
  'ganyu-c4': { category: 'burst', reason: '甘雨: 爆発（burst.go）の氷の領域内に付く4凸の効果' },
  'kokomiskill': { category: 'talent', reason: '珊瑚宮心海: 固有天賦1（asc.go）。スキル（skill.go）でも登録' },
  'lauma-c1': { category: 'constellation', reason: 'ラウマ: 1凸の効果（cons.go）。スキルでも登録' },
  'lumidouce-case': { category: 'burst', reason: 'エミリエ: 爆発（burst.go）の ルミドゥース・ケース。キャラ共通の設置物の関数（lumidouce.go）でも登録' },
  'lumidouce-scent-reset': { category: 'burst', reason: 'エミリエ: 爆発の ルミドゥース・ケース の芳香（猶予時間）' },
  'millennial-atk%': { category: 'weapon', reason: '終焉を嘆く詩・松韻の響く頃・自由への誓いで共通（持ち主は全員）' },
  'odette-skill-recast': { category: 'burst', reason: 'オデット: 再発動の猶予（burst.go）。スキル（skill.go）でも登録' },
  'odette-snow-swans-dream': { category: 'constellation', reason: 'オデット: 4凸の効果（cons.go）。爆発の後処理（burst.go）でも登録' },
  'omen-debuff': { category: 'burst', reason: 'モナ: 爆発（burst.go）の星異のデバフ。固有天賦（asc.go）が更新する' },
  'paramita': { category: 'burst', reason: '胡桃: 爆発（burst.go）で紫煙状態を終わらせる。スキルが開く状態（skill.go）でも登録' },
  'qiqi-talisman': { category: 'talent', reason: '七七: 固有天賦2（asc.go）の護符。爆発（burst.go）の命中でも登録' },
  'radiance-stellar-swirl': { category: 'character', reason: 'オデット・七七・旅人(氷)の星拡散反応の状態（stellar.go。持ち主は全員）' },
  'skill-particle-icd': { category: 'skill', reason: 'エミリエ・ヨォーヨの粒子の発生間隔（内部）' },
  'skyrider': { category: 'weapon', reason: '天空の傲・天空の刃で共通（持ち主は両方）' },
  'yanfei-seal': { category: 'burst', reason: '煙緋: 緋印（attack.go・skill.go・burst.go で登録。爆発で付与量が増える）' },
};

MANUAL_PATTERN_KEYS.push({
  key: 'ssw-airborne-buff',
  exact: true,
  kind: 'internal',
  elements: [],
  file: 'pkg/reactable/stellarswirl_gadget.go',
  name: '星拡散の渦: 滞空状態',
  nameEn: 'Stellar Swirl vortex: Airborne state',
  durationFrames: 300,
  note: 'stellarswirl_gadget.go: Core.Status.Add(player.StellarSwirlAirborneBuff, 5*60)。星拡散の渦に巻き込まれたときの滞空（5 秒）。キャラの効果ではなく、反応の仕組み上の状態（`Core.Status.Add` は自動抽出の対象外）',
});
