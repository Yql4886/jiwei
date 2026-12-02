import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { listeningQuestions, readingQuestions } from '../src/content/papers.js';
import { IELTS_LISTENING, IELTS_READING } from '../src/content/ieltsReading.js';
import { IELTS_SPEAKING, IELTS_WRITING } from '../src/content/ieltsWritingSpeaking.js';
import { setupTest } from './helpers.js';

function allCorrect(questions: { id: string; answer: number }[]) {
  const answers: Record<string, number> = {};
  for (const question of questions) answers[question.id] = question.answer;
  return answers;
}

function allWrong(questions: { id: string; answer: number }[]) {
  const answers: Record<string, number> = {};
  for (const question of questions) answers[question.id] = (question.answer + 1) % 4;
  return answers;
}

describe('雅思模考', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('概览给出四科题量', async () => {
    const res = await request(ctx.app).get('/api/ielts').expect(200);
    expect(res.body.reading.questionCount).toBe(readingQuestions(IELTS_READING).length);
    expect(res.body.reading.passageCount).toBe(3);
    expect(res.body.listening.questionCount).toBe(listeningQuestions(IELTS_LISTENING).length);
    expect(res.body.writing.tasks).toHaveLength(2);
    expect(res.body.speaking.part2Cards).toBe(IELTS_SPEAKING.part2.length);
  });

  it('阅读下发不含答案，全对换算出 band 9', async () => {
    const paper = await request(ctx.app).get('/api/ielts/reading').expect(200);
    expect(JSON.stringify(paper.body)).not.toContain('"answer"');
    expect(paper.body.test.passages).toHaveLength(3);

    const questions = readingQuestions(IELTS_READING);
    const full = await request(ctx.app)
      .post('/api/ielts/reading/submit')
      .send({ answers: allCorrect(questions), durationSeconds: 3000 })
      .expect(201);
    expect(full.body.attempt.correctCount).toBe(questions.length);
    expect(full.body.band).toBe(9);

    const zero = await request(ctx.app)
      .post('/api/ielts/reading/submit')
      .send({ answers: allWrong(questions) })
      .expect(201);
    expect(zero.body.band).toBe(0);
    expect(zero.body.attempt.detail).toHaveLength(questions.length);
  });

  it('听力文稿版同样能判分并换算 band', async () => {
    const paper = await request(ctx.app).get('/api/ielts/listening').expect(200);
    expect(paper.body.test.sections).toHaveLength(4);
    expect(JSON.stringify(paper.body)).not.toContain('"answer"');

    const questions = listeningQuestions(IELTS_LISTENING);
    const res = await request(ctx.app)
      .post('/api/ielts/listening/submit')
      .send({ answers: allCorrect(questions), durationSeconds: 1800 })
      .expect(201);
    expect(res.body.band).toBe(9);
    expect(res.body.attempt.kind).toBe('ielts-listening');
  });

  it('写作提交会记录字数并可关联习惯打卡', async () => {
    const habit = (
      await request(ctx.app)
        .post('/api/habits')
        .send({ name: '雅思备考', icon: '📝', frequencyType: 'daily', weeklyTarget: 1, weekdays: [] })
        .expect(201)
    ).body.habit;
    const task = IELTS_WRITING.tasks[0];

    const res = await request(ctx.app)
      .post('/api/ielts/writing/attempt')
      .send({
        taskId: task.id,
        part: task.part,
        text: 'The chart illustrates the proportion of commuters using different transport modes.',
        durationSeconds: 1200,
        habitId: habit.id,
        checkinDate: new Date().toISOString().slice(0, 10),
      })
      .expect(201);
    expect(res.body.attempt.kind).toBe('ielts-writing');
    expect(res.body.words).toBeGreaterThan(5);
    expect(res.body.checkin.source).toBe('exam');
  });

  it('口语提交会记录练习，写作范文只在写作接口里给', async () => {
    const card = IELTS_SPEAKING.part2[0];
    const res = await request(ctx.app)
      .post('/api/ielts/speaking/attempt')
      .send({ cueCardId: card.id, durationSeconds: 120 })
      .expect(201);
    expect(res.body.attempt.kind).toBe('ielts-speaking');
    expect(res.body.attempt.paperTitle).toContain(card.cueCard);

    const writing = await request(ctx.app).get('/api/ielts/writing').expect(200);
    expect(writing.body.test.tasks[0].model.length).toBeGreaterThan(100);

    const attempts = await request(ctx.app).get('/api/ielts/attempts').expect(200);
    expect(attempts.body.attempts.length).toBeGreaterThanOrEqual(1);
  });

  describe('真题（页面镜像，方案 B）', () => {
    const paperPath = '/api/ielts/listening/paper/book-14-test-1';

    it('列表里能看到已导入的真题', async () => {
      const res = await request(ctx.app).get('/api/ielts/listening/papers').expect(200);
      const ids = (res.body.papers as { id: string }[]).map((item) => item.id);
      expect(ids).toContain('book-14-test-1');
      const paper = (res.body.papers as { id: string; pageCount: number; scored: boolean }[]).find(
        (item) => item.id === 'book-14-test-1'
      );
      expect(paper?.pageCount).toBeGreaterThanOrEqual(4);
      expect(paper?.scored).toBe(true);
    });

    it('下发题面：有页面图片地址，但没有答案', async () => {
      const res = await request(ctx.app).get(paperPath).expect(200);
      expect(res.body.paper.pages.length).toBeGreaterThanOrEqual(4);
      expect(res.body.paper.pages[0].url).toMatch(/^\/ielts-papers\/book-14\/test-1\/p\d+\.jpg$/);
      expect(JSON.stringify(res.body)).not.toContain('"answers"');
      expect(res.body.paper.sections['1']).toBeTruthy();
    });

    const allRight = {
      '1': 'Canadian', '2': 'furniture', '3': 'park', '4': '250',
      '5': 'phone', '6': '10 September', '7': 'museum', '8': 'time',
      '9': 'blonde', '10': '87954 82361',
      '11': 'A', '12': 'C', '13': 'B', '14': 'E', '15': 'B', '16': 'B',
      '17': 'C', '18': 'A', '19': 'A', '20': 'C',
      '21': 'B', '22': 'A', '23': 'C', '24': 'B', '25': 'A',
      '26': 'B', '27': 'A', '28': 'F', '29': 'G', '30': 'C',
      '31': 'industry', '32': 'constant', '33': 'direction', '34': 'floor',
      '35': 'predictable', '36': 'bay', '37': 'gates', '38': 'fuel',
      '39': 'jobs', '40': 'migration',
    };

    it('全对 → 40/40、band 9，并写入记录', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: allRight, durationSeconds: 1800 })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
      expect(res.body.attempt.kind).toBe('ielts-listening');
      expect(res.body.attempt.paperId).toBe('book-14-test-1');

      /* 记录详情页能认出这是真题 */
      const detail = await request(ctx.app)
        .get(`/api/ielts/attempts/${res.body.attempt.id}`)
        .expect(200);
      expect(detail.body.paper.id).toBe('book-14-test-1');
      expect(detail.body.reviewQuestions).toEqual([]);
    });

    it('大小写/冠词/多余空格都不影响判分', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '2': '  THE Furniture ', '4': '£250' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });

    it('拼写只差一个字母：不计分，但标 nearMiss', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '31': 'industrj' } })
        .expect(201);
      expect(res.body.score.correct).toBe(39);
      const item = (res.body.result as { no: number; nearMiss: boolean; correct: boolean }[]).find(
        (row) => row.no === 31
      );
      expect(item?.correct).toBe(false);
      expect(item?.nearMiss).toBe(true);
      expect(res.body.band).toBe(9);
    });

    it('IN EITHER ORDER：11/12 写反了仍然算对', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '11': 'C', '12': 'A' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });

    it('一题都没答时拒绝提交', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: {} });
      expect(res.status).toBe(400);
    });

    it('未导入的卷子返回 404', async () => {
      await request(ctx.app).get('/api/ielts/listening/paper/book-99-test-9').expect(404);
      await request(ctx.app).post('/api/ielts/listening/paper/book-99-test-9/submit').send({ answers: { '1': 'x' } }).expect(404);
    });
  });

  describe('剑桥雅思 5（扫描件 · 页表驱动 · 三题一组）', () => {
    const paperPath = '/api/ielts/listening/paper/book-05-test-2';

    const allRight = {
      '1': 'passport photos', '2': 'bank statement', '3': '125', '4': '8',
      '5': '1.50', '6': '48', '7': 'local papers', '8': 'card', '9': 'Grantingham', '10': 'Friday',
      '11': 'C', '12': 'C', '13': 'A', '14': 'C', '15': 'A', '16': '£75,000', '17': 'computers',
      '18': 'C', '19': 'E', '20': 'F',
      '21': 'home', '22': 'dinner', '23': 'technical', '24': 'slang', '25': 'cooperation',
      '26': 'persuading', '27': 'editing', '28': 'complete', '29': 'experiment', '30': 'long',
      '31': '58', '32': 'desert', '33': 'science', '34': 'hospital', '35': 'ship',
      '36': 'platforms', '37': '3500', '38': 'ocean currents', '39': 'pollution', '40': 'young',
    };

    it('这套用页表定位，题面与答案都要能被识别', async () => {
      const paper = await request(ctx.app).get(paperPath).expect(200);
      expect(paper.body.paper.pages.length).toBe(6);
      expect(paper.body.paper.pages[0].url).toContain('/ielts-papers/book-05/test-2/');
      expect(paper.body.paper.scored).toBe(true);
    });

    it('18–20 是三题一组：打乱顺序仍然全对', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '18': 'F', '19': 'C', '20': 'E' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('括号表示可省略：只写 only guest 也算对', async () => {
      const res = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-05-test-4/submit')
        .send({ answers: { '8': 'only guest' } })
        .expect(201);
      const item = (res.body.result as { no: number; correct: boolean }[]).find(
        (row) => row.no === 8
      );
      expect(item?.correct).toBe(true);
    });
  });

  describe('剑桥雅思 15（扫描件 · 页表驱动 · PART 记法）', () => {
    const paperPath = '/api/ielts/listening/paper/book-15-test-1';
    const allRight = {
      '1': 'Jamieson', '2': 'afternoon', '3': 'communication', '4': 'week', '5': '10',
      '6': 'suit', '7': 'passport', '8': 'personality', '9': 'feedback', '10': 'time',
      '11': 'A', '12': 'B', '13': 'A', '14': 'C', '15': 'river', '16': '1422', '17': 'top',
      '18': 'pass', '19': 'steam', '20': 'capital',
      '21': 'G', '22': 'F', '23': 'A', '24': 'E', '25': 'B', '26': 'C', '27': 'C', '28': 'A',
      '29': 'B', '30': 'D',
      '31': 'shelter', '32': 'oil', '33': 'roads', '34': 'insects', '35': 'grass', '36': 'water',
      '37': 'soil', '38': 'dry', '39': 'simple', '40': 'nest',
    };

    it('这套用页表定位（PART 记法），题面可下发、可判分', async () => {
      const paper = await request(ctx.app).get(paperPath).expect(200);
      expect(paper.body.paper.pages.length).toBe(6);
      expect(paper.body.paper.pages[0].url).toContain('/ielts-papers/book-15/test-1/');
      expect(paper.body.paper.scored).toBe(true);
    });

    it('全对 → 40/40 band 9；29/30 写反也算对', async () => {
      const full = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: allRight })
        .expect(201);
      expect(full.body.score.correct).toBe(40);
      expect(full.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '29': 'D', '30': 'B' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 6（扫描件 · 三题一组 + 单题双答）', () => {
    const paperPath = '/api/ielts/listening/paper/book-06-test-1';
    const allRight = {
      '1': 'keep-fit', '2': 'swimming', '3': 'yoga', '4': 'salad bar', '5': '500', '6': '1',
      '7': '10 am, 4.30 pm', '8': '180', '9': 'assessment', '10': 'Kynchley',
      '11': 'B', '12': 'G', '13': 'C', '14': 'A', '15': 'E', '16': 'D',
      '17': '19th', '18': '7', '19': 'Monday, Thursday', '20': '18',
      '21': 'A', '22': 'in advance', '23': 'nursery', '24': 'annual fee', '25': 'tutor',
      '26': 'laptops', '27': 'printers', '28': 'report writing', '29': 'marketing', '30': 'individual',
      '31': 'feed', '32': 'metal', '33': 'restrictions', '34': 'ships', '35': 'England',
      '36': 'built', '37': 'poverty',
      '38': 'C', '39': 'E', '40': 'F',
    };

    it('全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: allRight })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('26/27 可换序；38–40 三题任意顺序；32 单题接受另一写法', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '26': 'printers', '27': 'laptops', '38': 'F', '39': 'C', '40': 'E', '32': 'leather' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 7（斜杠多写法 + 号码类答案）', () => {
    const paperPath = '/api/ielts/listening/paper/book-07-test-1';
    const allRight = {
      '1': 'taxi', '2': 'city centre', '3': 'wait', '4': 'door-to-door', '5': 'reserve a seat',
      '6': '17th October', '7': '12.30', '8': 'Thomson', '9': 'AC 936', '10': '3303 8450 2045 6837',
      '11': 'B', '12': 'A', '13': 'B', '14': 'C', '15': 'C', '16': 'A', '17': 'C', '18': 'A', '19': 'C', '20': 'B',
      '21': 'attitudes', '22': 'sex', '23': 'creativeness', '24': 'A', '25': 'B', '26': 'A', '27': 'B',
      '28': 'culture', '29': 'profits', '30': 'strain',
      '31': 'April', '32': 'children', '33': 'repeated', '34': 'human', '35': 'magic', '36': 'distance',
      '37': 'culture', '38': 'fires', '39': 'touching', '40': 'intact',
    };

    it('斜杠的第二种写法也算对，全对 → band 9', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: allRight })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('35&36 可换序（meat/cheese）', async () => {
      const paper4 = '/api/ielts/listening/paper/book-07-test-4';
      const swapped = {
        '34': 'water', '35': 'cheese', '36': 'meat',
      };
      const res = await request(ctx.app).post(`${paper4}/submit`).send({ answers: swapped }).expect(201);
      const rows = (res.body.result as { no: number; correct: boolean }[]).filter((r) => [34, 35, 36].includes(r.no));
      expect(rows.every((r) => r.correct)).toBe(true);
    });
  });

  describe('剑桥雅思 8（三题一组 + 四组顺序题）', () => {
    const paperPath = '/api/ielts/listening/paper/book-08-test-1';
    const allRight = {
      '1': 'C', '2': 'B', '3': '48 North Avenue', '4': 'WS6 2YH', '5': '01674 553242',
      '6': 'refreshments', '7': 'pianist', '8': '10.50', '9': '4', '10': '50%',
      '11': '1.30', '12': '25 December', '13': 'parking lot', '14': '45', '15': 'tables',
      '16': 'C', '17': 'F', '18': 'G', '19': 'B', '20': 'E',
      '21': 'A', '22': 'C', '23': 'A', '24': 'B', '25': 'B', '26': 'C', '27': 'F',
      '28': '12,000', '29': 'horses', '30': 'caves',
      '31': 'surface', '32': 'environment', '33': 'effects', '34': 'urban', '35': 'problems',
      '36': 'images', '37': 'patterns', '38': 'distortion', '39': 'traffic', '40': 'weather',
    };

    it('全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('16–18 三题任意顺序、19/20 与 25–27 换序都算对', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '16': 'G', '17': 'C', '18': 'F', '19': 'E', '20': 'B', '25': 'F', '26': 'B', '27': 'C' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 9（双写一题 + 顺序组）', () => {
    const paperPath = '/api/ielts/listening/paper/book-09-test-1';
    const allRight = {
      '1': 'answering the phone', '2': 'Hillsdunne Road', '3': 'library', '4': '4.45',
      '5': 'national holidays', '6': 'after 11', '7': 'clear voice', '8': 'think quickly',
      '9': '22 October', '10': 'Manuja',
      '11': 'branch', '12': 'west', '13': 'clothing', '14': '10', '15': 'running',
      '16': 'bags', '17': 'A', '18': 'A', '19': 'A', '20': 'E',
      '21': 'B', '22': 'C', '23': 'B', '24': 'A', '25': 'C', '26': 'B', '27': 'A', '28': 'B', '29': 'C', '30': 'B',
      '31': 'tides', '32': 'ears', '33': 'plants and animals', '34': 'feeding', '35': 'noise',
      '36': 'healthy', '37': 'group', '38': 'social', '39': 'leader', '40': 'network',
    };

    it('全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('33 是「两个都要写」，只写 plants 不算对；19/20 可换序', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '33': 'plants', '19': 'E', '20': 'A' } })
        .expect(201);
      const rows = (res.body.result as { no: number; correct: boolean }[]).filter((r) =>
        [19, 20, 33].includes(r.no)
      );
      expect(rows.find((r) => r.no === 33)?.correct).toBe(false);
      expect(rows.filter((r) => r.no === 19 || r.no === 20).every((r) => r.correct)).toBe(true);
    });
  });

  describe('剑桥雅思 10（方括号扫描件 · 100dpi 页面）', () => {
    const paperPath = '/api/ielts/listening/paper/book-10-test-1';
    const allRight = {
      '1': 'Ardleigh', '2': 'newspaper', '3': 'theme', '4': 'tent', '5': 'castle',
      '6': 'beaches', '7': '2020', '8': 'flight', '9': '429', '10': 'dinner',
      '11': 'A', '12': 'C',
      '13': 'health problems', '14': 'safety rules', '15': 'plan', '16': 'joining',
      '17': 'free entry', '18': 'peak', '19': 'guests', '20': 'photo cards',
      '21': 'C', '22': 'A', '23': 'B', '24': 'A', '25': 'C', '26': 'presentation',
      '27': 'model', '28': 'materials', '29': 'grant', '30': 'technical',
      '31': 'gene', '32': 'powers', '33': 'strangers', '34': 'erosion', '35': 'islands',
      '36': 'roads', '37': 'fishing', '38': 'reproduction', '39': 'method', '40': 'expansion',
    };

    it('全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('11&12 可换序（A/C）', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '11': 'C', '12': 'A' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 4（外部答案版 · 对照题面核对过）', () => {
    const paperPath = '/api/ielts/listening/paper/book-04-test-1';
    const allRight = {
      '1': 'shopping', '2': 'guided tours', '3': 'more than 12', '4': 'notice board',
      '5': '13th February', '6': 'Tower of London', '7': 'Bristol', '8': 'American Museum',
      '9': 'student newspaper', '10': 'Yentob',
      '11': 'coal and firewood', '12': 'local craftsmen', '13': '160', '14': 'Woodside',
      '15': 'Ticket Office', '16': 'Gift Shop', '17': 'Workshop', '18': 'Showroom',
      '19': 'Cafe', '20': 'cottages',
      '21': 'A', '22': 'C', '23': 'E', '24': 'B', '25': 'G', '26': 'F', '27': 'C',
      '28': 'D', '29': 'A', '30': 'B',
      '31': 'cities', '32': 'windy', '33': 'humid', '34': 'shady', '35': 'dangerous',
      '36': 'leaves', '37': 'ground', '38': 'reduce', '39': 'low', '40': 'space',
    };

    it('这套用外部答案，全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('第 11 题两个空可换序、同义词也认（shaded / firewood and coal）', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '11': 'firewood and coal', '34': 'shaded' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 4 Test 2–4（外部答案 · 一个题号两个字母的写法）', () => {
    const t2 = {
      '1': 'C', '2': 'C', '3': 'B', '4': 'B', '5': 'A',
      '6': 'Cathedral', '7': 'Markets', '8': 'Gardens', '9': 'Art Gallery', '10': 'climb the tower',
      '11': 'C', '12': 'B', '13': 'A', '14': 'C', '15': 'B', '16': 'C', '17': 'A', '18': 'B', '19': 'B', '20': 'A',
      '21': 'collecting data', '22': '1,500', '23': '5', '24': '3000-4000',
      '25': 'B', '26': 'C',
      '27': 'Mehta', '28': 'Survey', '29': 'London University Press', '30': '1988',
      '31': 'C', '32': 'A',
      '33': 'mass media', '34': 'academic circles', '35': 'specialist knowledge', '36': 'unaware',
      '37': 'individual customers', '38': 'illegal profit',
      '39': 'D', '40': 'E',
    };

    it('Test 2 全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-04-test-2/submit')
        .send({ answers: t2 })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('Test 2 的 25/26、39/40 可换序', async () => {
      const res = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-04-test-2/submit')
        .send({ answers: { ...t2, '25': 'C', '26': 'B', '39': 'E', '40': 'D' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });

    it('Test 3 的第 38 题要两个字母：DF 对，只写 D 错', async () => {
      const base = { '38': 'DF', '40': 'A C' };
      const ok = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-04-test-3/submit')
        .send({ answers: base })
        .expect(201);
      const rows = (ok.body.result as { no: number; correct: boolean }[]).filter((r) => r.no === 38 || r.no === 40);
      expect(rows.every((r) => r.correct)).toBe(true);

      const partial = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-04-test-3/submit')
        .send({ answers: { '38': 'D' } })
        .expect(201);
      const row38 = (partial.body.result as { no: number; correct: boolean }[]).find((r) => r.no === 38);
      expect(row38?.correct).toBe(false);
    });
  });

  describe('剑桥雅思 11（五组顺序题 + 多答案写法）', () => {
    const paperPath = '/api/ielts/listening/paper/book-11-test-2';
    const allRight = {
      '1': 'hostel', '2': 'Buckleigh', '3': 'PE9 7QT', '4': 'waiter', '5': 'politics',
      '6': 'cycling', '7': 'cinema', '8': 'disabled', '9': '4.30 pm', '10': '07788 136711',
      '11': 'A', '12': 'B', '13': 'B', '14': 'D', '15': 'C', '16': 'E',
      '17': 'G', '18': 'D', '19': 'B', '20': 'F',
      '21': 'A', '22': 'A', '23': 'C', '24': 'B', '25': 'B', '26': 'B',
      '27': 'A', '28': 'D', '29': 'C', '30': 'E',
      '31': 'social', '32': 'factory', '33': 'canal', '34': 'bridge', '35': 'box',
      '36': 'screen', '37': 'rubber', '38': 'curved', '39': 'curtains', '40': 'international',
    };

    it('全对 → 40/40 band 9', async () => {
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(res.body.score.correct).toBe(40);
      expect(res.body.band).toBe(9);
    });

    it('五组「IN EITHER ORDER」全部换序也算对', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight,
          '11': 'B', '12': 'A', '13': 'D', '14': 'B', '15': 'E', '16': 'C',
          '27': 'D', '28': 'A', '29': 'E', '30': 'C' } })
        .expect(201);
      expect(res.body.score.correct).toBe(40);
    });

    it('只有一题没答时不给满分', async () => {
      const partial = { ...allRight };
      delete (partial as Record<string, string>)['40'];
      const res = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: partial }).expect(201);
      expect(res.body.score.correct).toBe(39);
    });
  });

  describe('剑桥雅思 12（套号从 Test 5 开始）', () => {
    const paperPath = '/api/ielts/listening/paper/book-12-test-5';
    const allRight = {
      '1': 'mountains', '2': 'horse', '3': 'gardens', '4': 'lunch', '5': 'map',
      '6': 'experience', '7': "Ratcheson's", '8': 'helmet', '9': 'shops', '10': '267',
      '11': 'A', '12': 'A', '13': 'C', '14': 'C', '15': 'A', '16': 'E',
      '17': 'F', '18': 'C', '19': 'D', '20': 'B',
      '21': 'B', '22': 'C', '23': 'C', '24': 'budget', '25': 'employment', '26': 'safety',
      '27': 'insurance', '28': 'diary', '29': 'database', '30': 'museum',
      '31': 'damage', '32': 'side effects', '33': 'bridge', '34': 'confusion',
      '35': 'smartphone', '36': 'resources', '37': 'unnecessary', '38': 'chocolate bar',
      '39': 'problem', '40': 'market share',
    };

    it('套号是 5–8，题面与答案都能取到', async () => {
      const paper = await request(ctx.app).get(paperPath).expect(200);
      expect(paper.body.paper.title).toContain('Test 5');
      expect(paper.body.paper.pages.length).toBe(6);
      expect(paper.body.paper.scored).toBe(true);
    });

    it('全对 → 40/40 band 9；15&16 可换序', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '15': 'E', '16': 'A' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 13（最后一本 · PDF 页码比印刷页码大 1）', () => {
    const paperPath = '/api/ielts/listening/paper/book-13-test-2';
    const allRight = {
      '1': 'races', '2': 'insurance', '3': 'Jerriz', '4': '25', '5': 'stadium', '6': 'park',
      '7': 'coffee', '8': 'leader', '9': 'route', '10': 'lights',
      '11': 'C', '12': 'B', '13': 'C', '14': 'B', '15': 'B', '16': 'A',
      '17': 'C', '18': 'E', '19': 'B', '20': 'D',
      '21': 'B', '22': 'A', '23': 'C', '24': 'C', '25': 'A', '26': 'A', '27': 'C', '28': 'D',
      '29': 'G', '30': 'B',
      '31': 'location', '32': 'world', '33': 'personal', '34': 'attention', '35': 'name',
      '36': 'network', '37': 'frequency', '38': 'colour', '39': 'brain', '40': 'self',
    };

    it('全对 → 40/40 band 9；17&18、19&20 换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '17': 'E', '18': 'C', '19': 'D', '20': 'B' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('英式/美式拼写都认：T1 第 36 题 behavior、T2 第 38 题 color', async () => {
      const t1 = await request(ctx.app)
        .post('/api/ielts/listening/paper/book-13-test-1/submit')
        .send({ answers: { '36': 'behavior' } })
        .expect(201);
      const row36 = (t1.body.result as { no: number; correct: boolean }[]).find((r) => r.no === 36);
      expect(row36?.correct).toBe(true);

      const t2 = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { '38': 'color' } })
        .expect(201);
      const row38 = (t2.body.result as { no: number; correct: boolean }[]).find((r) => r.no === 38);
      expect(row38?.correct).toBe(true);
    });
  });

  describe('剑桥雅思 16（PART 记法 · 多组顺序题）', () => {
    const paperPath = '/api/ielts/listening/paper/book-16-test-1';
    const allRight = {
      '1': 'egg', '2': 'tower', '3': 'car', '4': 'animals', '5': 'bridge', '6': 'film',
      '7': 'decorate', '8': 'Wednesdays', '9': 'Fradstone', '10': 'parking',
      '11': 'C', '12': 'A', '13': 'B', '14': 'C', '15': 'H', '16': 'C', '17': 'G', '18': 'B',
      '19': 'I', '20': 'A',
      '21': 'C', '22': 'E', '23': 'B', '24': 'E',
      '25': 'D', '26': 'C', '27': 'A', '28': 'H', '29': 'F', '30': 'G',
      '31': 'practical', '32': 'publication', '33': 'choices', '34': 'negative', '35': 'play',
      '36': 'capitalism', '37': 'depression', '38': 'logic', '39': 'opportunity', '40': 'practise',
    };

    it('全对 → 40/40 band 9；21/22 与 23/24 换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '21': 'E', '22': 'C', '23': 'E', '24': 'B' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });
  });

  describe('剑桥雅思 17（三组顺序题 · 页数最紧的一本）', () => {
    const paperPath = '/api/ielts/listening/paper/book-17-test-1';
    const allRight = {
      '1': 'litter', '2': 'dogs', '3': 'insects', '4': 'butterflies', '5': 'wall',
      '6': 'island', '7': 'boots', '8': 'beginners', '9': 'spoons', '10': '35',
      '11': 'A', '12': 'C', '13': 'B', '14': 'B',
      '15': 'A', '16': 'D', '17': 'B', '18': 'C', '19': 'D', '20': 'E',
      '21': 'A', '22': 'B', '23': 'B', '24': 'A', '25': 'C', '26': 'C', '27': 'A',
      '28': 'E', '29': 'F', '30': 'C',
      '31': 'puzzle', '32': 'logic', '33': 'confusion', '34': 'meditation', '35': 'stone',
      '36': 'coins', '37': 'tree', '38': 'breathing', '39': 'paper', '40': 'anxiety',
    };

    it('全对 → 40/40 band 9；15/16、17/18、19/20 三组全部换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '15': 'D', '16': 'A', '17': 'C', '18': 'B', '19': 'E', '20': 'D' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('第 1 页就是 Test 1（这本书几乎没有前置页），首题页是 p3', async () => {
      const paper = await request(ctx.app).get(paperPath).expect(200);
      expect(paper.body.paper.pages[0].url).toContain('/ielts-papers/book-17/test-1/p3.jpg');
    });
  });

  describe('剑桥雅思 18（多组顺序题 · 含邮编与时间）', () => {
    const paperPath = '/api/ielts/listening/paper/book-18-test-1';
    const allRight = {
      '1': 'DW30 7YZ', '2': '24 April', '3': 'dentist', '4': 'parking', '5': 'Claxton',
      '6': 'late', '7': 'evening', '8': 'supermarket', '9': 'pollution', '10': 'storage',
      '11': 'C', '12': 'A', '13': 'A', '14': 'B', '15': 'E',
      '16': 'B', '17': 'G', '18': 'D', '19': 'A', '20': 'F',
      '21': 'A', '22': 'B', '23': 'A', '24': 'C', '25': 'B', '26': 'A',
      '27': 'B', '28': 'E', '29': 'A', '30': 'C',
      '31': 'fences', '32': 'family', '33': 'helicopters', '34': 'stress', '35': 'sides',
      '36': 'breathing', '37': 'feet', '38': 'employment', '39': 'weapons', '40': 'tourism',
    };

    it('全对 → 40/40 band 9；三组顺序题全部换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '14': 'E', '15': 'B', '27': 'E', '28': 'B', '29': 'C', '30': 'A' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('邮编小写、日期写成 24th April 也认', async () => {
      const res = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { '1': 'dw30 7yz', '2': '24th April' } })
        .expect(201);
      const rows = (res.body.result as { no: number; correct: boolean }[]).filter((r) => r.no === 1 || r.no === 2);
      expect(rows.every((r) => r.correct)).toBe(true);
    });
  });

  describe('剑桥雅思 19（最后一本 · 达到 64 套）', () => {
    const paperPath = '/api/ielts/listening/paper/book-19-test-1';
    const allRight = {
      '1': '69', '2': 'stream', '3': 'data', '4': 'map', '5': 'visitors', '6': 'sounds',
      '7': 'freedom', '8': 'skills', '9': '4.95', '10': 'leaders',
      '11': 'B', '12': 'A', '13': 'B', '14': 'C', '15': 'A', '16': 'G', '17': 'C', '18': 'B',
      '19': 'D', '20': 'A',
      '21': 'B', '22': 'D', '23': 'A', '24': 'E',
      '25': 'D', '26': 'G', '27': 'C', '28': 'B', '29': 'F', '30': 'H',
      '31': 'walls', '32': 'son', '33': 'fuel', '34': 'oxygen', '35': 'rectangular',
      '36': 'lamps', '37': 'family', '38': 'winter', '39': 'soil', '40': 'rain',
    };

    it('全对 → 40/40 band 9；21/22、23/24 换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '21': 'D', '22': 'B', '23': 'E', '24': 'A' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('题库到齐：至少 64 套，且每一套都可判分', async () => {
      const list = await request(ctx.app).get('/api/ielts/listening/papers').expect(200);
      const papers = list.body.papers as { scored: boolean }[];
      expect(papers.length).toBeGreaterThanOrEqual(64);
      expect(papers.every((item) => item.scored)).toBe(true);
    });
  });

  describe('剑桥雅思 21（最后一本 · 68 套收尾）', () => {
    const paperPath = '/api/ielts/listening/paper/book-21-test-1';
    const allRight = {
      '1': '10', '2': 'weather', '3': 'safety', '4': 'discount', '5': 'dictionary',
      '6': 'certificate', '7': 'towel', '8': 'cafe', '9': 'videos', '10': 'Lockers',
      '11': 'A', '12': 'B', '13': 'A', '14': 'A', '15': 'A', '16': 'C', '17': 'C', '18': 'A',
      '19': 'B', '20': 'C',
      '21': 'B', '22': 'D', '23': 'C', '24': 'E',
      '25': 'G', '26': 'B', '27': 'F', '28': 'H', '29': 'A', '30': 'E',
      '31': 'metals', '32': 'slow', '33': 'demand', '34': 'equator', '35': 'recycle',
      '36': 'fungus', '37': 'weather', '38': 'strong', '39': 'roots', '40': 'soil',
    };

    it('全对 → 40/40 band 9；21/22、23/24 换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '21': 'D', '22': 'B', '23': 'E', '24': 'C' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('题库收尾：68 套全部可判分', async () => {
      const list = await request(ctx.app).get('/api/ielts/listening/papers').expect(200);
      const papers = list.body.papers as { scored: boolean }[];
      expect(papers.length).toBeGreaterThanOrEqual(68);
      expect(papers.every((item) => item.scored)).toBe(true);
    });
  });

  describe('剑桥雅思 20（答案印在每套 Part 4 下一页 · 72 套收官）', () => {
    const paperPath = '/api/ielts/listening/paper/book-20-test-1';
    const allRight = {
      '1': 'fish', '2': 'roof', '3': 'Spanish', '4': 'vegetarians', '5': 'Audley',
      '6': 'hotel', '7': 'reviews', '8': 'local', '9': '30', '10': 'average',
      '11': 'A', '12': 'B', '13': 'C', '14': 'A', '15': 'B', '16': 'C',
      '17': 'A', '18': 'E', '19': 'C', '20': 'E',
      '21': 'C', '22': 'E', '23': 'A', '24': 'C', '25': 'A', '26': 'B',
      '27': 'A', '28': 'B', '29': 'A', '30': 'C',
      '31': 'factories', '32': 'dead', '33': 'whale', '34': 'apartments', '35': 'park',
      '36': 'art', '37': 'beaches', '38': 'ferry', '39': 'bikes', '40': 'drone',
    };

    it('全对 → 40/40 band 9；五组顺序题换序也算对', async () => {
      const ok = await request(ctx.app).post(`${paperPath}/submit`).send({ answers: allRight }).expect(201);
      expect(ok.body.score.correct).toBe(40);
      expect(ok.body.band).toBe(9);

      const swapped = await request(ctx.app)
        .post(`${paperPath}/submit`)
        .send({ answers: { ...allRight, '17': 'E', '18': 'A', '19': 'E', '20': 'C',
          '21': 'E', '22': 'C', '23': 'C', '24': 'A', '25': 'B', '26': 'A' } })
        .expect(201);
      expect(swapped.body.score.correct).toBe(40);
    });

    it('全部 18 本到齐：72 套且都可判分', async () => {
      const list = await request(ctx.app).get('/api/ielts/listening/papers').expect(200);
      const papers = list.body.papers as { scored: boolean }[];
      expect(papers.length).toBeGreaterThanOrEqual(72);
      expect(papers.every((item) => item.scored)).toBe(true);
    });
  });
});
