import type { ExamPaper } from './types.js';

/**
 * 大学英语四六级 / 考研 / 高考 模拟卷。
 * 全部题目、完形短文、阅读文章与参考范文均为本项目原创，不取自任何真题或教材。
 */
export const EXAM_PAPERS: ExamPaper[] = [
  /* ==================== 四级模拟卷（一） ==================== */
  {
    id: 'cet4-paper-1',
    type: 'cet4',
    title: '四级模拟卷（一）',
    durationMinutes: 130,
    sections: [
      {
        kind: 'vocab',
        title: '词汇与语法',
        questions: [
          {
            id: 'cet4-v1',
            stem: 'Getting enough sleep is of great ____ to students who are preparing for important exams.',
            options: ['important', 'importance', 'importantly', 'import'],
            answer: 1,
            explanation:
              '固定搭配 "be of great importance to sb" 意为 "对某人极为重要"，介词 of 后面必须接名词，所以选 importance。important 是形容词，不能放在 of 之后；importantly 是副词；import 作名词时指"进口、进口货"，与句意无关。',
          },
          {
            id: 'cet4-v2',
            stem: 'The new library is equipped with air conditioning, comfortable seats ____ free Wi-Fi.',
            options: ['as well as', 'as well', 'besides', 'except for'],
            answer: 0,
            explanation:
              'as well as 是并列连词，可以连接两个并列的名词短语，这里连接 "comfortable seats" 与 "free Wi-Fi"，语义通顺。as well 只能放在句末，不能后接名词；besides 作介词时表"除……之外（还）"，但一般不与前面的并列结构这样搭配；except for 表示"除了……之外（没有）"，与"配套设施齐全"的语义矛盾。',
          },
          {
            id: 'cet4-v3',
            stem: 'Nothing but some old photos ____ left in the drawer after the family moved out.',
            options: ['was', 'were', 'have been', 'are'],
            answer: 0,
            explanation:
              '当主语后面跟 but、except、besides 等短语时，谓语动词与介词前的主语保持一致。"Nothing" 是单数，且主句用一般过去时，所以用 was。were 和 are 都是复数形式，与 Nothing 不一致；have been 既数不一致，时态也与 "after the family moved out" 这一过去语境不符。',
          },
          {
            id: 'cet4-v4',
            stem: 'The manager asked us to ____ the meeting until next Friday because he would be away on business.',
            options: ['put off', 'put up', 'put out', 'put away'],
            answer: 0,
            explanation:
              'put off 意为"推迟"，与 until next Friday、because he would be away 的语境完全吻合。put up 是"搭建、张贴、留宿"；put out 是"熄灭、扑灭"；put away 是"把……收起来、放好"。三个词组都无法与"会议"和"推迟"搭配。',
          },
          {
            id: 'cet4-v5',
            stem: 'The company has decided to ____ the new safety rules across all its factories by the end of the year.',
            options: ['inform', 'perform', 'reform', 'implement'],
            answer: 3,
            explanation:
              'implement 意为"实施、执行（计划、政策、规则）"，与宾语 the new safety rules 搭配最准确。inform 是"通知"，常用 inform sb of sth；perform 是"表演、履行（职责）"；reform 是"改革、改造"，指改变制度本身，而不是落实已有规则。',
          },
          {
            id: 'cet4-v6',
            stem: 'I really appreciate ____ me with my presentation when you were so busy last week.',
            options: ['you to help', 'you help', 'your helping', 'you helped'],
            answer: 2,
            explanation:
              'appreciate 后面只能接动名词，不能接不定式或从句，所以用 your helping，其中 your 是动名词的逻辑主语。you to help 是不定式结构，you help 和 you helped 都是句子形式，都不能作 appreciate 的宾语。四个选项中只有 your helping 符合 appreciate 的搭配要求。',
          },
        ],
      },
      {
        kind: 'cloze',
        title: '完形填空',
        passage:
          'In a small town in the north, a group of retired teachers started an unusual project last spring. They turned an old bus into a mobile library and began to {{1}} free books to villages that had no library at all. The bus visits four villages every week, and each stay lasts two hours. Villagers of all ages {{2}} to welcome it. Children run to the door first, while their grandparents look for books on farming and health. The organisers say the project is not simply about reading. It also {{3}} people who live alone a chance to talk and make friends. In the beginning, money was a serious problem. The teachers paid for the fuel out of their own pockets and {{4}} almost all the books from families in the town. Later, a local company offered to help and the town council gave them a small office to store new books. So far the mobile library has {{5}} more than six thousand visits. The teachers admit that keeping the service going is hard work, but they have no {{6}} of giving it up. "As long as the bus can still move," one of them says, "we will keep driving."',
        blanks: [
          {
            id: 'cet4-c1',
            options: ['lend', 'borrow', 'sell', 'return'],
            answer: 0,
            explanation:
              '句意是把免费的书"借给"没有图书馆的村庄，主语是图书馆一方，所以用 lend（借出）。borrow 是"借入"，方向相反；sell 与 free books 中的 free 矛盾；return 是"归还"，与"开始服务"的语境不符。',
          },
          {
            id: 'cet4-c2',
            options: ['appear', 'hurry', 'refuse', 'pretend'],
            answer: 1,
            explanation:
              '后文写孩子们跑向车门，说明村民是急切地"赶来"迎接，hurry to do sth 表示"急忙做某事"。appear 只表示"出现"，不含急切之意；refuse 与后文欢迎的态度相反；pretend 是"假装"，与全文赞扬的语气冲突。',
          },
          {
            id: 'cet4-c3',
            options: ['denies', 'refuses', 'offers', 'owes'],
            answer: 2,
            explanation:
              'offer sb sth 意为"给某人提供某物"，这里指项目给独居者提供了交谈和交友的机会。deny sb sth 是"拒绝给予"；refuse 不能带双宾语这样使用；owe sb sth 是"欠某人某物"，语义不通。',
          },
          {
            id: 'cet4-c4',
            options: ['wrote', 'collected', 'printed', 'translated'],
            answer: 1,
            explanation:
              '后文说书籍来自镇上的家庭，因此是"募集、收集"了几乎所有的书，collected 最贴切。wrote 指自己写书；printed 指印刷；translated 指翻译，三者都与书从家庭中来的事实不符。',
          },
          {
            id: 'cet4-c5',
            options: ['attracted', 'avoided', 'reduced', 'delayed'],
            answer: 0,
            explanation:
              '数字超过六千，说明流动图书馆"吸引"了大量到访，attracted 与数据逻辑一致。avoided（避开）、reduced（减少）、delayed（延误）都与"取得成绩"的正面语境矛盾。',
          },
          {
            id: 'cet4-c6',
            options: ['idea', 'way', 'plan', 'intention'],
            answer: 3,
            explanation:
              'have no intention of doing sth 是固定搭配，意为"没有做某事的打算"，与后半句"只要车还能开就一直开下去"呼应。idea 通常说 have no idea of 表示"不知道"；way 不说 have no way of giving up；plan 与 no 连用表"没有计划"，不如 intention 贴合"不肯放弃"的决心。',
          },
        ],
      },
      {
        kind: 'reading',
        title: '阅读理解',
        passages: [
          {
            id: 'cet4-p1',
            title: 'Paying with a Phone',
            text: 'Ten years ago, almost everyone in the city carried a wallet. Today, many people leave home with nothing but a smartphone. In supermarkets, restaurants and even street markets, customers simply hold their phones near a small machine, hear a short sound, and walk away with their goods. Nobody counts coins, and nobody waits for change.\n\nThe change has been surprisingly fast. Shop owners like the new way because it is quicker and safer: there is no cash to count at night and no risk of being robbed on the way to the bank. Customers like it because they no longer need to remember passwords for a dozen cards, and because the phone keeps a clear record of every payment. For small businesses that once could not afford card machines, a printed code on the wall is enough to start receiving money. Even elderly shoppers, who were at first unwilling to try anything new, are now used to it.\n\nYet the convenience brings new questions. When money becomes a number on a screen, spending feels less real, and it is easy to pay for things you do not really need. Reports in several countries show that people who pay by phone often spend more each month than those who pay in cash. There are also worries about privacy: every payment leaves a mark, and companies can learn where you go, what you eat and when you sleep.\n\nMost experts agree that digital payment is here to stay. The smarter approach, they suggest, is not to refuse it but to use it with care — set a monthly limit, check the record regularly, and keep a little cash for the days when the network fails.',
            questions: [
              {
                id: 'cet4-r1',
                stem: 'What does the author say about shopping in the city today?',
                options: [
                  'Most shoppers still prefer to pay in coins.',
                  'Many shoppers go out with only a smartphone.',
                  'Shops have stopped accepting bank cards.',
                  'Street markets have closed because of new technology.',
                ],
                answer: 1,
                explanation:
                  '第一段第二句明确写道 "Today, many people leave home with nothing but a smartphone"，与 B 项对应。A 项与 "Nobody counts coins" 相反；C、D 两项文中均未提到，属于无中生有。',
              },
              {
                id: 'cet4-r2',
                stem: 'Why do shop owners welcome phone payment according to the passage?',
                options: [
                  'It lets them avoid counting cash and the risk of robbery.',
                  'It helps them sell goods at higher prices.',
                  'It saves them the cost of hiring assistants.',
                  'It makes their shops look more modern.',
                ],
                answer: 0,
                explanation:
                  '第二段指出商家喜欢新方式是因为 "there is no cash to count at night and no risk of being robbed"，正好对应 A 项。B、C、D 三项在原文中都没有依据。',
              },
              {
                id: 'cet4-r3',
                stem: 'What is one problem mentioned about paying by phone?',
                options: [
                  'The machines often break down.',
                  'It is hard to find a printed code.',
                  'People may spend more than they plan to.',
                  'Banks refuse to record such payments.',
                ],
                answer: 2,
                explanation:
                  '第三段说花钱"feels less real, and it is easy to pay for things you do not really need"，并引用报告指出手机支付者每月花得更多，对应 C 项。A、B、D 在原文中均无对应信息。',
              },
              {
                id: 'cet4-r4',
                stem: 'What does the word "mark" in Paragraph 3 most probably mean?',
                options: ['A printed sign', 'A record or trace', 'A high score', 'A price tag'],
                answer: 1,
                explanation:
                  '该句接着说公司能够知道你去了哪里、吃了什么，说明每次支付都会"留下痕迹、留下记录"，因此 mark 指记录或痕迹，选 B。A 项"印刷标志"、C 项"分数"、D 项"价签"都与隐私担忧的语境不符。',
              },
              {
                id: 'cet4-r5',
                stem: 'What do most experts suggest?',
                options: [
                  'Refusing digital payment completely.',
                  'Returning to cash for all daily purchases.',
                  'Using digital payment carefully with limits.',
                  'Asking the government to control payment companies.',
                ],
                answer: 2,
                explanation:
                  '末段说专家建议 "not to refuse it but to use it with care — set a monthly limit, check the record regularly"，即谨慎使用并设定限额，选 C。A、B 两项与"不要拒绝它"直接矛盾；D 项在原文中没有提到。',
              },
            ],
          },
        ],
      },
      {
        kind: 'translation',
        title: '翻译',
        prompt:
          '近年来，越来越多的中国年轻人开始利用周末参加各种兴趣课程，从陶艺、摄影到烹饪。他们中的许多人表示，这样做并不是为了求职，而是为了缓解工作压力、结识新朋友。专家认为，这种学习方式有助于人们保持对生活的好奇心，但也提醒年轻人不要安排得太满，以免休息时间被进一步压缩。',
        reference:
          'In recent years, more and more young Chinese people have begun to take all kinds of interest courses at weekends, ranging from pottery and photography to cooking. Many of them say they do so not to find a better job, but to relieve the pressure of work and make new friends. Experts believe that this way of learning helps people keep their curiosity about life, but they also remind young people not to fill their schedules too tightly, in case their time for rest is further reduced.',
        keyPoints: [
          '"近年来"可译为 In recent years，句子宜用现在完成时 have begun to。',
          '"利用周末参加"可处理为 take ... courses at weekends，动词搭配要地道。',
          '"从……到……"用 ranging from ... to ... 作插入语，避免逐字直译。',
          '"不是……而是……"要用 not to ... but to ... 的平行结构，保持形式一致。',
          '"缓解工作压力"译为 relieve the pressure of work，不要写成 reduce work pressure 之类的生硬搭配。',
          '"以免……被进一步压缩"用 in case 引导的从句或 so that ... not 结构，注意被动语态 further reduced。',
        ],
      },
      {
        kind: 'writing',
        title: '写作',
        prompt:
          'Directions: Write an essay of about 120 words on the topic "The Most Useful Skill I Have Learned". You should state what the skill is, explain how you learned it, and describe how it has helped you. Write your essay on the Answer Sheet.',
        minWords: 120,
        reference:
          'The most useful skill I have learned is touch typing. Two years ago I typed with only two fingers and often lost my train of thought while hunting for letters. A roommate suggested a free online course with twenty short lessons, so I practised for fifteen minutes every evening before bed. At first my speed dropped and I made more mistakes, which was frustrating. After a month, however, my fingers began to find the keys by themselves.\n\nThe skill has changed my daily life in several ways. I can now take notes in class without missing what the teacher says, and writing a three-page report takes me half the time it used to. More importantly, fast typing gives my ideas room to flow: I no longer forget a thought while struggling with the keyboard. This small skill, learned in fifteen minutes a day, has saved me hundreds of hours and made studying far less tiring.',
        checklist: [
          '是否在第一段就点明了这项技能是什么，而不是让读者猜。',
          '是否交代了学习过程（时间、方法、遇到的困难），使叙述有细节。',
          '是否具体说明了这项技能带来的好处，避免只说 "it is very useful"。',
          '全文是否达到 120 词左右，各段比例是否均衡。',
          '时态是否统一（学技能用过去时，现在的影响用现在时）。',
          '是否检查了主谓一致、冠词和拼写等细节错误。',
        ],
      },
    ],
  },

  /* ==================== 六级模拟卷（一） ==================== */
  {
    id: 'cet6-paper-1',
    type: 'cet6',
    title: '六级模拟卷（一）',
    durationMinutes: 130,
    sections: [
      {
        kind: 'vocab',
        title: '词汇与语法',
        questions: [
          {
            id: 'cet6-v1',
            stem: 'The two research teams arrived at strikingly different conclusions from what was, ____ speaking, the same set of data.',
            options: ['strictly', 'roughly', 'barely', 'merely'],
            answer: 1,
            explanation:
              'roughly speaking 是固定短语，意为"大致说来、粗略地说"，句意是两个团队处理的基本是同一组数据。strictly speaking 意为"严格说来"，与"结论不同"这一让步语气不合；barely（几乎不）和 merely（仅仅）不能与 speaking 构成这个惯用短语。',
          },
          {
            id: 'cet6-v2',
            stem: 'The committee has drawn up a ____ schedule for the whole project so that each stage can be checked on time.',
            options: ['flexible', 'sensible', 'comprehensive', 'controversial'],
            answer: 2,
            explanation:
              '后半句说每个阶段都能按时检查，说明这张进度表覆盖了整个项目，comprehensive（全面的、综合的）最符合逻辑。flexible（灵活的）与"便于按时检查"的严格性相悖；sensible 只表示"明智的"，没有"覆盖全面"之意；controversial（有争议的）是贬义，与全句肯定的语气不符。',
          },
          {
            id: 'cet6-v3',
            stem: 'The report ____ the recent decline in sales to the sudden rise in raw material costs.',
            options: ['attributes', 'contributes', 'distributes', 'substitutes'],
            answer: 0,
            explanation:
              'attribute A to B 意为"把 A 归因于 B"，这里把销量下降归因于原材料成本上升，搭配和语义都准确。contribute to 意为"促成、有助于"，主语应是原因而不是报告；distribute 是"分发、分配"，substitute 是"用……替代"，两者都不能带 to 表示归因。',
          },
          {
            id: 'cet6-v4',
            stem: 'Applicants who fail to meet the ____ requirements will not be invited to the interview.',
            options: ['available', 'eligible', 'reliable', 'remarkable'],
            answer: 1,
            explanation:
              'eligible 意为"符合资格的、具备条件的"，与 applicants、requirements 搭配最准确，说明不符合资格要求的人不会获邀面试。available 指"可获得的"，reliable 指"可靠的"，remarkable 指"显著的"，都不能修饰"报名资格"这一含义，也无法与 fail to meet 构成合理搭配。',
          },
          {
            id: 'cet6-v5',
            stem: 'The new policy is intended to ____ the gap between urban and rural schools rather than widen it.',
            options: ['narrow', 'expand', 'shorten', 'tighten'],
            answer: 0,
            explanation:
              'narrow the gap 是固定搭配，意为"缩小差距"，且与 rather than widen it 形成对比，语义严谨。expand 意为"扩大"，与 rather than widen 的意图完全相反；shorten 一般用于缩短时间或长度，不与 gap 搭配；tighten 是"收紧（规则、措施）"，同样不能修饰差距。',
          },
          {
            id: 'cet6-v6',
            stem: '____ the heavy rain, the outdoor concert was held as planned and attracted thousands of listeners.',
            options: ['In spite of', 'Because of', 'Thanks to', 'Owing to'],
            answer: 0,
            explanation:
              '前后是让步关系：下着大雨，音乐会却照常举行，因此用 In spite of（尽管）。Because of、Thanks to、Owing to 都表示原因，若填入则意味着大雨促成了演出，与 as planned 的逻辑冲突。',
          },
        ],
      },
      {
        kind: 'cloze',
        title: '完形填空',
        passage:
          'Anyone who has waited for a bus knows that what we see around us changes how we feel. For years this idea was no more than a(n) {{1}} among designers, but recent studies have given it solid support. Researchers in the Netherlands compared two hospital wards. In one, the walls were painted in bright colours and music played all day; in the other, the staff simply allowed patients to see the garden and to control their own lights. Surprisingly, patients in the second ward recovered faster.\n\nThe lesson is not that colour is {{2}}. It is that good design should be {{3}} to the needs of the people who use the space. A waiting room with a soft carpet and a clear timetable may look plain, but it quietly reduces the stress that visitors bring with them. This is a {{4}} case of how small details influence behaviour.\n\nSome architects still treat such details as luxuries. Yet a growing number of firms are changing their {{5}}. They now invite nurses, teachers and cleaners to comment on their plans before the first brick is laid. The results are often {{6}}: hospitals report calmer patients, and schools report fewer quarrels in the corridors.',
        blanks: [
          {
            id: 'cet6-c1',
            options: ['theory', 'habit', 'order', 'rule'],
            answer: 0,
            explanation:
              'no more than a theory 意为"不过是一种理论"，与后面 recent studies have given it solid support（近期研究提供了有力支持）形成对比，说明这一想法原先缺乏实证。habit、order、rule 都无法表达"未经证实的看法"这一含义，也与下文提到研究支持不呼应。',
          },
          {
            id: 'cet6-c2',
            options: ['expensive', 'colourful', 'useless', 'popular'],
            answer: 2,
            explanation:
              '上文说第二间病房只是让病人看到花园、自己控制灯光，却恢复得更快；下文又说"关键在于设计要符合使用者的需求"，可见作者的意思是"并非色彩本身没用"，而是设计要贴切。若填 colourful，则否定的是颜色这一元素本身，与第一段第一种病房的对比重点不符。',
          },
          {
            id: 'cet6-c3',
            options: ['related', 'respond', 'resistant', 'relevant'],
            answer: 3,
            explanation:
              'be relevant to sth 意为"与……相关、切合……"，这里指好设计应当切合使用者的需求。related 后面要接 to 并缺系动词，语法上不成立；respond 是动词，不能放在 be 之后；resistant to 意为"对……有抵抗力的"，语义相反。',
          },
          {
            id: 'cet6-c4',
            options: ['rare', 'perfect', 'rough', 'strange'],
            answer: 1,
            explanation:
              '候诊室用地毯、时刻表这类朴素设计有效减轻了来访者的紧张，这是一个"完美的例证"，a perfect case 与 of how small details influence behaviour 搭配自然。rare（罕见的）、rough（粗略的）、strange（奇怪的）都与"典型例证"的语气不符。',
          },
          {
            id: 'cet6-c5',
            options: ['plans', 'rooms', 'staff', 'minds'],
            answer: 3,
            explanation:
              '下文说这些公司现在会邀请护士、教师和清洁工在动工前提意见，说明它们的观念发生了变化，change one\'s mind 是"改变主意、转变观念"的固定表达。plans 与 rooms 都是具体对象，staff 是人员，都不能与 change their 构成"观念转变"之意。',
          },
          {
            id: 'cet6-c6',
            options: ['costly', 'measurable', 'encouraging', 'temporary'],
            answer: 2,
            explanation:
              '冒号后面列举的是"病人更平静、走廊里争吵更少"，这些都是令人鼓舞的成果，故选 encouraging。costly（昂贵的）、measurable（可衡量的，与冒号后面的具体描述重复且不搭）、temporary（暂时的）都无法与这两条正面结果对应。',
          },
        ],
      },
      {
        kind: 'reading',
        title: '阅读理解',
        passages: [
          {
            id: 'cet6-p1',
            title: 'The Price of Convenience Food',
            text: 'Few changes in the past half century have reshaped daily life as quietly as the rise of convenience food. A generation ago, a family meal usually began with someone peeling vegetables; today it may begin with a phone call and a knock at the door. The shift has been welcomed for obvious reasons. It has freed millions of people, women above all, from hours of unpaid work and has made it possible for single households to eat a hot dinner without owning a single pan.\n\nThe costs, however, are easier to measure than to feel. Studies that follow large groups of people over many years repeatedly find that diets built on highly processed products are linked to higher rates of heart disease and diabetes. What makes the problem hard to solve is that the harm does not appear on the day of purchase. A cheap ready meal is not dangerous in the way that spoiled meat is dangerous; it simply makes a small, invisible withdrawal from a person\'s health, year after year.\n\nCritics of the food industry therefore argue that information alone will not change behaviour. Labels and warnings, they point out, have been tried for decades, yet shoppers still choose on the basis of price and time. In their view, only two kinds of policy have shown real results: making fresh food cheaper, and making the healthy option the easy option — for instance by putting fruit, not crisps, beside every till.\n\nOthers are less pessimistic. They note that the same technology that produced the ready meal can also produce a fresh salad in a sealed box, and that the market for low-salt and low-sugar products has grown faster than any other part of the food business. Habits, they insist, do change — but usually when convenience and health point in the same direction rather than opposite ones.',
            questions: [
              {
                id: 'cet6-r1',
                stem: 'What does the author emphasise about the rise of convenience food in Paragraph 1?',
                options: [
                  'It was opposed by most families.',
                  'It mainly benefited single households.',
                  'It freed many people from unpaid kitchen work.',
                  'It made home cooking completely impossible.',
                ],
                answer: 2,
                explanation:
                  '第一段指出这一变化 "has freed millions of people, women above all, from hours of unpaid work"，与 C 项一致。A 项与 "has been welcomed" 相反；B 项把文中顺带提到的单身家庭当成主要受益者，属于缩小范围；D 项"完全不可能"过于绝对，原文并未这样说。',
              },
              {
                id: 'cet6-r2',
                stem: 'Why is the health problem caused by processed food hard to deal with?',
                options: [
                  'Its damage appears only gradually over the years.',
                  'Doctors disagree about its causes.',
                  'It affects only a small number of people.',
                  'The harm can be reversed by taking medicine.',
                ],
                answer: 0,
                explanation:
                  '第二段说明危害 "does not appear on the day of purchase"，而是 "makes a small, invisible withdrawal from a person\'s health, year after year"，即危害是逐年累积、不易察觉的，故选 A。B、C、D 三项在原文中都没有依据。',
              },
              {
                id: 'cet6-r3',
                stem: 'What do critics of the food industry believe?',
                options: [
                  'Food labels should be printed in larger type.',
                  'Consumers need better education about nutrition.',
                  'Price and convenience drive shoppers more than information.',
                  'Supermarkets should stop selling processed products.',
                ],
                answer: 2,
                explanation:
                  '第三段说批评者认为 "information alone will not change behaviour"，因为 "shoppers still choose on the basis of price and time"，即价格与便利比信息更能左右购买，选 C。A、B 都是加强信息手段，正是批评者所否定的；D 项原文没有提出。',
              },
              {
                id: 'cet6-r4',
                stem: 'Which measure is mentioned as having produced real results?',
                options: [
                  'Printing warnings on the front of packets.',
                  'Making the healthy choice the easy choice.',
                  'Banning advertisements for ready meals.',
                  'Taxing imported food products.',
                ],
                answer: 1,
                explanation:
                  '第三段明确说只有两类政策真正见效，其一是让新鲜食品更便宜，其二是 "making the healthy option the easy option"，并以在收银台旁摆水果为例，因此选 B。A 项正是文中说"试了几十年"却效果有限的做法；C、D 两项文中未提及。',
              },
              {
                id: 'cet6-r5',
                stem: 'What is the view of those who are less pessimistic?',
                options: [
                  'The food industry will disappear within a generation.',
                  'Habits change when health and convenience agree.',
                  'Consumers should cook all their meals at home.',
                  'Technology can never improve the quality of food.',
                ],
                answer: 1,
                explanation:
                  '末段最后一句指出习惯确实会改变，但 "usually when convenience and health point in the same direction rather than opposite ones"，与 B 项吻合。A、C、D 三项都与该段"技术同样可以做出新鲜沙拉""低盐低糖市场增长最快"的论述相反或无依据。',
              },
            ],
          },
        ],
      },
      {
        kind: 'translation',
        title: '翻译',
        prompt:
          '中国的许多城市正在把废弃的工业区改造成文化创意园区。老厂房被保留下来，改作美术馆、书店和小剧场，周末常常吸引大量年轻人。支持者认为，这种做法既保护了城市记忆，又为艺术家提供了租金低廉的空间。不过也有人担心，一旦园区变得热门，租金上涨，原本在这里创作的艺术家反而会被挤走。',
        reference:
          'Many Chinese cities are turning abandoned industrial areas into cultural and creative parks. Old factory buildings are preserved and converted into art galleries, bookshops and small theatres, which often attract large numbers of young people at weekends. Supporters argue that this practice not only protects the memory of the city but also provides low-rent space for artists. Some people, however, worry that once such parks become popular and rents rise, the very artists who used to work there will be squeezed out.',
        keyPoints: [
          '"把……改造成……"用 turn ... into ... 或 convert ... into ...，注意转换为被动语态时保留介词 into。',
          '"被保留下来，改作……"可合并为 are preserved and converted into ...，避免重复主语。',
          '"既……又……"用 not only ... but also ... 结构，注意两部分形式对称。',
          '"城市记忆"译为 the memory of the city 或 the city\'s memory，不宜直译为 city memory。',
          '"租金低廉的空间"译为 low-rent space 或 space with low rent，形容词搭配要地道。',
          '"反而会被挤走"含转折强调，可用 the very artists who ... will be squeezed out，the very 起到强调作用。',
        ],
      },
      {
        kind: 'writing',
        title: '写作',
        prompt:
          'Directions: Write an essay of about 150 words on the topic "Should College Students Take a Gap Year Before Starting University?". You should state your position clearly, give at least two reasons, and consider the opposite view briefly. Write your essay on the Answer Sheet.',
        minWords: 150,
        reference:
          'Whether young people should delay university by a year has long divided parents and educators. In my view, a well-planned gap year is worth taking, provided that it has a clear purpose.\n\nThe strongest argument for a gap year is that it gives students time to discover what they actually want to study. Many eighteen-year-olds choose a major simply because it sounds respectable, then spend four years regretting the choice. Working, volunteering or travelling for a few months can reveal where their real interests lie, and a student who returns with a clear goal studies far more seriously. A second benefit is personal growth. Living on a modest budget, negotiating with strangers and solving practical problems build a kind of confidence that no classroom can supply.\n\nOpponents warn that a year away may break the study habit or become an expensive holiday. This risk is real, yet it can be reduced by careful planning: a written budget, a fixed timetable and a concrete task such as learning a language. A gap year is not a pause in education; done properly, it is part of it.',
        checklist: [
          '开头是否明确表明立场，而不是含糊地罗列双方观点。',
          '是否给出至少两条具体理由，并用例子或细节支撑。',
          '是否用一段简要提及反方观点并作出回应，体现思辨。',
          '段落之间是否有清晰的衔接词（In my view / The strongest argument / Opponents warn 等）。',
          '全文是否达到 150 词左右，句式是否有长短变化。',
          '是否检查了拼写、冠词、主谓一致以及 provided that 等结构的正确性。',
        ],
      },
    ],
  },

  /* ==================== 考研英语模拟卷（一） ==================== */
  {
    id: 'kaoyan-paper-1',
    type: 'kaoyan',
    title: '考研英语模拟卷（一）',
    durationMinutes: 180,
    sections: [
      {
        kind: 'vocab',
        title: '词汇与语法',
        questions: [
          {
            id: 'kaoyan-v1',
            stem: 'The author\'s argument is ____ by a series of case studies drawn from three continents.',
            options: ['corroborated', 'constrained', 'contradicted', 'compensated'],
            answer: 0,
            explanation:
              'corroborate 意为"证实、印证"，句意是作者的观点被来自三大洲的案例研究所印证，搭配与语义都通顺。constrain 意为"限制、约束"，contradict 意为"反驳"，compensate 意为"补偿"，三者都不能与 argument 构成"用证据加以支持"的关系。',
          },
          {
            id: 'kaoyan-v2',
            stem: 'So abstract was his style that only a handful of readers could ____ the meaning of the final chapter.',
            options: ['discern', 'disperse', 'discard', 'disguise'],
            answer: 0,
            explanation:
              'discern 意为"辨明、看出"，只有少数读者能辨明最后一章的含义，与 abstract 造成的阅读困难相呼应。disperse 是"驱散、分散"，discard 是"丢弃"，disguise 是"伪装、掩饰"，都不能带 the meaning 作宾语。',
          },
          {
            id: 'kaoyan-v3',
            stem: 'The committee\'s recommendations were regarded as too ____ to be put into practice within a single academic year.',
            options: ['ambiguous', 'ambitious', 'amiable', 'amicable'],
            answer: 1,
            explanation:
              'ambitious 意为"宏大的、雄心勃勃的"，与"一个学年内无法落实"构成因果关系，故选 ambitious。ambiguous 是"模棱两可的"，与"难以落实"不构成必然联系；amiable 指人"和蔼可亲"，amicable 指关系"友好的"，两者都不能修饰 recommendations 与 put into practice 的逻辑。',
          },
          {
            id: 'kaoyan-v4',
            stem: 'Far from ____ the problem, the new regulation seems to have made it worse.',
            options: ['alleviating', 'aggravating', 'advocating', 'allocating'],
            answer: 0,
            explanation:
              'far from 后面接动名词，且与 made it worse 形成对比，因此要填"减轻"之意，选 alleviating。aggravating 意为"加剧"，与后半句重复，逻辑上自相矛盾；advocating 是"提倡"，allocating 是"分配"，都不能与"使问题更糟"形成反义对照。',
          },
          {
            id: 'kaoyan-v5',
            stem: 'Only when the data had been checked twice ____ to publish the preliminary findings.',
            options: ['the team agreed', 'did the team agree', 'agreed the team', 'the team did agree'],
            answer: 1,
            explanation:
              'Only 引导的状语从句置于句首时，主句必须部分倒装，即把助动词提到主语之前，因此用 did the team agree。the team agreed 没有倒装；agreed the team 是完全倒装，且缺少助动词，不符合现代英语的部分倒装规则；the team did agree 只表示强调，未实现倒装要求。',
          },
          {
            id: 'kaoyan-v6',
            stem: 'Critics maintain that the new funding model will ____ benefit a small number of well-known institutions.',
            options: ['predominantly', 'prematurely', 'presumably', 'permanently'],
            answer: 0,
            explanation:
              'predominantly 意为"主要地、占主导地位地"，说明新资助模式主要让少数名校受益，正好回应批评者的担忧。prematurely（过早地）、presumably（大概、据推测）、permanently（永久地）都不能修饰"受益者集中在少数学校"这一范围含义。',
          },
        ],
      },
      {
        kind: 'cloze',
        title: '完形填空',
        passage:
          'Technological change has always been a {{1}} business. The factory worker of 1900 and the bank clerk of 1970 would both have found the modern workplace hard to recognise, and both would have seen their own skills lose value within a single generation. What is new is not the pressure itself but its pace and its reach.\n\nEconomists usually describe the process in reassuring terms. Machines, they argue, destroy particular jobs and create others that no one could have imagined beforehand. Historically the {{2}} has been favourable, and the workers who lost out were eventually {{3}} by new industries. Yet this account leaves two questions unanswered. The first is the question of {{4}}: a displaced fifty-year-old cannot easily start again, however many new jobs appear. The second is political. If the gains from automation flow mainly to those who own the machines, the {{5}} that has held modern societies together may begin to weaken.\n\nThe debate therefore turns on policy rather than technology. Governments that invest in retraining, in portable pensions and in regions that have lost their old industries tend to {{6}} the transition far better than those that simply urge workers to be more adaptable.',
        blanks: [
          {
            id: 'kaoyan-c1',
            options: ['disruptive', 'profitable', 'temporary', 'technical'],
            answer: 0,
            explanation:
              '下文提到工人发现自己的技能在一代人之内就失去价值，可见技术变革具有"颠覆性"，故选 disruptive。profitable 只谈收益，忽略了本段强调的冲击；temporary 与"持续的技术压力"不符；technical 只是重复 technological 的意思，无法解释后文的失业与技能贬值。',
          },
          {
            id: 'kaoyan-c2',
            options: ['balance', 'evidence', 'trend', 'method'],
            answer: 0,
            explanation:
              '上文说机器毁掉一些工作，同时又创造出别人先前无法想象的新工作，因此历史上这种得失相抵后的"平衡"是有利的，the balance has been favourable 正是此意，故选 balance。evidence（证据）、trend（趋势）、method（方法）都无法表达"毁掉与创造相抵后仍有净收益"这一含义。',
          },
          {
            id: 'kaoyan-c3',
            options: ['dismissed', 'absorbed', 'excluded', 'replaced'],
            answer: 1,
            explanation:
              '句意是失业工人最终被新兴行业"吸收"，absorbed 与前文 create others 相呼应。dismissed（解雇）、excluded（排除在外）、replaced（取代）都与"新行业提供就业机会"这一正面结果相反。',
          },
          {
            id: 'kaoyan-c4',
            options: ['timing', 'cost', 'age', 'scale'],
            answer: 2,
            explanation:
              '冒号后直接以 a displaced fifty-year-old 为例，说明这里讨论的是"年龄"问题，故填 age。timing（时机）、cost（成本）、scale（规模）都不能与"五十岁的人难以重新开始"这一具体论据对应。',
          },
          {
            id: 'kaoyan-c5',
            options: ['contract', 'agreement', 'conflict', 'silence'],
            answer: 0,
            explanation:
              'the social contract 意为"社会契约"，指维系现代社会的共同约定；本句说若自动化收益集中于机器所有者，这一契约就会松动，语义完整。agreement 过于泛泛，conflict 与 weaken 搭配矛盾，silence 与语境无关。',
          },
          {
            id: 'kaoyan-c6',
            options: ['resist', 'manage', 'delay', 'ignore'],
            answer: 1,
            explanation:
              'manage the transition 意为"处理好这一转型"，与前面投资再培训、可携带养老金等政策措施相呼应，说明有的政府应对得更好。resist（抵制）、delay（推迟）、ignore（忽视）都与"投资于人"的政策逻辑不符。',
          },
        ],
      },
      {
        kind: 'reading',
        title: '阅读理解',
        passages: [
          {
            id: 'kaoyan-p1',
            title: 'What Peer Review Cannot Do',
            text: 'Peer review is the ritual at the centre of academic life. Before a paper appears in a respectable journal, two or three specialists read it without payment, comment on its methods and recommend acceptance or rejection. The system is praised as the guarantee of scientific quality, and it is defended with unusual passion whenever it is criticised.\n\nYet the evidence for its effectiveness is thinner than most scientists assume. Studies that plant deliberate errors in manuscripts find that reviewers detect only a minority of them; agreement between two reviewers on the same paper is often barely better than chance; and well-known authors and prestigious institutions receive markedly warmer treatment than unknown ones. None of this proves that peer review is worthless. It does suggest that it functions less as a filter for truth than as a mechanism for allocating attention.\n\nSeen in that light, the recent troubles of several journals look less like a sudden moral collapse than the predictable outcome of incentives. Researchers are promoted and funded according to the number and visibility of their publications. Reviewers are busy, unpaid and anonymous. Editors, meanwhile, compete for striking findings, because striking findings are what readers and the press reward. In such a system, the temptation to publish something doubtful is distributed across everyone involved, and responsibility is correspondingly diffuse.\n\nThe reform proposals now circulating are modest but sensible: publish the reviewers\' reports alongside the paper, pay reviewers for their time, and encourage journals to accept studies for their methods rather than their results. Whether such measures will restore public confidence is uncertain. What is clear is that a procedure cannot be made honest simply by calling it a guarantee. Institutions earn trust by being transparent about how they work, including about the ways in which they can fail.',
            questions: [
              {
                id: 'kaoyan-r1',
                stem: 'According to Paragraph 1, peer review is',
                options: [
                  'a paid service provided by specialists.',
                  'a long-standing practice that commands strong support.',
                  'a method invented by modern journals.',
                  'a procedure that few scientists take seriously.',
                ],
                answer: 1,
                explanation:
                  '第一段称同行评审是"the ritual at the centre of academic life"，并说它被"defended with unusual passion"，即历史悠久且被热烈维护，选 B。A 项与 "without payment" 矛盾；C 项文中没有提到发明时间；D 项与"受到热烈维护"完全相反。',
              },
              {
                id: 'kaoyan-r2',
                stem: 'What do the studies mentioned in Paragraph 2 indicate?',
                options: [
                  'Reviewers are usually dishonest.',
                  'Peer review is completely worthless.',
                  'Reviewers often miss planted errors and disagree with each other.',
                  'Famous authors are treated more harshly than unknown ones.',
                ],
                answer: 2,
                explanation:
                  '第二段列举研究发现：评审人只发现少数故意埋下的错误，两位评审人对同一篇论文的一致程度"barely better than chance"，与 C 项相符。A 项把制度性缺陷说成个人品行问题，文中并未如此归因；B 项与作者 "None of this proves that peer review is worthless" 的审慎态度相反；D 项与"知名作者受到更热情对待"恰好相反。',
              },
              {
                id: 'kaoyan-r3',
                stem: 'The author suggests that peer review mainly serves to',
                options: [
                  'screen out all unreliable findings.',
                  'distribute attention within the academic community.',
                  'protect journals from legal responsibility.',
                  'train young researchers in writing skills.',
                ],
                answer: 1,
                explanation:
                  '第二段末句说它 "functions less as a filter for truth than as a mechanism for allocating attention"，即主要作用是分配学术界的注意力，选 B。A 项正是作者所质疑的"真理过滤器"设想；C、D 两项在文中均未出现。',
              },
              {
                id: 'kaoyan-r4',
                stem: 'In the author\'s view, the recent troubles of some journals are',
                options: [
                  'a sudden collapse of moral standards.',
                  'the result of incentives built into the system.',
                  'caused by a shortage of qualified reviewers.',
                  'unrelated to the behaviour of editors.',
                ],
                answer: 1,
                explanation:
                  '第三段明确说这些麻烦 "look less like a sudden moral collapse than the predictable outcome of incentives"，与 B 项一致。A 项正是作者否定的说法；C 项文中未提及评审人数量不足；D 项与作者所说"责任分散到所有参与者身上"矛盾。',
              },
              {
                id: 'kaoyan-r5',
                stem: 'What is the author\'s attitude towards the reform proposals?',
                options: [
                  'Wholeheartedly enthusiastic.',
                  'Sceptical of their value entirely.',
                  'Cautiously approving but unsure of the outcome.',
                  'Indifferent, since nothing can be improved.',
                ],
                answer: 2,
                explanation:
                  '末段称改革建议 "modest but sensible"，说明基本认可；但紧接着说 "Whether such measures will restore public confidence is uncertain"，可见对效果并无把握，因此是"谨慎赞同但不确定结果"，选 C。A 项忽略了不确定的表述，B 项与 modest but sensible 矛盾，D 项与作者提出的具体改进方向相悖。',
              },
            ],
          },
        ],
      },
      {
        kind: 'translation',
        title: '翻译',
        prompt:
          '长期以来，人们习惯把记忆看作一台忠实的录音机，凡经历过的事情都被完整地保存下来。近年来的研究却表明，记忆更像是一种不断被重写的叙述：每当我们回忆一次，原来的痕迹就会被改动一次。心理学家指出，这种"重写"并非缺陷，它使我们能够从经验中提炼出规律，从而更好地应对未来；但它也提醒我们，那些自以为清晰无误的回忆，未必就是事实本身。',
        reference:
          'For a long time, people have been accustomed to regarding memory as a faithful tape recorder, in which everything one has experienced is preserved intact. Research in recent years, however, suggests that memory is more like a narrative that is constantly being rewritten: each time we recall something, the original trace is altered. Psychologists point out that this "rewriting" is not a defect, for it enables us to draw general patterns from our experience and thus to cope with the future more effectively. But it also reminds us that memories we believe to be clear and accurate are not necessarily the facts themselves.',
        keyPoints: [
          '"把……看作……"可用 regard ... as ... 或 look on ... as ...，注意 as 后接名词或动名词。',
          '"忠实的录音机"译为 a faithful tape recorder，faithful 比 true 更贴切。',
          '"被完整地保存下来"用被动语态 preserved intact 或 kept intact，intact 作补语。',
          '"不断被重写的叙述"译为 a narrative that is constantly being rewritten，保留进行时的被动结构。',
          '"并非缺陷"可处理为 is not a defect，后用 for 引导原因，避免两个独立句堆砌。',
          '"未必就是事实本身"要注意否定转移，译为 are not necessarily the facts themselves，不要写成 must not be facts。',
        ],
      },
      {
        kind: 'writing',
        title: '写作',
        prompt:
          'Directions: Write an essay of about 160 words based on the following statement: "The more information we have, the harder it becomes to know what is true." You should summarize the issue, state your own position, and support it with reasons or examples. Write your essay on the Answer Sheet.',
        minWords: 160,
        reference:
          'The claim that an abundance of information makes truth harder to find sounds paradoxical, yet it describes a familiar experience. Anyone who has searched for health advice online knows the feeling of leaving with more pages open and less confidence than before.\n\nThe mechanism behind this difficulty is not simply that falsehoods circulate. It is that attention, not information, is the scarce resource. When thousands of voices compete for the same few minutes of our time, the loudest and most emotionally satisfying claim often wins, regardless of whether it is accurate. A second factor is the way platforms are designed: content that confirms what we already believe is recommended to us again and again, so our picture of the world is confirmed rather than tested.\n\nI therefore believe the problem lies less in the quantity of information than in our habits of using it. Checking a claim against a source that disagrees with us, and asking who benefits from a story being believed, are simple disciplines that remain effective. Abundance is not the enemy of truth; passive reading is.',
        checklist: [
          '第一段是否清楚交代了题目中那句话的含义，并表明自己的立场。',
          '是否给出了至少两层原因分析，而不只是罗列现象。',
          '是否有具体例子（如网上查健康信息、平台推荐）支撑论述。',
          '是否在结尾处提出可行的态度或做法，避免空喊口号。',
          '全文是否达到 160 词左右，是否使用了必要的衔接手段。',
          '是否检查了时态、主谓一致、冠词以及 regard/claim 等词的搭配。',
        ],
      },
    ],
  },

  /* ==================== 高考英语模拟卷（一） ==================== */
  {
    id: 'gaokao-paper-1',
    type: 'gaokao',
    title: '高考英语模拟卷（一）',
    durationMinutes: 120,
    sections: [
      {
        kind: 'vocab',
        title: '词汇与语法',
        questions: [
          {
            id: 'gaokao-v1',
            stem: 'Jenny ____ in the school choir for three years, and she still sings with her classmates every Friday.',
            options: ['joins', 'joined', 'has been singing', 'was joining'],
            answer: 2,
            explanation:
              'for three years 表示从过去持续到现在的一段时间，且后半句用 still sings 说明这一动作仍在继续，因此要用现在完成进行时 has been singing。joins 是一般现在时，不能与 for three years 搭配；joined 是一般过去时，意味着已经不再参加；was joining 是过去进行时，只表示过去某一时刻正在进行的动作。',
          },
          {
            id: 'gaokao-v2',
            stem: 'The little girl ran to her mother ____ she saw her at the school gate.',
            options: ['as soon as', 'as long as', 'even though', 'so that'],
            answer: 0,
            explanation:
              '句意是"一看到妈妈就跑了过去"，as soon as 表示"一……就……"，与 ran 的即时反应相符。as long as 表示条件"只要"，even though 表示让步"尽管"，so that 表示目的"以便"，三者都不能描述这两个动作在时间上紧接发生。',
          },
          {
            id: 'gaokao-v3',
            stem: 'We were late for the film ____ the heavy traffic on the way to the cinema.',
            options: ['instead of', 'because of', 'in spite of', 'according to'],
            answer: 1,
            explanation:
              '堵车是迟到的原因，because of 后接名词短语表示原因，符合逻辑。instead of 意为"代替、而不是"；in spite of 意为"尽管"，会使句意变成"虽然堵车却没有迟到"，与 were late 矛盾；according to 意为"根据"，不能引出原因。',
          },
          {
            id: 'gaokao-v4',
            stem: 'The teacher asked the students to keep the windows ____ while the air conditioner was running.',
            options: ['close', 'closing', 'closed', 'to close'],
            answer: 2,
            explanation:
              'keep + 宾语 + 形容词或过去分词表示"使……保持某种状态"，窗户是被关上的，因此用过去分词 closed 作宾语补足语。close 作形容词时意为"近的、亲密的"，不能表示"关着的"；closing 是现在分词，表示主动进行；to close 是不定式，keep 不能这样接。',
          },
          {
            id: 'gaokao-v5',
            stem: 'It was in the school library ____ Tom first came across the novel that changed his dream.',
            options: ['that', 'which', 'where', 'when'],
            answer: 0,
            explanation:
              '这是一个强调句型 It was ... that ...，被强调的部分是地点状语 in the school library，所以空格处必须是 that。若把句子理解为定语从句，前面就不能有 It was 这样的强调结构；where 和 when 只能引导定语从句，无法构成强调句；which 也不能用在这个强调地点的句型中。',
          },
          {
            id: 'gaokao-v6',
            stem: 'The new stadium is ____ the old one, so it can hold twice as many spectators.',
            options: ['as large as twice', 'twice as large as', 'twice larger as', 'as twice large as'],
            answer: 1,
            explanation:
              '英语中表示"是……的两倍大"要用"倍数 + as + 形容词原级 + as"结构，即 twice as large as。as large as twice 语序错误，倍数词必须放在第一个 as 之前；twice larger as 混用了比较级和 as，应说 twice larger than 或 twice as large as；as twice large as 把 twice 放在 as 之后，位置错误。',
          },
        ],
      },
      {
        kind: 'cloze',
        title: '完形填空',
        passage:
          'Every spring, many cities in China plant thousands of trees along their roads. The trees make the streets look {{1}}, and they also provide shade in summer. However, keeping young trees alive is not {{2}}. In the first two years, a young tree needs water almost every week.\n\nIn the past, workers watered the trees by hand. It took a lot of time, and on very hot days some trees still died. Three years ago, a city in the south tried a new {{3}}. Workers put a large plastic bag around the base of each tree. Small holes in the bag let water drip out slowly, so the soil stays {{4}} for many days. Now one worker can take care of twice as many trees as before.\n\nLocal people have also joined in. Some families "adopt" a tree near their home and report any {{5}} to the city office through a phone app. If a tree is sick or broken, workers arrive within a day. Thanks to these efforts, the {{6}} of young trees that survive has risen from about 70 percent to over 90 percent. The city is greener, and the residents are proud of it.',
        blanks: [
          {
            id: 'gaokao-c1',
            options: ['beautiful', 'crowded', 'quiet', 'dangerous'],
            answer: 0,
            explanation:
              '树木让街道"好看"，与后面"夏天提供阴凉"并列，都是植树的好处，故选 beautiful。crowded（拥挤的）、quiet（安静的）、dangerous（危险的）都不是树木带来的正面效果。',
          },
          {
            id: 'gaokao-c2',
            options: ['cheap', 'easy', 'safe', 'slow'],
            answer: 1,
            explanation:
              '下一句说幼树头两年几乎每周都要浇水，说明养活树并不"容易"，所以用 not easy。cheap、safe、slow 都不能与"需要频繁浇水"构成解释关系。',
          },
          {
            id: 'gaokao-c3',
            options: ['game', 'song', 'way', 'rule'],
            answer: 2,
            explanation:
              '下文介绍的是在树根周围放塑料袋让水慢慢滴出的做法，是一种新的"方法"，故选 way。game（游戏）、song（歌曲）、rule（规定）都与后面描述的具体技术手段不符。',
          },
          {
            id: 'gaokao-c4',
            options: ['dry', 'warm', 'cool', 'wet'],
            answer: 3,
            explanation:
              '水从袋子的小孔慢慢滴出，作用是让土壤长时间保持"湿润"，与 dry 相对，故选 wet。warm 和 cool 说的是温度，与滴水保持水分的作用无关。',
          },
          {
            id: 'gaokao-c5',
            options: ['problems', 'prices', 'names', 'letters'],
            answer: 0,
            explanation:
              '后半句说树生病或折断时工人一天内就会赶到，说明居民通过手机软件报告的是树出现的"问题"，故选 problems。prices、names、letters 都不能触发派工人上门处理。',
          },
          {
            id: 'gaokao-c6',
            options: ['number', 'percentage', 'price', 'height'],
            answer: 1,
            explanation:
              '后面给出的是从约 70% 提高到 90% 以上，这是比例，所以用 percentage（百分比）。number 指具体数量，若用 number 则应与具体棵数而非百分数搭配；price（价格）和 height（高度）与成活情况无关。',
          },
        ],
      },
      {
        kind: 'reading',
        title: '阅读理解',
        passages: [
          {
            id: 'gaokao-p1',
            title: 'The Lunchbox Idea',
            text: 'Maya was a quiet girl in Class Two. Every day at lunch she noticed the same thing: a lot of food was thrown away. Students took more rice and vegetables than they could eat, and the leftover food filled two big bins by the end of the meal. "It is not that my classmates are careless," she said later. "Nobody had ever told them how much food was wasted."\n\nIn March, Maya started a small project. She and three friends weighed the waste for two weeks. The result surprised everyone: the school threw away about forty kilos of food every day. Then they put up a simple poster near the entrance of the dining hall. It showed two pictures — one of the full bins, and one of a family in a village eating a plain dinner. Below the pictures was one sentence: "Take what you can finish, and come back if you are still hungry."\n\nAt first, some students laughed at the poster. The manager of the dining hall was not sure either, because students were allowed to take food only once. Maya asked him to try a small change for two weeks: anyone who was still hungry could return for a second, smaller serving. The manager agreed. To everyone\'s surprise, the waste dropped by almost half, and no one complained about being hungry.\n\nBy June, the project had spread to two other schools in the city. Maya says she has learned something more important than numbers. "A small group of people can change a habit," she explains. "You do not need to wait until you grow up." Her teacher adds that the idea costs almost nothing, which is why other schools find it so easy to copy.',
            questions: [
              {
                id: 'gaokao-r1',
                stem: 'Why did Maya decide to start the project?',
                options: [
                  'Her teacher asked her to do it as homework.',
                  'She saw that a lot of food was thrown away every day.',
                  'She wanted to become famous in her school.',
                  'The dining hall manager invited her to help.',
                ],
                answer: 1,
                explanation:
                  '第一段说她每天午饭时都注意到 "a lot of food was thrown away"，并且没有人告诉过同学们浪费了多少食物，这是她发起项目的直接原因，故选 B。A、C、D 三项在文中都没有依据。',
              },
              {
                id: 'gaokao-r2',
                stem: 'How did Maya and her friends find out how much food was wasted?',
                options: [
                  'They asked the manager for the school records.',
                  'They read about it on the Internet.',
                  'They weighed the waste for two weeks.',
                  'They counted the number of students in the dining hall.',
                ],
                answer: 2,
                explanation:
                  '第二段开头明确写道 "She and three friends weighed the waste for two weeks"，因此选 C。A、B、D 三项与原文所述的方法都不相同。',
              },
              {
                id: 'gaokao-r3',
                stem: 'What does the underlined word "leftover" in Paragraph 1 mean?',
                options: ['Food that is not eaten', 'Food that is freshly cooked', 'Food that is very expensive', 'Food that is sold in shops'],
                answer: 0,
                explanation:
                  '根据上文"学生拿的米饭和蔬菜超过了自己能吃的量"，剩下的食物装满了两个大桶，可知 leftover food 指"吃剩的、没吃完的食物"，选 A。B、C、D 三项都与"被扔掉"这一语境不符。',
              },
              {
                id: 'gaokao-r4',
                stem: 'What did Maya learn from the project?',
                options: [
                  'Only grown-ups can solve big problems.',
                  'Numbers are the most important thing in a project.',
                  'Students should never take food twice.',
                  'Even a small group of people can change a habit.',
                ],
                answer: 3,
                explanation:
                  '末段引用 Maya 自己的话："A small group of people can change a habit."，并补充"不必等到长大"，与 D 项一致。A 项与"不必等到长大"相反；B 项被她本人否定，她说自己学到的东西"more important than numbers"；C 项与文中允许再取一份较小份量的做法矛盾。',
              },
            ],
          },
        ],
      },
      {
        kind: 'translation',
        title: '翻译',
        prompt: '保护环境并不只是政府和科学家的事情；只要我们每个人从身边的小事做起，例如少用塑料袋、随手关灯、把垃圾分类投放，就能为子孙后代留下一个更干净的地球。',
        reference:
          'Protecting the environment is not just a matter for governments and scientists. As long as each of us starts with the small things around us — for example, using fewer plastic bags, turning off lights when we leave a room, and sorting our rubbish before throwing it away — we can leave a cleaner earth to our children and grandchildren.',
        keyPoints: [
          '"并不只是……的事情"译为 is not just a matter for ...，比 is not only ... thing 更地道。',
          '"只要……就……"用 as long as 引导条件状语从句，主句用 we can ...。',
          '"从身边的小事做起"可处理为 start with the small things around us，不必逐字直译。',
          '三个举例要保持并列形式一致，都用动名词短语：using ..., turning off ..., sorting ...。',
          '"把垃圾分类投放"译为 sorting our rubbish，或 sort the waste into different groups，注意别漏掉"分类"的含义。',
          '"为子孙后代留下一个更干净的地球"用 leave a cleaner earth to our children and grandchildren，注意 leave sth to sb 的搭配。',
        ],
      },
      {
        kind: 'writing',
        title: '写作',
        prompt:
          'Directions: Your class took part in an activity to protect the environment last month. Write a short passage of about 100 words for your school English newspaper. You should describe what you did, what you learned, and what you plan to do next.',
        minWords: 100,
        reference:
          'Last Saturday our class took part in a "Green Saturday" activity in the park near our school. We put on gloves, picked up plastic bottles and food wrappers along the paths, and put up small signs asking visitors not to leave rubbish behind. After three hours we had collected twenty bags of waste.\n\nThe activity taught me something simple but important: a clean park depends on everyone who uses it. I used to think one plastic bottle did not matter. From now on I will carry a cloth bag and a water bottle, and I will ask my family to join the next activity.',
        checklist: [
          '是否按要求写到了三部分内容：做了什么、学到什么、下一步打算。',
          '是否用了过去时叙述活动经过，用现在时或将来时谈收获与计划。',
          '是否有具体细节（时间、地点、捡到的垃圾种类、数量）让内容生动。',
          '全文是否在 100 词左右，开头结尾是否点题。',
          '是否检查了名词单复数、冠词以及 join / take part in 等词的用法。',
          '是否避免逐句翻译汉语，句子读起来是否自然。',
        ],
      },
    ],
  },
];
