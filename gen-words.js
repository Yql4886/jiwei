// FINAL generator: 154 kept words (explicit list) + 26 new entries = 180.
import fs from 'node:fs';

const src = fs.readFileSync('server/src/content/words.ts', 'utf8');
const js = src.replace(/^import type .*$/m, '').replace(/:\s*SeedWord\[\]/g, '');
const old = new Map((await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(js))).SEED_WORDS.map((w) => [w.term, w]));

const kept = fs.readFileSync('kept-terms.txt', 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
let extracted = JSON.parse(fs.readFileSync('new-entries-extracted.json', 'utf8').replace(/^\uFEFF/, ''));
// entries already kept (or not in the original file) are not "new"
extracted = extracted.filter((w) => !kept.includes(w.term));
const KEEP_ANYWAY = [];

const TAG_PLAN = {
  // ---- 154 kept words ----
  abandon: ['cet4', 'cet6'], abstract: ['cet6', 'kaoyan'], academic: ['cet4', 'kaoyan', 'ielts'],
  accelerate: ['cet4', 'ielts'], accurate: ['cet4', 'gaokao'], achieve: ['cet4', 'gaokao'],
  acknowledge: ['cet6', 'kaoyan'], adapt: ['cet4', 'kaoyan', 'ielts'], adjust: ['cet4', 'gaokao'],
  advocate: ['cet6', 'kaoyan'], aggregate: ['kaoyan', 'ielts'], allocate: ['kaoyan', 'ielts'],
  alter: ['cet4', 'kaoyan'], alternative: ['cet4', 'cet6', 'ielts'], ambiguous: ['cet6', 'kaoyan'],
  analyse: ['cet4', 'kaoyan', 'ielts'], anticipate: ['cet6', 'kaoyan'], appeal: ['cet4', 'cet6'],
  appreciate: ['cet4', 'gaokao'], approach: ['cet4', 'kaoyan', 'ielts'], appropriate: ['cet4', 'kaoyan', 'ielts'],
  approve: ['cet4', 'gaokao'], assess: ['cet4', 'kaoyan', 'ielts'], assume: ['cet4', 'kaoyan', 'ielts'],
  authority: ['cet4', 'cet6'], benefit: ['cet4', 'gaokao'], capacity: ['cet4', 'kaoyan', 'ielts'],
  category: ['cet4', 'cet6'], challenge: ['cet4', 'gaokao'], circumstance: ['cet6', 'kaoyan'],
  commit: ['cet4', 'kaoyan', 'ielts'], compensate: ['cet6', 'kaoyan'], competent: ['cet4', 'cet6'],
  complex: ['cet4', 'kaoyan', 'ielts'], comprehensive: ['cet6', 'kaoyan', 'ielts'],
  conclude: ['cet4', 'kaoyan', 'ielts'], conduct: ['cet4', 'kaoyan', 'ielts'], conform: ['cet6', 'ielts'],
  consent: ['kaoyan', 'ielts'], consequence: ['cet4', 'kaoyan', 'ielts'], conservative: ['cet6', 'kaoyan'],
  considerable: ['cet4', 'kaoyan'], consist: ['cet4', 'gaokao'], constant: ['cet4', 'kaoyan'],
  consume: ['cet4', 'kaoyan', 'ielts'], context: ['cet4', 'kaoyan', 'ielts'], contradict: ['kaoyan', 'ielts'],
  contribute: ['cet4', 'kaoyan', 'ielts'], convey: ['cet4', 'cet6'], cooperate: ['cet4', 'gaokao'],
  crucial: ['cet6', 'kaoyan', 'ielts'], cultivate: ['cet6', 'kaoyan'], decline: ['cet4', 'kaoyan', 'ielts'],
  define: ['cet4', 'gaokao'], demonstrate: ['cet4', 'kaoyan', 'ielts'], derive: ['cet6', 'ielts'],
  deteriorate: ['kaoyan', 'ielts'], diminish: ['kaoyan', 'ielts'], distinct: ['cet4', 'kaoyan', 'ielts'],
  distinguish: ['cet4', 'kaoyan', 'ielts'], diverse: ['cet6', 'ielts'], domestic: ['cet6', 'ielts'],
  dominate: ['cet6', 'kaoyan'], dramatic: ['cet4', 'gaokao'], eliminate: ['cet6', 'kaoyan', 'ielts'],
  emerge: ['cet4', 'kaoyan', 'ielts'], emphasise: ['cet4', 'cet6'], enhance: ['cet6', 'kaoyan', 'ielts'],
  ensure: ['cet4', 'kaoyan'], essential: ['cet4', 'kaoyan', 'ielts'], establish: ['cet4', 'kaoyan', 'ielts'],
  estimate: ['cet4', 'kaoyan', 'ielts'], evaluate: ['cet6', 'kaoyan', 'ielts'], evident: ['cet4', 'cet6'],
  evolve: ['cet6', 'ielts'], exaggerate: ['cet6', 'kaoyan'], expand: ['cet4', 'gaokao'],
  fundamental: ['cet4', 'kaoyan', 'ielts'], generate: ['cet4', 'kaoyan', 'ielts'], genuine: ['cet6', 'kaoyan'],
  guarantee: ['cet4', 'gaokao'], identical: ['cet4', 'cet6'], illustrate: ['cet4', 'kaoyan', 'ielts'],
  implement: ['cet6', 'kaoyan', 'ielts'], impose: ['cet4', 'kaoyan'], inevitable: ['cet6', 'kaoyan', 'ielts'],
  infer: ['cet6', 'kaoyan'], initial: ['cet4', 'kaoyan', 'ielts'], innovative: ['cet6', 'kaoyan'],
  integrate: ['cet6', 'kaoyan', 'ielts'], intense: ['cet4', 'gaokao'], intervene: ['kaoyan', 'ielts'],
  investigate: ['cet4', 'kaoyan', 'ielts'], justify: ['cet4', 'cet6'], legitimate: ['kaoyan', 'ielts'],
  maintain: ['cet4', 'kaoyan'], manipulate: ['kaoyan', 'ielts'], mechanism: ['cet6', 'kaoyan', 'ielts'],
  modify: ['cet4', 'kaoyan'], monitor: ['cet4', 'kaoyan', 'ielts'], negative: ['cet4', 'gaokao'],
  nevertheless: ['cet6', 'kaoyan'], objective: ['cet4', 'kaoyan', 'ielts'], obtain: ['cet4', 'kaoyan', 'ielts'],
  obvious: ['cet4', 'gaokao'], occur: ['cet4', 'gaokao'], overall: ['cet4', 'cet6'],
  participate: ['cet4', 'gaokao', 'ielts'], persist: ['cet6', 'kaoyan'], phenomenon: ['cet6', 'kaoyan', 'ielts'],
  policy: ['cet4', 'gaokao'], potential: ['cet4', 'kaoyan', 'ielts'], precise: ['cet6', 'kaoyan'],
  predict: ['cet4', 'kaoyan', 'ielts'], preserve: ['cet6', 'kaoyan', 'ielts'], primary: ['cet4', 'gaokao'],
  promote: ['cet4', 'gaokao'], pursue: ['cet6', 'kaoyan'], reinforce: ['cet6', 'kaoyan'],
  reject: ['cet4', 'gaokao'], relevant: ['cet4', 'kaoyan', 'ielts'], rely: ['cet4', 'gaokao'],
  remarkable: ['cet4', 'cet6'], restrict: ['cet6', 'ielts'], retain: ['cet6', 'kaoyan'],
  reveal: ['cet4', 'kaoyan', 'ielts'], sector: ['cet6', 'kaoyan'], significant: ['cet4', 'kaoyan', 'ielts'],
  sole: ['cet6', 'kaoyan'], stable: ['cet4', 'gaokao'], statistics: ['cet4', 'kaoyan', 'ielts'],
  strategy: ['cet4', 'gaokao', 'ielts'], stress: ['cet4', 'gaokao'], sufficient: ['cet4', 'kaoyan', 'ielts'],
  sustain: ['cet6', 'kaoyan', 'ielts'], transform: ['cet4', 'kaoyan', 'ielts'], ultimate: ['cet6', 'kaoyan'],
  undergo: ['cet6', 'kaoyan'], undertake: ['cet4', 'kaoyan'], valid: ['cet4', 'kaoyan'],
  verify: ['kaoyan', 'ielts'], violate: ['kaoyan', 'ielts'], virtual: ['cet4', 'ielts'],
  vital: ['cet4', 'kaoyan', 'ielts'], widespread: ['cet6', 'ielts'], yield: ['cet4', 'kaoyan'],
  // ---- 26 new entries ----
  adverse: ['cet6', 'ielts'], allege: ['kaoyan', 'ielts'], ambition: ['cet4', 'gaokao'],
  apply: ['cet4', 'gaokao'], argue: ['cet4', 'gaokao'], assure: ['cet4', 'cet6'],
  attempt: ['cet4', 'gaokao'], attitude: ['cet4', 'gaokao'], behave: ['cet4', 'gaokao'],
  casual: ['cet4', 'ielts'], clarify: ['cet6', 'ielts'], conflict: ['cet4', 'cet6'],
  consecutive: ['cet6', 'ielts'], currency: ['cet4', 'cet6'], debate: ['cet4', 'gaokao'],
  deliberate: ['cet6', 'kaoyan'], desire: ['cet4', 'gaokao'], determine: ['cet4', 'gaokao'],
  device: ['cet4', 'gaokao'], dispute: ['cet6', 'kaoyan'], edit: ['cet4', 'gaokao'],
  enable: ['cet6', 'kaoyan'], endure: ['cet6', 'kaoyan'], harvest: ['cet6', 'ielts'],
  identify: ['cet4', 'gaokao'], ignore: ['cet4', 'gaokao'], inform: ['cet4', 'gaokao'],
  intellectual: ['cet6', 'kaoyan'], isolate: ['cet4', 'cet6'], justification: ['cet6', 'ielts'],
  magnitude: ['cet6', 'kaoyan'], migrate: ['cet6', 'ielts'], threaten: ['cet4', 'gaokao'],
  witness: ['cet4', 'gaokao'],
  // ---- added so every representative word named in the brief is present ----
  adequate: ['cet6', 'kaoyan', 'ielts'], affect: ['cet4', 'gaokao'],
  annual: ['cet4', 'gaokao'], apparent: ['cet4', 'kaoyan', 'ielts'],
  attribute: ['cet6', 'kaoyan', 'ielts'], collapse: ['cet4', 'kaoyan', 'ielts'],
  constrain: ['kaoyan', 'ielts'],
  emphasise: ['cet4', 'cet6'], enhance: ['cet6', 'kaoyan', 'ielts'], generate: ['cet4', 'kaoyan', 'ielts'],
};

const HAND_NEW = [
  {
    term: 'adequate', phonetic: '/ˈædɪkwət/', pos: 'adj.',
    meaningCn: '足够的，充分的；胜任的',
    meaningEn: 'enough in quantity or good enough in quality for a particular purpose',
    example: 'The old library is no longer adequate for a student body of this size.',
    exampleCn: '就这样的学生规模而言，这座旧图书馆已经不够用了。',
  },
  {
    term: 'affect', phonetic: '/əˈfekt/', pos: 'v.',
    meaningCn: '影响；感动',
    meaningEn: 'to produce a change in someone or something',
    example: 'Long working hours can affect both your sleep and your memory.',
    exampleCn: '长时间工作既会影响睡眠，也会影响记忆力。',
  },
  {
    term: 'annual', phonetic: '/ˈænjuəl/', pos: 'adj.; n.',
    meaningCn: '每年的，年度的；年刊',
    meaningEn: 'happening once every year, or calculated over a period of one year',
    example: 'The company holds an annual meeting to review its performance.',
    exampleCn: '公司每年举行一次年会来回顾业绩。',
  },
  {
    term: 'apparent', phonetic: '/əˈpærənt/', pos: 'adj.',
    meaningCn: '明显的；表面上的',
    meaningEn: 'easy to notice or understand, or seeming true without actually being so',
    example: 'It soon became apparent that the machine needed a complete overhaul.',
    exampleCn: '很快就看得出来，这台机器需要彻底检修。',
  },
  {
    term: 'attribute', phonetic: '/əˈtrɪbjuːt/', pos: 'v.; n.',
    meaningCn: '把……归因于；属性，特征',
    meaningEn: 'to say that something is caused by a particular thing, or a quality of someone',
    example: 'Scientists attribute the shrinking lake to years of low rainfall.',
    exampleCn: '科学家把湖泊缩小归因于连年降雨偏少。',
  },
  {
    term: 'collapse', phonetic: '/kəˈlæps/', pos: 'v.; n.',
    meaningCn: '倒塌；崩溃，瓦解；暴跌',
    meaningEn: 'to fall down suddenly, or to fail completely after a period of weakness',
    example: 'The roof collapsed under the weight of the heavy snow.',
    exampleCn: '屋顶在厚雪的重压下坍塌了。',
  },
  {
    term: 'constrain', phonetic: '/kənˈstreɪn/', pos: 'v.',
    meaningCn: '限制，约束；强迫',
    meaningEn: 'to limit what someone can do or to force them to act in a certain way',
    example: 'A tight budget constrained what the research team could attempt.',
    exampleCn: '紧张的预算限制了研究团队能尝试的范围。',
  },
  {
    term: 'adverse', phonetic: '/ˈædvɜːs/', pos: 'adj.',
    meaningCn: '不利的，有害的',
    meaningEn: 'negative and likely to cause harm or difficulty',
    example: 'Adverse weather forced the fishing boats to stay in the harbour.',
    exampleCn: '恶劣天气迫使渔船留在港口。',
  },
  {
    term: 'allege', phonetic: '/əˈledʒ/', pos: 'v.',
    meaningCn: '断言，指称',
    meaningEn: 'to state that something is true or that someone did wrong, without proof',
    example: 'The report alleges that the factory dumped waste into the river.',
    exampleCn: '该报告指称这家工厂向河里倾倒废料。',
  },
  {
    term: 'argue', phonetic: '/ˈɑːɡjuː/', pos: 'v.',
    meaningCn: '争论；主张，论证',
    meaningEn: 'to give reasons for an opinion, or to disagree with someone in words',
    example: 'Some researchers argue that homework has little effect before age ten.',
    exampleCn: '一些研究者主张，十岁之前作业几乎没有效果。',
  },
  {
    term: 'casual', phonetic: '/ˈkæʒuəl/', pos: 'adj.',
    meaningCn: '随便的；非正式的；临时的',
    meaningEn: 'relaxed and informal, or not permanent and regular',
    example: 'The office allows casual clothes on Fridays and before holidays.',
    exampleCn: '公司允许员工在周五和假期前穿便装。',
  },
  {
    term: 'conflict', phonetic: '/ˈkɒnflɪkt/', pos: 'n.; v.',
    meaningCn: '冲突，矛盾；抵触',
    meaningEn: 'a serious disagreement, or a state in which two things cannot both be true',
    example: 'There is a clear conflict between the two sets of figures.',
    exampleCn: '这两组数字之间存在明显的矛盾。',
  },
  {
    term: 'consecutive', phonetic: '/kənˈsekjətɪv/', pos: 'adj.',
    meaningCn: '连续的，接连的',
    meaningEn: 'following one after another without a break',
    example: 'She worked twelve consecutive days before taking a rest.',
    exampleCn: '她连续工作了十二天才休息。',
  },
  {
    term: 'deliberate', phonetic: '/dɪˈlɪbərət/', pos: 'adj.; v.',
    meaningCn: '故意的；深思熟虑的；仔细考虑',
    meaningEn: 'done on purpose, or to think about something carefully before deciding',
    example: 'The damage to the sign looked deliberate rather than accidental.',
    exampleCn: '标牌上的损坏看起来是故意的，而不是意外。',
  },
  {
    term: 'determine', phonetic: '/dɪˈtɜːmɪn/', pos: 'v.',
    meaningCn: '决定；确定；查明',
    meaningEn: 'to decide something, or to find out the facts about it',
    example: 'The tests will determine whether the water is safe to drink.',
    exampleCn: '这些检测将确定这水是否适合饮用。',
  },
  {
    term: 'device', phonetic: '/dɪˈvaɪs/', pos: 'n.',
    meaningCn: '装置，设备；手段',
    meaningEn: 'a machine or tool made for a particular purpose',
    example: 'This small device measures the moisture in the soil.',
    exampleCn: '这个小装置可以测量土壤中的水分。',
  },
  {
    term: 'dispute', phonetic: '/dɪˈspjuːt/', pos: 'n.; v.',
    meaningCn: '争端，纠纷；争论；质疑',
    meaningEn: 'a serious disagreement, or to argue that something is not true',
    example: 'The two villages settled a long dispute over water rights.',
    exampleCn: '两个村子解决了长期的水权争端。',
  },
  {
    term: 'harvest', phonetic: '/ˈhɑːvɪst/', pos: 'n.; v.',
    meaningCn: '收获，收成；收割',
    meaningEn: 'the crops gathered at the end of a season, or to gather them',
    example: 'A dry summer ruined most of the rice harvest in the south.',
    exampleCn: '干旱的夏天毁掉了南方大部分稻米收成。',
  },
  {
    term: 'identify', phonetic: '/aɪˈdentɪfaɪ/', pos: 'v.',
    meaningCn: '识别，辨认；确认；认同',
    meaningEn: 'to recognise something and say what it is, or to discover who someone is',
    example: 'Witnesses could not identify the driver of the white van.',
    exampleCn: '目击者无法辨认出那辆白色面包车的司机。',
  },
  {
    term: 'intellectual', phonetic: '/ˌɪntəˈlektʃuəl/', pos: 'adj.; n.',
    meaningCn: '智力的，知识的；知识分子',
    meaningEn: 'relating to the ability to think and understand, or a person who works with ideas',
    example: 'The club offers intellectual stimulation outside the normal syllabus.',
    exampleCn: '这个社团提供了课程之外的知识启发。',
  },
  {
    term: 'isolate', phonetic: '/ˈaɪsəleɪt/', pos: 'v.',
    meaningCn: '隔离，孤立；分离出',
    meaningEn: 'to keep someone or something apart from others, or to separate a substance',
    example: 'Doctors isolated the virus and began testing possible treatments.',
    exampleCn: '医生分离出了这种病毒，并开始测试可能的疗法。',
  },
  {
    term: 'justification', phonetic: '/ˌdʒʌstɪfɪˈkeɪʃn/', pos: 'n.',
    meaningCn: '正当理由，辩护',
    meaningEn: 'a good reason that shows an action or decision is reasonable',
    example: 'There is no justification for spending so much on one event.',
    exampleCn: '在一场活动上花这么多钱没有正当理由。',
  },
  {
    term: 'magnitude', phonetic: '/ˈmæɡnɪtjuːd/', pos: 'n.',
    meaningCn: '巨大；重要性；量级',
    meaningEn: 'the great size or importance of something, or its measured level',
    example: 'Few people understood the magnitude of the coming water shortage.',
    exampleCn: '很少有人意识到即将到来的缺水有多严重。',
  },
  {
    term: 'migrate', phonetic: '/maɪˈɡreɪt/', pos: 'v.',
    meaningCn: '迁移，移居；（鸟）迁徙',
    meaningEn: 'to move from one place to another to live or work, or of animals by season',
    example: 'Millions of birds migrate south along this coastline each autumn.',
    exampleCn: '每年秋天数百万只鸟沿着这条海岸线南迁。',
  },
  {
    term: 'threaten', phonetic: '/ˈθretn/', pos: 'v.',
    meaningCn: '威胁，恐吓；危及',
    meaningEn: 'to say that you will harm someone, or to be likely to cause damage',
    example: 'Rising sea levels threaten villages along the whole coast.',
    exampleCn: '海平面上升威胁着整条海岸线上的村庄。',
  },
  {
    term: 'witness', phonetic: '/ˈwɪtnəs/', pos: 'n.; v.',
    meaningCn: '目击者，证人；目睹，见证',
    meaningEn: 'a person who sees an event happen, or to see it yourself',
    example: 'Two witnesses described the same vehicle to the police.',
    exampleCn: '两名目击者向警方描述了同一辆车。',
  },
];

const errors = [];
// a kept term only needs a source object if it is not already authored in HAND_NEW
const HAND_NEW_TERMS = HAND_NEW.map((w) => w.term);
for (const t of kept) {
  if (!old.has(t) && !HAND_NEW_TERMS.includes(t)) errors.push('kept term missing from original file: ' + t);
}
for (const t of kept) if (!TAG_PLAN[t]) errors.push('no tag plan: ' + t);
for (const t of kept) if (extracted.some((w) => w.term === t)) errors.push('term both kept and extracted: ' + t);
for (const [t, tags] of Object.entries(TAG_PLAN)) {
  if (tags.length > 3) errors.push(t + ': >3 tags');
  for (const tag of tags) if (!['cet4', 'cet6', 'kaoyan', 'gaokao', 'ielts'].includes(tag)) errors.push(t + ': bad tag ' + tag);
}
const newTerms = [...extracted, ...HAND_NEW.map((w) => ({ ...w, tags: TAG_PLAN[w.term] }))];
for (const w of newTerms) if (!TAG_PLAN[w.term]) errors.push('no tag plan for new entry: ' + w.term);
const newTermNames = newTerms.map((w) => w.term);
for (const w of newTerms) if (!w.tags || !w.tags.length) errors.push('new entry without tags: ' + w.term);
// no overlap check here: new entries legitimately re-use terms from the first draft,
// they are removed from the kept list instead (they are exactly the terms not kept).
JSON.parse('[]');

const EXTRA_NEW = [
  {
    term: 'emphasise', phonetic: '/ˈemfəsaɪz/', pos: 'v.',
    meaningCn: '强调，着重',
    meaningEn: 'to give special importance or attention to something when speaking or writing',
    example: 'The coach emphasised the importance of rest between training sessions.',
    exampleCn: '教练强调了训练课之间休息的重要性。',
  },
  {
    term: 'generate', phonetic: '/ˈdʒenəreɪt/', pos: 'v.',
    meaningCn: '产生，引起；发电',
    meaningEn: 'to produce something such as energy, income, or interest',
    example: 'The solar panels generate enough power for the whole building.',
    exampleCn: '这些太阳能板发的电足够整栋楼使用。',
  },
].map((w) => ({ ...w, tags: TAG_PLAN[w.term] }));
for (const w of EXTRA_NEW) newTerms.push(w);

const words = [];
for (const t of kept) words.push({ ...old.get(t), tags: TAG_PLAN[t] });
// two slightly-too-short examples from the first draft are rewritten here.
const EXAMPLE_FIX = {
  consent: {
    example: 'No patient was treated without written consent from a family member.',
    exampleCn: '没有家属的书面同意，没有患者接受过治疗。',
  },
  eliminate: {
    example: 'Better hand-washing could eliminate many of the most common infections.',
    exampleCn: '更好的洗手习惯可以消除许多最常见的感染。',
  },
  stable: {
    example: 'The patient is now in a stable condition and breathing without help.',
    exampleCn: '病人目前情况稳定，已能自主呼吸。',
  },
  sole: {
    example: 'She was the sole survivor of the crash that killed nine people.',
    exampleCn: '那场造成九人死亡的撞车事故中，她是唯一的幸存者。',
  },
  monitor: {
    example: 'Doctors monitor his blood pressure twice a day after the operation.',
    exampleCn: '手术之后，医生每天给他测两次血压。',
  },
};
for (const w of words) if (EXAMPLE_FIX[w.term]) Object.assign(w, EXAMPLE_FIX[w.term]);
for (const w of newTerms) words.push(w);
words.sort((a, b) => (a.term < b.term ? -1 : a.term > b.term ? 1 : 0));

const dup = words.map((w) => w.term).filter((t, i, a) => a.indexOf(t) !== i);
if (dup.length) errors.push('duplicates: ' + [...new Set(dup)].join(', '));

const counts = { cet4: 0, cet6: 0, kaoyan: 0, gaokao: 0, ielts: 0 };
for (const w of words) for (const t of w.tags) counts[t]++;

console.log('kept:', kept.length, 'new:', newTerms.length, 'total:', words.length);
console.log('tag counts:', counts);
for (const [k, v] of Object.entries(counts)) if (v < 40) errors.push(`tag ${k} only ${v} (<40)`);
if (words.length !== 180) errors.push('total is ' + words.length + ', expected 180');
if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exit(1); }

const order = ['term', 'phonetic', 'pos', 'meaningCn', 'meaningEn', 'example', 'exampleCn', 'tags'];
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const body = words
  .map((w) => `  {\n${order.map((f) => (f === 'tags'
    ? `    tags: [${w.tags.map((t) => `'${t}'`).join(', ')}],`
    : `    ${f}: '${esc(w[f])}',`)).join('\n')}\n  },`)
  .join('\n');
const out = `import type { SeedWord } from './types.js';

/** 内置词库：四级 / 六级 / 考研 / 高考 / 雅思高频学术词，按 term 字母序排列。 */
export const SEED_WORDS: SeedWord[] = [
${body}
];
`;
fs.writeFileSync('tmp-words.ts', out, 'utf8');
console.log('OK -> tmp-words.ts', out.length, 'chars');
