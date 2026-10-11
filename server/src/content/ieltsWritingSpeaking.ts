/**
 * 雅思写作与口语模考内容（原创）。
 * 写作：Task 1 表格描述 + Task 2 议论文，各含参考范文与中文自查清单。
 * 口语：Part 1 / Part 2 / Part 3 全套题目，附 8 条自评要点。
 * 难度对齐 band 6.5–7.5。
 */

import type { IeltsSpeakingTest, IeltsWritingTest } from './types.js';

/* ---------------- 写作 ---------------- */

export const IELTS_WRITING: IeltsWritingTest = {
  id: 'ielts-writing-1',
  title: '雅思写作模拟（一）',
  tasks: [
    {
      id: 'ielts-w1-t1',
      part: 1,
      minutes: 20,
      minWords: 150,
      prompt:
        'You should spend about 20 minutes on this task.\n\n' +
        'The table below shows the percentage of commuter journeys made by public transport, private car and bicycle in the city of Riverton in 2005, 2010, 2015, 2020 and 2025. The figures for the three modes do not add up to 100% because the remaining share covers walking and other ways of travelling.\n\n' +
        'Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.\n\n' +
        '下表给出 Riverton 市 2005 至 2025 年通勤出行方式占比。请用 150 词以上概述表格的主要特征，并在相关处加以比较：先写概述段点明总体趋势，再分组引用关键数据，不需要给出原因或个人观点。',
      dataTable: {
        caption:
          '表 1：Riverton 市通勤出行方式占比（2005–2025，其余为步行及其他方式）／Table 1: Share of commuter journeys by mode in Riverton, 2005–2025',
        headers: ['年份', '公共交通出行占比', '私家车出行占比', '自行车出行占比'],
        rows: [
          ['2005', '32%', '48%', '12%'],
          ['2010', '35%', '44%', '13%'],
          ['2015', '38%', '40%', '15%'],
          ['2020', '41%', '36%', '18%'],
          ['2025', '45%', '31%', '21%'],
        ],
      },
      model:
        `The table compares the proportion of three main transport modes used by commuters in the city of Riverton between 2005 and 2025.\n\n` +
        `Overall, public transport and cycling both gained ground over the two decades, whereas the private car, although still the most common choice in 2005, steadily lost its dominance.\n\n` +
        `In 2005, nearly half of all journeys to work were made by car (48%), while buses and trains accounted for 32% and bicycles for just 12%. By 2015, the car's share had fallen to 40% and public transport had risen to 38%, with cycling edging up to 15%.\n\n` +
        `Growth was steady rather than sudden: the share of public transport rose by around three percentage points every five years, while car use fell by four points or more over each period. The most striking result came in 2025, when public transport had overtaken the private car, reaching 45% of commuter trips compared with 31% for cars. Cycling also continued to grow, though more modestly, from 15% to 21%.`,
      checklist: [
        '概述段：第一段之后另起一段，用一句话概括总体趋势（公共交通与自行车上升、私家车下降），不要在这一段堆数字。',
        '数据选取：每个阶段只挑 2–3 个最有代表性的数字（如起点、终点、交叉点），其余用 nearly half、a fraction 之类概括，不要逐格抄表。',
        '比较结构：用 while、whereas、compared with、overtake 等把三种出行方式放在一起对比，而不是每种方式各写一句就结束。',
        '时态准确：描述历史数据用一般过去时，跨时间变化用过去完成时（had fallen / had risen），全文保持统一。',
        '词汇多样：gain ground、account for、edge up、share、dominance 等交替使用，避免反复出现 increase 和 decrease。',
        '字数：不少于 150 词；写完数一遍，超出太多就删次要细节，不要为了凑字数把同一信息换个说法再写一次。',
      ],
    },
    {
      id: 'ielts-w1-t2',
      part: 2,
      minutes: 40,
      minWords: 250,
      prompt:
        'You should spend about 40 minutes on this task.\n\n' +
        'Some people believe that governments should spend more money on public transport than on building new roads. To what extent do you agree or disagree?\n\n' +
        'Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.\n\n' +
        '有人认为，政府应把更多资金投入公共交通，而不是修建新道路。你在多大程度上同意或不同意？请给出理由，并结合你了解的例子展开论证。',
      model:
        `In many cities, traffic congestion has become a daily frustration, and governments face a straightforward question: should the next billion be spent on buses and trains, or on extra lanes? While new roads can bring short-term relief, I largely agree that investment in public transport offers greater long-term value, although road spending cannot be abandoned.\n\n` +
        `The strongest argument for prioritising public transport is capacity. A single metro line can move tens of thousands of passengers an hour using a fraction of the land that an equivalent road would consume. Building more lanes, by contrast, tends to attract new drivers until congestion returns, a pattern known as induced demand. Public transport also serves those who cannot drive: students, the elderly and low-income workers who depend on affordable buses to reach jobs and hospitals.\n\n` +
        `Environmental and financial considerations point the same way. Transport is a leading source of urban air pollution, and every commuter persuaded to leave the car at home reduces emissions immediately. Trains and buses are also cheaper to run per passenger once the initial construction is paid for. That said, I would not dismiss road building entirely. Freight, emergency vehicles and residents of remote suburbs still rely on a functioning road network, and neglecting it would shift the problem elsewhere. A sensible balance might direct the bulk of new funding to rail, bus lanes and cycle paths while reserving the remainder for repairing existing roads rather than widening them.\n\n` +
        `In conclusion, although roads remain indispensable, the greater share of public money should go to public transport, because it moves more people with less land, less pollution and lower long-term cost. Governments that treat buses and trains as the backbone of urban mobility and roads as support are likely to build cities that work better for everyone.`,
      checklist: [
        '立场清晰：开头段用一句话明确回答“同意到什么程度”（如 largely agree），并预告两个主体段的论证方向，不要只复述题目。',
        '一段一论点：每个主体段第一句就是主题句，之后按“解释 → 具体例子 → 结果”展开，不要把几个观点挤在一段里罗列。',
        '论证落地：给出可检验的理由（运力、induced demand、空气污染、养护成本等），避免空喊“公共交通很重要”却不解释为什么。',
        '有让步与限定：承认修路仍有必要（货运、急救、远郊居民），再用 That said / however 收回立场，体现思维的平衡。',
        '连接自然：优先使用 while、whereas、by contrast、That said、as a result 等逻辑连接，少用 firstly / secondly / last but not least 这类模板词。',
        '词汇与搭配：prioritise、induced demand、long-term value、reserve ... for 等；注意介词搭配与词性，不要生造词。',
        '语法范围与准确：定语从句、让步状语从句、比较结构、被动语态交替出现，交卷前检查主谓一致、冠词与可数名词单复数。',
        '字数：不少于 250 词；结尾段重新表述立场并收束论点，不要再引入新的理由。',
      ],
    },
  ],
};

/* ---------------- 口语 ---------------- */

export const IELTS_SPEAKING: IeltsSpeakingTest = {
  id: 'ielts-speaking-1',
  title: '雅思口语模拟（一）',
  part1: [
    {
      id: 'ielts-sp1-1',
      topic: '工作与学习',
      questions: [
        'Do you work or are you a student at the moment?',
        'What do you enjoy most about your work or your studies?',
        'Is there anything you would like to change about your daily routine?',
        'How much time do you usually spend working or studying outside normal hours?',
      ],
    },
    {
      id: 'ielts-sp1-2',
      topic: '家乡',
      questions: [
        'Where is your hometown, and how long have you lived there?',
        'What do you like best about the area you come from?',
        'Has your hometown changed much in recent years?',
        'Would you like to settle there in the future? Why or why not?',
      ],
    },
    {
      id: 'ielts-sp1-3',
      topic: '爱好',
      questions: [
        'What do you usually do in your free time?',
        'Have you taken up any new hobbies in the past year or two?',
        'Is there a hobby you have always wanted to try but never got round to?',
        'Do you prefer hobbies you can do on your own or ones you share with other people?',
      ],
    },
    {
      id: 'ielts-sp1-4',
      topic: '天气',
      questions: [
        'What is the weather like in your city at this time of year?',
        'Does the weather ever change your plans for the day?',
        'Which season do you enjoy most, and why?',
        'Have you ever experienced weather that was unusually extreme?',
      ],
    },
    {
      id: 'ielts-sp1-5',
      topic: '科技',
      questions: [
        'How often do you use your phone or computer during the day?',
        'Which piece of technology could you not live without?',
        'Do you think technology has made your life simpler or more complicated?',
        'Is there any new technology you are looking forward to using?',
      ],
    },
  ],
  part2: [
    {
      id: 'ielts-sp2-1',
      cueCard: 'Describe a skill you learned recently.',
      bullets: [
        'what the skill is',
        'when and where you learned it',
        'how you went about learning it',
        'and explain how you felt once you had mastered it',
      ],
      minutes: 2,
    },
    {
      id: 'ielts-sp2-2',
      cueCard: 'Describe a place in your city where you like to relax.',
      bullets: [
        'where this place is',
        'how often you go there',
        'what you usually do there',
        'and explain why it helps you unwind',
      ],
      minutes: 2,
    },
    {
      id: 'ielts-sp2-3',
      cueCard: 'Describe a decision you made that turned out well.',
      bullets: [
        'what the decision was',
        'what made it difficult to decide',
        'who or what helped you make up your mind',
        'and explain why you are glad you chose as you did',
      ],
      minutes: 2,
    },
    {
      id: 'ielts-sp2-4',
      cueCard: 'Describe a piece of advice you received that proved useful.',
      bullets: [
        'who gave you the advice',
        'what situation you were in at the time',
        'whether you followed the advice straight away',
        'and explain how it changed what you did afterwards',
      ],
      minutes: 2,
    },
  ],
  part3: [
    {
      id: 'ielts-sp3-1',
      topic: '技能学习与教育',
      questions: [
        'Why do you think some adults find it harder to learn new skills than children do?',
        'Should schools focus more on practical skills than on academic subjects?',
        'How far can online courses replace traditional classroom teaching?',
        'Do employers today value qualifications more than hands-on experience?',
      ],
    },
    {
      id: 'ielts-sp3-2',
      topic: '城市空间与休闲方式',
      questions: [
        'How important are public spaces such as parks to people living in large cities?',
        'Why do some people prefer to spend their free time at home rather than going out?',
        'What could city governments do to make leisure facilities more accessible?',
        'Has the way people relax changed compared with a generation ago?',
      ],
    },
    {
      id: 'ielts-sp3-3',
      topic: '科技与社会',
      questions: [
        'In what ways has technology changed how family members communicate with each other?',
        'Do the benefits of artificial intelligence outweigh its risks for ordinary workers?',
        'Should there be limits on how much personal data companies are allowed to collect?',
        'How might the way we work be different in twenty years’ time?',
      ],
    },
    {
      id: 'ielts-sp3-4',
      topic: '决策、建议与成长',
      questions: [
        'Are young people today better or worse at making important decisions than previous generations?',
        'Whose advice do people usually trust most: that of family, friends or experts?',
        'Should schools teach students how to make decisions rather than simply giving them answers?',
        'Do you agree that people learn more from their own mistakes than from other people’s advice?',
      ],
    },
  ],
  checklist: [
    '流利度与连贯：Part 1 每题答 2–3 句并给出一点细节；Part 2 尽量说满 2 分钟不长时间停顿。卡壳时用 well、to be honest、that’s a good question 过渡，而不是沉默。',
    '有没有跑题：每个回答都正面回应问题的关键词；Part 2 的 4 个提示要点全部覆盖，不要只展开其中一两个而漏掉其余。',
    '是否用满时间：Part 2 用 1 分钟列提纲（每点写 1–2 个关键词），陈述约 2 分钟；讲到 1 分半若还有点没说完，就加快收尾并补一句总结。',
    '词汇资源：同一话题换用不同表达（如 enjoy、be keen on、get a lot out of），并自然用出 2–3 个地道搭配或习语，不生硬堆砌难词。',
    '语法范围与准确性：主动使用定语从句、条件句、完成时和比较结构；回听时重点检查时态一致、第三人称单数和冠词。',
    '发音：关键词放慢并加重读，句子有升降调而不是平铺直叙；注意 th、v、l 等音的清晰度，词尾辅音不要吞掉。',
    '观点有支撑：每个观点后面补一个具体例子或亲身经历（时间、地点、当时的感受），避免只停在 I think it is good。',
    '自我修正要自然：说错了用 I mean、or rather 轻轻改口就继续，不要反复道歉或从头重讲，保持整体流畅。',
  ],
};
