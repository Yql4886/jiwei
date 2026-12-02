/**
 * 雅思模考内容：阅读 1 套（3 篇 / 30 题）+ 听力 1 套（4 节 / 24 题）。
 *
 * 版权声明：本文件所有文章、题目与解析均为原创，未复制剑桥雅思真题、官方样题
 * 或任何教材、网站上的现成文本与题目。
 *
 * 类型契约见 ./types.ts：
 * - IeltsReadingTest / IeltsReadingPassage
 * - IeltsListeningTest / IeltsListeningSection
 * - IeltsQuestion（= ChoiceQuestion + 可选 type 标签）
 */

import type { IeltsListeningTest, IeltsReadingTest } from './types.js';

/* ==================================================================
 * 雅思阅读模拟（一）
 * 3 篇原创学术短文，每篇 10 题，共 30 题（真题 40 题，band 按比例换算）
 * ================================================================== */

export const IELTS_READING: IeltsReadingTest = {
  id: 'ielts-reading-1',
  title: '雅思阅读模拟（一）',
  durationMinutes: 60,
  note:
    '本套为精简版练习：3 篇文章共 30 题（真实考试为 3 篇 40 题）。' +
    '建议限时 60 分钟完成，其中每篇约 20 分钟。' +
    '由于题量少于真题，band 分数按题量等比换算：正确率（答对题数 ÷ 30）对应真题 40 题的得分率，' +
    '例如答对 24 题（80%）约相当于真题 32 题，通常落在 band 6.5-7.0 区间。' +
    '文章按 A、B、C…分段，题目解析会注明依据所在段落。',
  passages: [
    /* ---------------- Passage 1：自然科学 ---------------- */
    {
      id: 'ielts-r1-p1',
      title: 'Singing in the City: How Urban Birds Adjust Their Signals',
      text: `A. When biologists began recording the songs of great tits in European cities in the 1990s, they expected to find much the same melodies that had been described in woodland a century earlier. What they found instead was a song shifted upward, as though the birds had transposed the whole performance into a higher key. The discovery helped to launch a field now known as urban bioacoustics, which treats the city not merely as a place where animals happen to live but as an acoustic environment with its own physical rules.

B. The central difficulty for a singing bird in a city is that traffic generates broadband noise concentrated at low frequencies, precisely the range in which many bird songs carry best over long distances in forest. A signal that travels thirty metres through foliage may be audible for only three metres against the rumble of a bus. Physically, the problem is one of masking: the noise does not damage the bird's hearing, it simply occupies the same channel, so a receiver cannot separate message from background. Engineers solved the equivalent problem for radio by moving stations onto different frequencies, and birds appear to have arrived at a comparable solution.

C. Recordings from ten European cities showed that great tits in noisy territories sing at a higher minimum frequency than birds in quiet ones, and that the difference persists across generations. Laboratory playback experiments support the interpretation: when traffic noise is played to a territorial male, he raises the pitch of his song within minutes. The adjustment is therefore not a slow evolutionary change but a flexible behavioural response, expressed immediately and refined over a lifetime.

D. Yet higher songs are not simply better songs. In many songbird species, females prefer lower-pitched singing, which honestly advertises a large body and good condition, because the sound-producing apparatus is constrained by size. A male that shifts upward in order to be heard may therefore be understood by a female while being judged less attractive. Some researchers have proposed that this trade-off explains why urban populations have not shifted further than they have: the acoustic advantage of a high song is balanced against its cost in courtship.

E. Pitch is not the only variable available. Urban birds also sing more loudly, and a few species have changed their schedules, singing at night or in the early hours when traffic is thin. Nightingales in cities, for instance, sing at night far more than rural birds do, apparently exploiting a quiet window. Still others repeat their songs more often, which raises the chance that at least one rendition will reach a listener through a noisy moment.

F. Two cautions are in order. First, most evidence comes from a handful of common, adaptable species; rare forest specialists may have no such flexibility, so it would be a mistake to conclude that cities are generally benign for birds. Second, higher-pitched song is not necessarily a permanent genetic change — in several populations the shift reversed after a major road was closed. The interesting question is no longer whether cities alter animal communication, but how long those alterations last and what they cost.`,
      questions: [
        {
          id: 'ielts-r1-p1-q1',
          stem: 'The new field of urban bioacoustics regards a city primarily as a type of habitat rather than as an acoustic environment.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 1,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'FALSE。依据 A 段末句：该领域把城市「not merely as a place where animals happen to live but as an acoustic environment with its own physical rules」，即不只是栖息地，更是有自身物理规律的声音环境。题干把主次颠倒，故为 FALSE。',
        },
        {
          id: 'ielts-r1-p1-q2',
          stem: 'Why does the writer refer to radio stations in paragraph B?',
          options: [
            'To suggest that birds learn their songs from human technology',
            'To illustrate how a signal can be separated from competing noise by using a different frequency',
            'To explain why traffic noise is louder in cities than in woodland',
            'To argue that birdsong and radio signals travel at similar speeds',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'B 段最后一句说工程师解决广播的同类问题靠「moving stations onto different frequencies」，而鸟类似乎找到了「a comparable solution」，即换一个频率把信号与噪声分开，故选 B。A、C、D 都不是该比喻的目的；原文只说低频鸟鸣在林地传得最远，并未比较城市与林地的噪声音量。',
        },
        {
          id: 'ielts-r1-p1-q3',
          stem: 'Traffic noise interferes with birdsong mainly because it damages the birds\' hearing.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 1,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'FALSE。B 段明确写道「the noise does not damage the bird\'s hearing, it simply occupies the same channel」，干扰机制是掩蔽（占用同一频道），而非损伤听力。',
        },
        {
          id: 'ielts-r1-p1-q4',
          stem: 'What does the evidence from the playback experiments indicate?',
          options: [
            'Urban great tits are genetically distinct from woodland ones',
            'The rise in pitch is a flexible response that can appear within minutes',
            'Birds are unable to alter their songs once they reach adulthood',
            'Traffic noise causes birds to sing for longer periods each day',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'C 段：播放交通噪声后，领地雄鸟「raises the pitch of his song within minutes」，作者据此判断这「not a slow evolutionary change but a flexible behavioural response」。A 项与「并非缓慢进化改变」相反，C 项与「可即时调整」相反，D 项录音速度问题未提及。',
        },
        {
          id: 'ielts-r1-p1-q5',
          stem: 'According to paragraph D, why do females of many songbird species prefer lower-pitched singing?',
          options: [
            'It travels further through dense vegetation',
            'It signals that the singer is large and in good condition',
            'It shows that the singer has learned many different song types',
            'It is harder for predators to locate',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'D 段第二句：雌鸟偏好低音，「which honestly advertises a large body and good condition, because the sound-producing apparatus is constrained by size」。低音传得远是 B 段讲的传播问题，与雌鸟偏好无关。',
        },
        {
          id: 'ielts-r1-p1-q6',
          stem: 'Which paragraph explains why urban birds may not have shifted their pitch even further?',
          options: ['Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E'],
          answer: 2,
          type: '段落信息匹配',
          explanation:
            'D 段末句：这种权衡（trade-off）「explains why urban populations have not shifted further than they have」——提高音调有利于被听见，却要在求偶上付出代价。B 段讲掩蔽机制，C 段讲调整速度，E 段讲其他手段。',
        },
        {
          id: 'ielts-r1-p1-q7',
          stem: 'Some nightingales in cities sing at night in order to take advantage of a period when traffic is light.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。E 段：城市夜莺「sing at night far more than rural birds do, apparently exploiting a quiet window」，quiet window 即车流稀少的时段。',
        },
        {
          id: 'ielts-r1-p1-q8',
          stem: 'Which of the following is NOT mentioned in paragraph E as an adjustment made by urban birds?',
          options: [
            'Singing more loudly',
            'Changing the time of day at which they sing',
            'Repeating their songs more often',
            'Adding more complex syllables to their songs',
          ],
          answer: 3,
          type: '四选一',
          explanation:
            'E 段依次提到「sing more loudly」、「changed their schedules（夜间鸣唱）」、「repeat their songs more often」，唯独没有提到歌曲音节变得更复杂，故 D 为未提及项。',
        },
        {
          id: 'ielts-r1-p1-q9',
          stem: 'The writer warns that the flexibility observed in common species may not be shared by rare forest specialists.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。F 段第一条告诫：「most evidence comes from a handful of common, adaptable species; rare forest specialists may have no such flexibility」，正是题干意思。',
        },
        {
          id: 'ielts-r1-p1-q10',
          stem: 'The writer considers the durability and cost of urban acoustic changes to be a more interesting question than whether such changes occur at all.',
          options: ['YES', 'NO', 'NOT GIVEN'],
          answer: 0,
          type: 'YES/NO/NOT GIVEN',
          explanation:
            'YES。F 段末句：「The interesting question is no longer whether cities alter animal communication, but how long those alterations last and what they cost.」作者明确把「是否发生」置于次要位置，转向持续时长与代价。',
        },
      ],
    },
    /* ---------------- Passage 2：社会 / 教育 ---------------- */
    {
      id: 'ielts-r1-p2',
      title: 'Marking the Group: Assessment and Collaborative Learning in Universities',
      text: `A. Group assignments are now a standard feature of undergraduate degrees, and their spread has been driven less by theory than by circumstance. Universities are expected to equip graduates for workplaces that reward collaboration, while teaching larger classes with fewer staff. Dividing two hundred students into forty project teams is administratively cheaper than marking two hundred individual essays, and it has the incidental advantage of appearing to answer employers' complaints that graduates cannot work with other people. Whether it also produces better learning is a separate question, and one that has attracted a substantial research literature.

B. On the whole, that literature is cautiously positive but modest. Reviews of collaborative learning consistently report small improvements in retention and in the ability to apply concepts to unfamiliar problems, and the gains are largest for students who were previously struggling. The mechanism is not mysterious: explaining a concept to a peer requires a student to retrieve it, organise it and notice the gaps, and these operations are more demanding, and more useful, than re-reading a textbook. The benefit nevertheless depends on the group actually discussing the material rather than dividing it into fragments and reassembling the pieces the night before the deadline.

C. If the learning case is reasonably secure, the assessment case is not. A mark awarded to a group conceals enormous variation in individual contribution, and students are quick to detect unfairness: the member who attends every meeting and the member who appears twice receive the same grade. Lecturers who try to correct this by asking each student to state what they did soon discover that self-reports are unreliable, being systematically generous. The design problem, in short, is attribution — deciding what each person is responsible for.

D. Several remedies have been tested. The most widely adopted is weighted peer assessment, in which students allocate a proportion of one another's marks; when raters are trained, when several ratings are averaged, and when the criteria are explicit, peer marks correlate well with those of tutors. Other institutions require individual oral examinations on the group's work, or keep a written record of contributions that every member signs. None of these devices is free: each consumes staff time, and each can make collaboration feel like surveillance.

E. There are social costs as well. Asking students to grade friends places them in an uncomfortable position, and generosity in marking is common even when anonymity is promised. Students from educational cultures in which criticising a peer is impolite may be especially reluctant to award low marks, so a mechanism intended to be fair can end up disadvantaging the very students it was meant to protect. Groups formed by friendship, meanwhile, tend to be more harmonious and less productive than groups assigned by the tutor.

F. The sensible conclusion is neither to abandon group work nor to assume that it is automatically valuable. Collaboration is a method, not an outcome, and whether it produces learning or resentment depends almost entirely on how it is assessed and how the groups are composed. Where a single shared mark is the only signal a student receives, the rational strategy is to contribute as little as possible and hope that others contribute more. Where individual accountability is built into the design from the outset, the same students will often do the harder intellectual work that collaboration makes possible.`,
      questions: [
        {
          id: 'ielts-r1-p2-q1',
          stem: 'Employers\' complaints about graduates\' ability to work with others are mentioned as one reason for the growth of group assignments.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。A 段：分组作业的普及部分因为要「equip graduates for workplaces that reward collaboration」，并且「appearing to answer employers\' complaints that graduates cannot work with other people」。',
        },
        {
          id: 'ielts-r1-p2-q2',
          stem: 'According to paragraph B, which students gain most from collaborative learning?',
          options: [
            'Those who already achieve the highest marks',
            'Those who were previously struggling',
            'Those who study entirely online',
            'Those who prefer to work alone',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'B 段第二句：「the gains are largest for students who were previously struggling」，即此前学习吃力的学生收益最大。',
        },
        {
          id: 'ielts-r1-p2-q3',
          stem: 'Why, according to paragraph B, does explaining a concept to a peer help the explainer?',
          options: [
            'It reduces the amount of material that has to be memorised',
            'It requires retrieving, organising and identifying gaps in understanding',
            'It allows weaker students to hide their difficulties',
            'It replaces the need for textbooks entirely',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'B 段：「explaining a concept to a peer requires a student to retrieve it, organise it and notice the gaps」——提取、组织并发现漏洞。D 项说法过度，原文只说比反复读教材更有效，并未说可完全取代教材。',
        },
        {
          id: 'ielts-r1-p2-q4',
          stem: 'Research shows that marks given by peers are too unreliable to be used in assessment.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 1,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'FALSE。D 段指出：在评分者受过培训、多次评分取平均、标准明确的前提下，「peer marks correlate well with those of tutors」，即与教师评分吻合良好，并非不可用。',
        },
        {
          id: 'ielts-r1-p2-q5',
          stem: 'The writer believes that group work is beneficial in itself, whatever form the assessment takes.',
          options: ['YES', 'NO', 'NOT GIVEN'],
          answer: 1,
          type: 'YES/NO/NOT GIVEN',
          explanation:
            'NO。F 段：「Collaboration is a method, not an outcome」，并强调效果「depends almost entirely on how it is assessed and how the groups are composed」，作者否认其本身必然有益。',
        },
        {
          id: 'ielts-r1-p2-q6',
          stem: 'Which of the following would be the most suitable title for paragraph C?',
          options: [
            'The historical origins of collaborative learning',
            'The difficulty of establishing what each student contributed',
            'Cultural differences in classroom behaviour',
            'How employers evaluate graduates',
          ],
          answer: 1,
          type: '标题匹配',
          explanation:
            'C 段全段围绕评分归属问题：小组分数掩盖个人贡献差异，学生自述又「systematically generous」，末句直接点题「The design problem, in short, is attribution」。文化差异属 E 段，雇主评价属 A 段。',
        },
        {
          id: 'ielts-r1-p2-q7',
          stem: 'According to paragraph E, why is peer marking often generous?',
          options: [
            'Students are unaware of the marking criteria',
            'Students find it uncomfortable to grade their friends',
            'Tutors encourage students to give high marks',
            'Students fear that low marks will reduce their own grades',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'E 段：「Asking students to grade friends places them in an uncomfortable position, and generosity in marking is common even when anonymity is promised」——不自在（即便承诺匿名）导致给分宽松。',
        },
        {
          id: 'ielts-r1-p2-q8',
          stem: 'Students from some educational cultures may be particularly unwilling to give a peer a low mark.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。E 段：「Students from educational cultures in which criticising a peer is impolite may be especially reluctant to award low marks」，与题干一致。',
        },
        {
          id: 'ielts-r1-p2-q9',
          stem: 'Which of the following ways of making group assessment fairer is NOT mentioned in the passage?',
          options: [
            'Averaging several peer ratings',
            'Requiring an individual oral examination',
            'Keeping a signed record of each member\'s contributions',
            'Deducting marks from the whole group when one member misses a meeting',
          ],
          answer: 3,
          type: '四选一',
          explanation:
            'D 段提到「weighted peer assessment（多次评分取平均）」「individual oral examinations」「a written record of contributions that every member signs」，即 A、B、C；全文没有任何地方提到因个别成员缺席而扣全组分数，故答 D。',
        },
        {
          id: 'ielts-r1-p2-q10',
          stem: 'The writer considers the way assessment is designed to be the decisive factor in whether group work produces learning.',
          options: ['YES', 'NO', 'NOT GIVEN'],
          answer: 0,
          type: 'YES/NO/NOT GIVEN',
          explanation:
            'YES。F 段：「whether it produces learning or resentment depends almost entirely on how it is assessed and how the groups are composed」，并把「individual accountability built into the design」视为关键。',
        },
      ],
    },
    /* ---------------- Passage 3：技术 / 商业 ---------------- */
    {
      id: 'ielts-r1-p3',
      title: 'Making Things Last: The Business of Repair',
      text: `A. Until surprisingly recently, repair was an ordinary part of ownership. Cobblers, watchmakers and radio engineers formed a visible occupational class, and manufacturers published circuit diagrams and service manuals as a matter of course. Two developments displaced this arrangement. Mass production lowered the price of new goods until replacement often cost less than a skilled repair, and product design moved toward sealed units in which the battery, the display or the motor could not be separated without destroying the casing. By the 1960s critics had coined a phrase for the suspicion that this was deliberate: planned obsolescence.

B. Many economists regard that suspicion as overstated. Where products fail early, they argue, the cause is usually competition on price rather than conspiracy: consumers reliably choose the cheaper model at the point of sale and discover the consequences later. Rapid innovation supplies a second explanation, since a device that is perfectly functional may still be worthless once the software it depends on has moved on. On this account, short product lives are largely the aggregate result of millions of individual purchasing decisions, and a ban on them would be a ban on consumer preference.

C. The environmental argument has shifted the terms of the debate. A washing machine's emissions are dominated not by the electricity it consumes but by the materials and energy embodied in its manufacture, so the single most effective way to reduce its lifetime footprint is to keep it in service longer. The same logic applies with unusual force to electronics, where devices are often replaced every two or three years while their components remain serviceable. Extending product life is therefore not merely a matter of thrift; it is one of the cheaper forms of climate policy available.

D. Legislators have responded. European ecodesign rules now oblige manufacturers of certain appliances to supply spare parts for up to ten years and to publish repair instructions, and France has introduced a repairability index, a score printed on the label that rates how easily a product can be mended. Early evidence suggests that such labels do influence purchasing, though modestly, and that they have a stronger effect on manufacturers, who dislike a low score on a prominent label more than they dislike a regulation.

E. Firms have begun to experiment with commercial models that profit from durability rather than from replacement. Modular designs allow a failed component to be swapped without discarding the whole product, and leasing arrangements, in which the customer pays for use rather than ownership, transfer the cost of breakdown to the manufacturer and therefore align the company's interest with a long service life. Both approaches have limits: modularity tends to add weight, complexity and cost, while leasing requires a firm to bear the risk of early failure, which is precisely its purpose and precisely its difficulty.

F. What remains unresolved is the tension between repairability and safety. A gas appliance or a medical device cannot be opened by any owner with a screwdriver, and rules that treat all products alike risk substituting one harm for another. The debate has consequently matured: the question is no longer whether repair should be supported, but how far support should extend, for which products, and who should pay for the standards that make it possible.`,
      questions: [
        {
          id: 'ielts-r1-p3-q1',
          stem: 'The phrase "planned obsolescence" was already in use by the middle of the twentieth century.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。A 段末句：「By the 1960s critics had coined a phrase for the suspicion that this was deliberate: planned obsolescence.」，1960 年代即二十世纪中叶，该说法已出现。',
        },
        {
          id: 'ielts-r1-p3-q2',
          stem: 'According to paragraph B, why do many products have short lives?',
          options: [
            'Manufacturers deliberately design them to fail after a fixed period',
            'Price competition and rapid innovation shape what consumers buy',
            'Governments require products to be replaced regularly',
            'Consumers cannot afford to repair them because repairers are scarce',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'B 段给出两条解释：一是「competition on price rather than conspiracy」，二是「Rapid innovation supplies a second explanation」，并总结为消费者个人购买决策的总体结果。A 项正是经济学家认为被夸大的那种怀疑，非本段观点。',
        },
        {
          id: 'ielts-r1-p3-q3',
          stem: 'According to paragraph C, why does repairing a product often lower its emissions?',
          options: [
            'Repaired products use less electricity when they are running',
            'Most of a product\'s emissions come from making it in the first place',
            'Repair shops produce no waste at all',
            'Repair avoids the need for recycling',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'C 段以洗衣机为例：「emissions are dominated not by the electricity it consumes but by the materials and energy embodied in its manufacture」，故延长使用年限最能减排。A 项与原文相反。',
        },
        {
          id: 'ielts-r1-p3-q4',
          stem: 'Keeping a washing machine in use for longer can reduce its total lifetime emissions.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 0,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'TRUE。C 段：「the single most effective way to reduce its lifetime footprint is to keep it in service longer」，与题干意思相同。',
        },
        {
          id: 'ielts-r1-p3-q5',
          stem: 'Which paragraph mentions a label that rates how easy a product is to mend?',
          options: ['Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E'],
          answer: 2,
          type: '段落信息匹配',
          explanation:
            'D 段：法国推出「a repairability index, a score printed on the label that rates how easily a product can be mended」。B 段讲经济学解释，C 段讲环境效应，E 段讲企业商业模式。',
        },
        {
          id: 'ielts-r1-p3-q6',
          stem: 'According to paragraph E, what is a disadvantage of modular design?',
          options: [
            'It makes products impossible to lease',
            'It adds weight, complexity and cost',
            'It shortens the life of individual components',
            'It prevents manufacturers from publishing manuals',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'E 段末句：「modularity tends to add weight, complexity and cost」，故答 B。租赁是另一种模式，与模块化并不互斥（A 无依据）。',
        },
        {
          id: 'ielts-r1-p3-q7',
          stem: 'Leasing arrangements remove manufacturers\' interest in making products durable.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          answer: 1,
          type: 'TRUE/FALSE/NOT GIVEN',
          explanation:
            'FALSE。E 段明确相反：租赁让顾客「pays for use rather than ownership」，把故障成本转移给制造商，从而「align the company\'s interest with a long service life」，即让厂商也有动机做耐用产品。',
        },
        {
          id: 'ielts-r1-p3-q8',
          stem: 'Which of the following would be the most suitable title for paragraph F?',
          options: [
            'Why spare parts are so expensive',
            'The growth of community repair workshops',
            'Balancing the right to repair against safety',
            'How consumers choose between appliances',
          ],
          answer: 2,
          type: '标题匹配',
          explanation:
            'F 段首句即主题句：「What remains unresolved is the tension between repairability and safety」，随后以燃气器具、医疗器械为例说明不能一律开放维修，故选 C。',
        },
        {
          id: 'ielts-r1-p3-q9',
          stem: 'What is the writer\'s overall attitude towards the movement for greater repairability?',
          options: [
            'Unreserved enthusiasm, with no concerns about its consequences',
            'Belief that planned obsolescence is entirely a myth invented by economists',
            'Acceptance of its case, combined with awareness of practical constraints',
            'The view that consumers alone are responsible for product waste',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            '全文既承认环境与政策层面的合理性（C、D 段），也指出模块化的成本、租赁的风险以及与安全法规的冲突（E、F 段），属于「总体认可但有保留」。A、B、D 均为片面表述，B 项对应的是 B 段中转述的部分经济学家观点，而非作者结论。',
        },
        {
          id: 'ielts-r1-p3-q10',
          stem: 'The writer suggests that the debate has moved on from whether repair should be supported to how it should be implemented.',
          options: ['YES', 'NO', 'NOT GIVEN'],
          answer: 0,
          type: 'YES/NO/NOT GIVEN',
          explanation:
            'YES。F 段末句：「the question is no longer whether repair should be supported, but how far support should extend, for which products, and who should pay for the standards that make it possible.」，与题干完全对应。',
        },
      ],
    },
  ],
};

/* ==================================================================
 * 雅思听力模拟（一）
 * 4 个 section，每节 6 道四选一，共 24 题
 * 当前为「看文稿答题」版本，音频待接入
 * ================================================================== */

export const IELTS_LISTENING: IeltsListeningTest = {
  id: 'ielts-listening-1',
  title: '雅思听力模拟（一）（文稿版）',
  durationMinutes: 40,
  note:
    '这是自编的「看文稿答题」模拟题，与页面上方「真题音频」不是同一套素材（音频是剑桥雅思真题，' +
    '本题库是原创文稿）。练习方式：先读题，再阅读该节 transcript 后作答，' +
    '不要边看文稿边逐句找答案，尽量模拟只播放一次的情形。' +
    '真实考试共 4 节 40 题、约 30 分钟播放加 10 分钟抄写答案；本套每节 6 题、共 24 题，' +
    '题量少于真题，band 按题量等比换算（正确率对应真题得分率）。' +
    '四节场景依次为：日常对话、公共信息独白、学生讨论、学术讲座。',
  sections: [
    /* ---------------- Section 1：日常对话 ---------------- */
    {
      id: 'ielts-l1-s1',
      title: 'Section 1 社区活动咨询',
      transcript: `COORDINATOR: Good morning, Riverside Community Centre. Daniel speaking. How can I help?
CALLER: Hello, my name's Maria Okonjo. I saw a notice about the community garden and I'd like to get involved.
COORDINATOR: Wonderful. We have two kinds of volunteers: regular gardeners, who come on a fixed morning each week, and event helpers, who turn up once or twice a month. Which appeals to you?
CALLER: The regular gardening, I think. I'm free on Tuesdays and Thursdays until about eleven.
COORDINATOR: Then Thursday would suit us best — Tuesday mornings are already full with the school group. We start at half past eight and finish at eleven, and you'd be working on the vegetable beds.
CALLER: Do I need to bring anything?
COORDINATOR: Tools are provided, but please bring your own gloves and a hat. We also ask new volunteers to complete a short health and safety session, which runs online and takes about twenty minutes.
CALLER: Fine. Is there a fee?
COORDINATOR: There's no charge for volunteers. There is a small annual membership of fifteen pounds if you want to attend the workshops, but that's entirely optional.
CALLER: I'll decide about that later. One more thing — I heard you're organising a fun run in June.
COORDINATOR: That's right, on the second Saturday of June. Entries open on the first of May and close as soon as we reach three hundred runners, which usually happens within a fortnight.`,
      questions: [
        {
          id: 'ielts-l1-s1-q1',
          stem: 'What kind of voluntary work does Maria decide to do?',
          options: [
            'Helping at occasional one-off events',
            'Gardening on a regular weekly basis',
            'Teaching the school group on Tuesdays',
            'Running the community centre website',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '接线员给出两类志愿者后问「Which appeals to you?」，Maria 回答「The regular gardening, I think」，即固定每周一次的园艺工作，故选 B；只偶尔帮忙的活动助手（A）是她没有选的那一类。',
        },
        {
          id: 'ielts-l1-s1-q2',
          stem: 'Why does Daniel recommend Thursday rather than Tuesday?',
          options: [
            'The garden is closed on Tuesdays',
            'Maria is not available on Tuesdays',
            'Tuesday mornings are already taken by the school group',
            'The tools are only delivered on Thursdays',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            'Daniel 说「Thursday would suit us best — Tuesday mornings are already full with the school group」，即周二上午已被学校团体占用，故选 C。Maria 周二、周四上午都有空（B 错）；工具由中心提供（D 错）。',
        },
        {
          id: 'ielts-l1-s1-q3',
          stem: 'What is Maria asked to bring with her?',
          options: [
            'Her own set of garden tools',
            'Gloves and a hat',
            'A printed health and safety certificate',
            'Her membership card',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'Daniel 说「Tools are provided, but please bring your own gloves and a hat」，工具由中心提供，需自备手套和帽子，故选 B。安全培训是在线完成（C 错）。',
        },
        {
          id: 'ielts-l1-s1-q4',
          stem: 'What does the health and safety session involve?',
          options: [
            'A short online course of about twenty minutes',
            'A full day of first aid training',
            'A medical check with a doctor',
            'Reading a handbook at the centre',
          ],
          answer: 0,
          type: '四选一',
          explanation:
            '原文「a short health and safety session, which runs online and takes about twenty minutes」，即约二十分钟的在线课程，故选 A。',
        },
        {
          id: 'ielts-l1-s1-q5',
          stem: 'What does Daniel say about paying?',
          options: [
            'All volunteers must pay fifteen pounds a year',
            'Workshops are free, but gardening costs fifteen pounds',
            'Volunteers pay nothing to garden, and the membership is optional',
            'The fee is waived only for new volunteers',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            '原文「There\'s no charge for volunteers. There is a small annual membership of fifteen pounds if you want to attend the workshops, but that\'s entirely optional」，志愿园艺免费，十五英镑年费只用于参加工作坊且完全自愿，故选 C。',
        },
        {
          id: 'ielts-l1-s1-q6',
          stem: 'What do we learn about the fun run?',
          options: [
            'It takes place in the first week of June',
            'The number of runners is limited to three hundred',
            'Entries close on the first of May',
            'It is open only to members of the centre',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '原文「Entries open on the first of May and close as soon as we reach three hundred runners」，报名在五月一日开始、满三百人即截止，故上限三百人（B 对）。比赛在六月第二个周六（A 错）；五月一日是开始报名而非截止（C 错）；是否仅限会员未提及（D 错）。',
        },
      ],
    },
    /* ---------------- Section 2：公共信息独白 ---------------- */
    {
      id: 'ielts-l1-s2',
      title: 'Section 2 图书馆新安排说明',
      transcript: `Welcome to Westgate Library. This short recording explains three changes that take effect from the beginning of next month.

First, opening hours. The library will open at nine on weekdays instead of ten, and it will stay open until eight in the evening on Wednesdays and Thursdays. Weekend hours are unchanged.

Second, borrowing. You will no longer need to queue at the desk to take out a book. The new self-service machines issue books in seconds, and they can also renew items and settle small charges. Staff will still be available for anything more complicated, such as ordering a title from another branch. Please note that the maximum number of items on one card rises from twelve to twenty, although the standard loan period stays at three weeks.

Third, the children's room. It is being repainted during the first fortnight of the month, so story sessions will move to the meeting room on the first floor. The lift is being serviced at the same time, so I am afraid the meeting room is reachable only by stairs; if that causes you difficulty, please speak to a member of staff and we will arrange an alternative.

Finally, a request. The book sale in the entrance hall raises money for the mobile library service, which visits twelve villages each month. Paperbacks are fifty pence, hardbacks two pounds.`,
      questions: [
        {
          id: 'ielts-l1-s2-q1',
          stem: 'What change is being made to weekday opening times?',
          options: [
            'The library will open an hour earlier',
            'The library will close an hour later every weekday',
            'The library will open an hour later',
            'The library will close at lunchtime',
          ],
          answer: 0,
          type: '四选一',
          explanation:
            '原文「The library will open at nine on weekdays instead of ten」，由十点提前到九点，即早开一小时，故选 A。延长到晚上八点只限周三、周四，并非每个工作日（B 错）。',
        },
        {
          id: 'ielts-l1-s2-q2',
          stem: 'On which evenings will the library stay open until eight?',
          options: [
            'Mondays and Tuesdays',
            'Wednesdays and Thursdays',
            'Fridays and Saturdays',
            'Every weekday evening',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '原文「it will stay open until eight in the evening on Wednesdays and Thursdays」，故选 B。',
        },
        {
          id: 'ielts-l1-s2-q3',
          stem: 'What can users do with the new self-service machines?',
          options: [
            'Order a book from another branch',
            'Reserve a study room',
            'Renew items and pay small charges',
            'Borrow more than twenty items at once',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            '原文「The new self-service machines issue books in seconds, and they can also renew items and settle small charges」，续借与小额缴费都可在自助机办理，故选 C。从其他分馆调书仍需人工（A 错）；单卡上限是二十件，不能超过（D 错）。',
        },
        {
          id: 'ielts-l1-s2-q4',
          stem: 'What is the new maximum number of items on one card?',
          options: ['Twelve', 'Fifteen', 'Twenty', 'Twenty-four'],
          answer: 2,
          type: '四选一',
          explanation:
            '原文「the maximum number of items on one card rises from twelve to twenty」，新的上限是二十件，十二件是旧上限，故选 C。',
        },
        {
          id: 'ielts-l1-s2-q5',
          stem: 'Why have the story sessions been moved?',
          options: [
            'The children\'s room is being repainted',
            'The meeting room has more space for children',
            'The lift has broken down and cannot be repaired',
            'There are too few staff during the holidays',
          ],
          answer: 0,
          type: '四选一',
          explanation:
            '原文「It is being repainted during the first fortnight of the month, so story sessions will move to the meeting room」，搬迁原因是儿童室粉刷（A 对）。电梯是「being serviced」（例行保养），并非坏掉无法维修（C 错）。',
        },
        {
          id: 'ielts-l1-s2-q6',
          stem: 'What does the book sale raise money for?',
          options: [
            'The children\'s room',
            'The new self-service machines',
            'The mobile library service',
            'Repairs to the lift',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            '原文「The book sale in the entrance hall raises money for the mobile library service, which visits twelve villages each month」，故选 C。',
        },
      ],
    },
    /* ---------------- Section 3：学生讨论 ---------------- */
    {
      id: 'ielts-l1-s3',
      title: 'Section 3 学生讨论研究方案',
      transcript: `ANNA: So we've got the tutor's comments back on our proposal. She likes the topic but says our method is far too broad.
TOM: Fair enough. Surveying every household in the city was never realistic. What if we focus on a single street?
ANNA: Better, but I'd rather compare two groups — say thirty households who already compost and thirty who don't. Then we can ask whether composting changes how much food people throw away.
TOM: That gives us something to compare. But how do we measure the waste itself? People are notoriously bad at estimating quantities.
ANNA: The tutor suggested weighing. We could give each household a set of bags and ask them to weigh their food waste every day for two weeks.
TOM: Two weeks might be short, but it's manageable. The trouble is the cost of the scales — thirty of them won't be cheap.
ANNA: We don't need thirty. Each household can use its own kitchen scale; we only have to buy five as loan sets, and they rotate between homes.
TOM: Good. What about the interviews? I'd rather do those at the end, once we have the numbers, so we know what to ask about.
ANNA: Agreed. And we must be careful with the term "food waste" — some people count vegetable peelings, others count only food that was once edible. We'll need a clear definition on the instruction sheet.
TOM: Let's draft that tonight and send it to her before Friday, since she's away the following week.`,
      questions: [
        {
          id: 'ielts-l1-s3-q1',
          stem: 'What is the tutor\'s main criticism of the students\' proposal?',
          options: [
            'The topic is not suitable for the course',
            'The method covers far too much ground',
            'They have not read enough published research',
            'The project would take too long to complete',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'Anna 转述导师意见：「She likes the topic but says our method is far too broad」，题目本身没问题，问题是方法范围太广（调查全城所有家庭），故选 B。',
        },
        {
          id: 'ielts-l1-s3-q2',
          stem: 'What does Anna suggest they compare?',
          options: [
            'Households in two different cities',
            'Households that compost with households that do not',
            'Families with children and families without children',
            'Households with high and low incomes',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'Anna 说「compare two groups — say thirty households who already compost and thirty who don\'t」，即堆肥家庭与不堆肥家庭的对比，故选 B。',
        },
        {
          id: 'ielts-l1-s3-q3',
          stem: 'Why do the students decide to weigh the food waste?',
          options: [
            'Weighing is cheaper than interviewing',
            'People are poor at estimating quantities',
            'The tutor insists on numerical data',
            'It means they do not have to visit any homes',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            'Tom 提出疑问「how do we measure the waste itself? People are notoriously bad at estimating quantities」，随后 Anna 说导师建议称重，可见称重的原因是人们估算不准，故选 B。',
        },
        {
          id: 'ielts-l1-s3-q4',
          stem: 'How do they plan to deal with the cost of the scales?',
          options: [
            'Borrow a set from the university',
            'Ask each household to buy its own',
            'Buy five and let households share them in turn',
            'Give up weighing and use diaries instead',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            'Anna 说「we only have to buy five as loan sets, and they rotate between homes」，即只买五套轮流借用，故选 C。',
        },
        {
          id: 'ielts-l1-s3-q5',
          stem: 'When will the students carry out the interviews?',
          options: [
            'Before the weighing begins',
            'During the two-week weighing period',
            'After they have the figures and know what to ask',
            'At the same time as the tutor\'s next visit',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            'Tom 说「I\'d rather do those at the end, once we have the numbers, so we know what to ask about」，Anna 表示同意，故选 C。',
        },
        {
          id: 'ielts-l1-s3-q6',
          stem: 'What will the students send to the tutor before Friday?',
          options: [
            'A draft definition and instruction sheet',
            'The completed interview transcripts',
            'The receipts for the scales they bought',
            'A list of the thirty households taking part',
          ],
          answer: 0,
          type: '四选一',
          explanation:
            '「We\'ll need a clear definition on the instruction sheet」，接着 Tom 说「Let\'s draft that tonight and send it to her before Friday」，其中的 that 指说明表上的定义，故选 A。',
        },
      ],
    },
    /* ---------------- Section 4：学术讲座 ---------------- */
    {
      id: 'ielts-l1-s4',
      title: 'Section 4 学术讲座：海洋酸化与珊瑚礁',
      transcript: `In this final lecture I want to explain how the ocean's chemistry is measured, and why those numbers matter for coral reefs.

When carbon dioxide dissolves in seawater it forms carbonic acid, which releases hydrogen ions. The immediate consequence is a fall in pH. Because that scale is logarithmic, a drop of 0.1 units represents roughly a thirty per cent increase in acidity — a change the surface ocean has taken about two hundred years to achieve, whereas natural fluctuations of similar size in the geological record unfolded over tens of thousands of years.

The second consequence is less obvious but equally important. Hydrogen ions combine with carbonate ions, and carbonate is the raw material that corals, molluscs and plankton use to build shells and skeletons. As carbonate becomes scarcer, calcification slows. Some organisms can partly compensate by spending more energy on shell-building, but that energy has to come from somewhere, usually from growth or reproduction.

It is worth noting that acidification does not act alone. Warming, nutrient runoff and overfishing all stress reefs, and a reef exposed to several pressures at once may decline far faster than experiments on any single factor would predict. That is why laboratory results, however clean, must be treated with caution when they are scaled up to a whole reef system.`,
      questions: [
        {
          id: 'ielts-l1-s4-q1',
          stem: 'What is the immediate chemical result of carbon dioxide dissolving in seawater?',
          options: [
            'A rise in water temperature',
            'The formation of carbonic acid and a fall in pH',
            'An increase in the amount of carbonate',
            'A rise in the salt content of the water',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '讲座开头说「When carbon dioxide dissolves in seawater it forms carbonic acid... The immediate consequence is a fall in pH」，即生成碳酸并导致 pH 下降，故选 B。碳酸根是随后被消耗的（C 错）；升温属于其他压力，不是溶解的直接化学结果（A 错）。',
        },
        {
          id: 'ielts-l1-s4-q2',
          stem: 'Why does a fall of 0.1 pH units matter so much?',
          options: [
            'The scale is logarithmic, so the change in acidity is large',
            'It is the largest change ever recorded in the ocean',
            'Measurements of pH are unreliable at that level',
            'It affects deep water only',
          ],
          answer: 0,
          type: '四选一',
          explanation:
            '原文「Because that scale is logarithmic, a drop of 0.1 units represents roughly a thirty per cent increase in acidity」，因为是对数刻度，0.1 的下降意味着约三成的酸度增加，故选 A。',
        },
        {
          id: 'ielts-l1-s4-q3',
          stem: 'How does the present rate of change compare with the geological record?',
          options: [
            'It is slower than natural fluctuations',
            'It is about the same speed',
            'It is far faster, happening over centuries rather than tens of thousands of years',
            'The two cannot be compared at all',
          ],
          answer: 2,
          type: '四选一',
          explanation:
            '原文对比：现在表层海洋用「about two hundred years」完成的变化，在地质记录中「unfolded over tens of thousands of years」，即当前速度快得多，故选 C。',
        },
        {
          id: 'ielts-l1-s4-q4',
          stem: 'Why does a shortage of carbonate ions affect marine organisms?',
          options: [
            'It makes seawater more acidic',
            'Carbonate is the raw material for shells and skeletons',
            'It reduces the amount of sunlight reaching them',
            'It stops them from reproducing altogether',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '原文「carbonate is the raw material that corals, molluscs and plankton use to build shells and skeletons. As carbonate becomes scarcer, calcification slows」，碳酸根是造壳造骨骼的原料，故选 B。',
        },
        {
          id: 'ielts-l1-s4-q5',
          stem: 'What is the cost to an organism of compensating for lower carbonate availability?',
          options: [
            'It must migrate to colder water',
            'Energy is diverted away from growth and reproduction',
            'Its shell becomes thicker but weaker',
            'It must eat more plankton',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '原文「Some organisms can partly compensate by spending more energy on shell-building, but that energy has to come from somewhere, usually from growth or reproduction」，能量被挪用于造壳，牺牲生长与繁殖，故选 B。',
        },
        {
          id: 'ielts-l1-s4-q6',
          stem: 'Why does the lecturer advise caution about laboratory results?',
          options: [
            'Laboratory measuring equipment is often inaccurate',
            'Reefs face several pressures at once, so single-factor experiments may underestimate the decline',
            'Corals behave differently in every ocean',
            'Experiments are unable to measure pH at all',
          ],
          answer: 1,
          type: '四选一',
          explanation:
            '原文指出酸化「does not act alone」，升温、营养盐径流与过度捕捞同时作用，「a reef exposed to several pressures at once may decline far faster than experiments on any single factor would predict」，故单一因素实验会低估衰退，选 B。',
        },
      ],
    },
  ],
};
