const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const state = new Map();
const context = vm.createContext({
  window: {},
  localStorage: {getItem: key => state.get(key) || null, setItem: (key, value) => state.set(key, value)}
});
vm.runInContext(fs.readFileSync(path.join(__dirname, 'question-bank.js'), 'utf8'), context);
const bank = context.window.MathQuestionBank;
assert.equal(bank.total, 100000);
const number = text => Number(String(text).replaceAll('.', '').replace(',', '.'));
const answerNumber = q => number(q.answer.match(/\d[\d.,]*/)[0]);
const matched = (q, pattern) => {
  const result = q.question.match(pattern);
  assert.ok(result, `Unexpected wording: ${q.id}: ${q.question}`);
  return result.slice(1).map(number);
};
function verifyMath(q) {
  let a, b, c, d, expected;
  switch (q.topic) {
    case 'g1-numbers': case 'g2-numbers': {
      const nums = matched(q, /các số (\d+), (\d+), (\d+), (\d+), số nào/);
      expected = q.question.includes('lớn nhất') ? Math.max(...nums) : Math.min(...nums);
      const optNums = q.options.map(number).sort((x, y) => x - y);
      const sorted = [...nums].sort((x, y) => x - y);
      assert.equal(optNums.join(','), sorted.join(','), `${q.id}: options must match the 4 numbers in the question`);
      break;
    }
    case 'g1-add': {
      const missing = q.question.match(/^(\d+) \+ \? = (\d+)$/);
      if (missing) { expected = number(missing[2]) - number(missing[1]); break; }
      const result = q.question.match(/([\d.]+) ([+−]) ([\d.]+) =/);
      assert.ok(result, q.question);
      a = number(result[1]); b = number(result[3]);
      expected = result[2] === '+' ? a + b : a - b;
      break;
    }
    case 'g2-add': case 'g4-operations': {
      const result = q.question.match(/([\d.]+) ([+−×:]) ([\d.]+) =/);
      assert.ok(result, q.question);
      a = number(result[1]); b = number(result[3]);
      expected = result[2] === '+' ? a+b : result[2] === '−' ? a-b : result[2] === '×' ? a*b : a/b;
      break;
    }
    case 'g1-shapes': {
      const target = q.question.match(/([▲●■▬])\?$/);
      assert.ok(target, `Missing shape symbol: ${q.question}`);
      expected = [...q.question.split('có bao nhiêu')[0]].filter(ch => ch === target[1]).length;
      break;
    }
    case 'g1-measure':
      if (q.question.includes('Đồng hồ')) { [a] = matched(q, /kim ngắn chỉ số (\d+), kim dài chỉ số 12/); expected = a; }
      else if (q.question.includes('nối thêm')) { [a,b] = matched(q, /dài (\d+) cm, nối thêm (\d+) cm/); expected = a + b; }
      else { [a,b] = matched(q, /dài (\d+) cm, cắt đi (\d+) cm/); expected = a - b; }
      break;
    case 'g1-data':
      if (q.question.includes('Giỏ A')) { [a,b] = matched(q, /giỏ A có (\d+) quả và giỏ B có (\d+) quả/i); expected = a + b; }
      else { [a,b] = matched(q, /rổ có (\d+) quả, lấy ra (\d+) quả/); expected = a - b; }
      break;
    case 'g2-times':
      if (q.question.includes('chia đều')) { [a,b] = matched(q, /Có (\d+) .+ chia đều vào (\d+)/); expected=a/b; }
      else { [a,b] = matched(q, /Có (\d+) .+, mỗi .+ có (\d+) /); expected=a*b; }
      break;
    case 'g2-measure':
      if (q.question.includes('Đồng hồ')) {
        const cm = q.question.match(/kim ngắn chỉ qua số (\d+), kim dài chỉ số (3|6)/);
        assert.ok(cm, q.question);
        const min = cm[2] === '3' ? 15 : 30;
        assert.equal(q.answer, `${cm[1]} giờ ${min} phút`, `${q.id}: ${q.question} → ${q.answer}`);
        return;
      }
      if (q.question.includes(' m ')) { [a,b] = matched(q, /(\d+) m (\d+) cm/); expected = a * 100 + b; }
      else if (q.question.includes(' dm ')) { [a,b] = matched(q, /(\d+) dm (\d+) cm/); expected = a * 10 + b; }
      else { [a,b] = matched(q, /nhất đựng (\d+) lít .+, can thứ hai đựng (\d+) lít/); expected = a + b; }
      break;
    case 'g2-data':
      if (q.question.includes('2A trồng')) { [a,b] = matched(q, /2A trồng (\d+) cây, lớp 2B trồng (\d+) cây/); expected = a + b; }
      else { [a,b] = matched(q, /tổ 1 vẽ (\d+) bức tranh, tổ 2 vẽ (\d+) bức tranh/); expected = a - b; }
      break;
    case 'g3-numbers': {
      const romanMap = {I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12,XIII:13,XIV:14,XV:15,XVI:16,XVII:17,XVIII:18,XIX:19,XX:20};
      const r2n = q.question.match(/^Chữ số La Mã ([IVX]+) /);
      if (r2n) { expected = romanMap[r2n[1]]; assert.ok(expected >= 1 && expected <= 20); break; }
      const n2r = q.question.match(/^Số (\d+) viết bằng chữ số La Mã /);
      if (n2r) {
        assert.equal(romanMap[q.answer], Number(n2r[1]), `${q.id}: ${q.question} → ${q.answer}`);
        return;
      }
      [a] = matched(q, /số ([\d.]+) là/); expected=Math.floor(a/1000)%10; break;
    }
    case 'g3-times':
      if (q.question.includes('số dư')) {
        const dm = q.question.match(/Phép chia (\d+) : (\d+) có thương và số dư/);
        assert.ok(dm, q.question);
        const dividend = Number(dm[1]), divisor = Number(dm[2]);
        const qVal = Math.floor(dividend / divisor), rem = dividend % divisor;
        assert.ok(rem > 0 && rem < divisor, `${q.id}: số dư không hợp lệ`);
        assert.equal(q.answer, `${qVal} (dư ${rem})`, `${q.id}: ${q.question} → ${q.answer}`);
        return;
      }
      if (q.question.includes('+')) { [a,b,c] = matched(q, /(\d+) \+ (\d+) × (\d+) =/); expected = a + b * c; }
      else { [a,b] = matched(q, /(\d+) × (\d+) =/); expected = a * b; }
      break;
    case 'g3-fractions':
      [d] = matched(q, /thành (\d+) phần bằng nhau/);
      assert.ok(d >= 2 && d <= 9, `${q.id}: phân số lớp 3 ngoài phạm vi 1/2 đến 1/9`);
      assert.equal(q.answer, `1/${d}`); return;
    case 'g3-perimeter':
      if (q.question.includes('Hình vuông')) { [a] = matched(q, /cạnh dài (\d+) cm/); expected = 4 * a; }
      else if (q.question.includes('Diện tích')) { [a,b] = matched(q, /dài (\d+) cm và chiều rộng (\d+) cm/); expected = a * b; }
      else { [a,b] = matched(q, /dài (\d+) cm và (\d+) cm/); expected = 2 * (a + b); }
      break;
    case 'g3-time': {
      if (q.question.includes('bằng bao nhiêu phút')) { [a,b] = matched(q, /(\d+) giờ (\d+) phút/); expected = a * 60 + b; break; }
      [a,b] = matched(q, /chỉ (\d+):00\. Sau (\d+) phút/);
      const minutes=a*60+b;
      assert.equal(q.answer, `${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,'0')}`); return;
    }
    case 'g3-data': [a,b] = matched(q, /thu gom (\d+) vỏ lon, tổ Hai thu gom (\d+) vỏ lon/); expected=a+b; break;
    case 'g4-numbers': [a] = matched(q, /số ([\d.]+) đến hàng nghìn/); expected=Math.round(a/1000)*1000; break;
    case 'g4-fractions': case 'g5-fractions': {
      const mul = q.question.match(/(\d+)\/(\d+) × (\d+) =/);
      if (mul) {
        assert.equal(q.answer, `${number(mul[1]) * number(mul[3])}/${number(mul[2])}`);
        return;
      }
      const mulDiv2 = q.question.match(/(\d+)\/(\d+) ([×:]) (\d+)\/(\d+) =/);
      if (mulDiv2) {
        const na = number(mulDiv2[1]), nb = number(mulDiv2[2]), nc = number(mulDiv2[4]), nd = number(mulDiv2[5]);
        assert.equal(q.answer, mulDiv2[3] === '×' ? `${na * nc}/${nb * nd}` : `${na * nd}/${nb * nc}`);
        return;
      }
      const result=q.question.match(/(\d+)\/(\d+) ([+−]) (\d+)\/(\d+)/);
      assert.ok(result,q.question);
      a=number(result[1]); d=number(result[2]); b=number(result[4]);
      assert.equal(d,number(result[5]));
      assert.equal(q.answer,`${result[3]==='+'?a+b:a-b}/${d}`); return;
    }
    case 'g4-geometry':
      if (q.question.includes('m²')) { [a,b] = matched(q, /(\d+) m² (\d+) dm²/); expected = a * 100 + b; }
      else if (q.question.includes('bình hành')) { [a,b] = matched(q, /đáy (\d+) cm và chiều cao (\d+) cm/); expected = a * b; }
      else { [a,b] = matched(q, /dài (\d+) cm và (\d+) cm/); expected = a * b; }
      break;
    case 'g4-data':
      if (q.question.includes('Tổng của hai số')) { [a,b] = matched(q, /Tổng của hai số là (\d+), hiệu của hai số là (\d+)/); expected = (a + b) / 2; }
      else { [a,b,c] = matched(q, /lần lượt (\d+), (\d+), (\d+) trang/); expected = (a + b + c) / 3; }
      break;
    case 'g5-decimals': {
      const mul = q.question.match(/([\d,]+) × (\d+) =/);
      if (mul) { expected = Math.round(number(mul[1]) * number(mul[2]) * 10) / 10; break; }
      const div = q.question.match(/([\d,]+) : (\d+) =/);
      if (div) { expected = Math.round((number(div[1]) / number(div[2])) * 10) / 10; break; }
      const result=q.question.match(/([\d,]+) ([+−]) ([\d,]+) =/);
      assert.ok(result,q.question);
      expected=result[2]==='+'?number(result[1])+number(result[3]):number(result[1])-number(result[3]);
      expected=Math.round(expected*10)/10;
      break;
    }
    case 'g5-ratio':
      if (q.question.includes('được giảm')) { [a,b] = matched(q, /giá ([\d.]+) đồng, được giảm (\d+)%/); expected = a * b / 100; }
      else { [a,b] = matched(q, /(\d+)% của ([\d.]+)/); expected = a * b / 100; }
      break;
    case 'g5-volume':
      if (q.question.includes('Hình thang')) { [a,b,c] = matched(q, /đáy lớn (\d+) cm, đáy bé (\d+) cm và chiều cao (\d+) cm/); expected = (a + b) * c / 2; }
      else if (q.question.includes('m³')) { [a,b] = matched(q, /(\d+) m³ (\d+) dm³/); expected = a * 1000 + b; }
      else { [a,b,c] = matched(q, /dài (\d+) cm, rộng (\d+) cm, cao (\d+) cm/); expected = a * b * c; }
      break;
    case 'g5-speed':
      if (q.question.includes('Vận tốc của xe')) { [a,b] = matched(q, /quãng đường (\d+) km trong (\d+) giờ/); expected = a / b; }
      else if (q.question.includes('Thời gian đi')) { [a,b] = matched(q, /quãng đường (\d+) km với vận tốc (\d+) km\/giờ/); expected = a / b; }
      else { [a,b] = matched(q, /vận tốc (\d+) km\/giờ trong (\d+) giờ/); expected = a * b; }
      break;
    case 'g5-data':
      if (q.question.includes('quạt tròn')) { [a,b] = matched(q, /của ([\d.]+) học sinh cho biết có (\d+)%/); expected = a * b / 100; }
      else { [a,b] = matched(q, /mượn (\d+) cuốn sách vào thứ Hai và (\d+) cuốn/); expected = a + b; }
      break;
    default: throw new Error(`Missing math validation: ${q.topic}`);
  }
  assert.equal(answerNumber(q), expected, `${q.id}: ${q.question} → ${q.answer}`);
}
const seenIds = new Set(), seenQuestions = new Set();
const byGrade = [0, 0, 0, 0, 0, 0];
for (const [topic, count] of Object.entries(bank.counts)) {
  for (let i = 0; i < count; i++) {
    const q = bank.at(topic, i);
    assert.equal(q.topic, topic);
    assert.ok(q.grade >= 1 && q.grade <= 5);
    assert.ok(q.question && q.explanation && q.answer);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options.filter(option => option === q.answer).length, 1);
    assert.equal(q.source, 'Câu luyện tập tự biên soạn');
    assert.equal(q.curriculumReference, bank.curriculumReference);
    if (q.grade === 1) for (const option of q.options) {
      assert.ok(number(option.match(/\d+/)[0]) <= 100, `${q.id}: lựa chọn vượt phạm vi 100`);
    }
    verifyMath(q);
    if (q.grade === 1 && ((topic === 'g1-add') || (topic === 'g1-data') || (topic === 'g1-measure' && !q.question.includes('Đồng hồ')))) {
      let operands;
      if (topic === 'g1-add') {
        const add = q.question.match(/^(?:Tính: )?(\d+) \+ (\d+) =/);
        const subtract = q.question.match(/^(?:Tính: )?(\d+) − (\d+) =/);
        const missing = q.question.match(/^(\d+) \+ \? = (\d+)$/);
        operands = add ? [Number(add[1]), Number(add[2])]
          : subtract ? [Number(subtract[1]) - Number(subtract[2]), Number(subtract[2])]
          : [Number(missing[1]), Number(missing[2]) - Number(missing[1])];
      } else if (topic === 'g1-measure') {
        if (q.question.includes('nối thêm')) operands = matched(q, /dài (\d+) cm, nối thêm (\d+) cm/);
        else { const [totalLen, cut] = matched(q, /dài (\d+) cm, cắt đi (\d+) cm/); operands = [totalLen - cut, cut]; }
      } else {
        if (q.question.includes('Giỏ A')) operands = matched(q, /giỏ A có (\d+) quả và giỏ B có (\d+) quả/i);
        else { const [totalQty, taken] = matched(q, /rổ có (\d+) quả, lấy ra (\d+) quả/); operands = [totalQty - taken, taken]; }
      }
      assert.ok(operands[0] >= 1 && operands[1] >= 1 && operands[0] + operands[1] <= 100 && operands[0] % 10 + operands[1] % 10 < 10,
        `${q.id}: phép tính lớp 1 có nhớ hoặc vượt 100`);
    }
    if (topic === 'g3-times' && !q.question.includes('+') && !q.question.includes('số dư')) {
      const [multiplicand, multiplier] = matched(q, /(\d+) × (\d+) =/);
      let value = multiplicand, carry = 0, carries = 0, previousCarried = false;
      while (value > 0) {
        const product = value % 10 * multiplier + carry;
        carry = Math.floor(product / 10);
        const carried = carry > 0;
        assert.ok(!carried || !previousCarried, `${q.id}: nhớ liên tiếp`);
        if (carried) carries++;
        previousCarried = carried;
        value = Math.floor(value / 10);
      }
      assert.ok(carries <= 2 && multiplicand * multiplier <= 99999, `${q.id}: phép nhân lớp 3 vượt phạm vi`);
    }
    assert.ok(!seenIds.has(q.id), `Duplicate ID: ${q.id}`);
    assert.ok(!seenQuestions.has(q.question), `Duplicate question: ${q.question}`);
    seenIds.add(q.id); seenQuestions.add(q.question); byGrade[q.grade]++;
  }
}
for (let grade = 1; grade <= 5; grade++) {
  assert.equal(byGrade[grade], 20000);
  assert.equal(bank.countForGrade(grade), 20000);
}
const first = bank.next('g1-add'), second = bank.next('g1-add');
assert.notEqual(first.id, second.id);
const beforePeek = bank.remaining('g1-measure');
const peek0 = bank.peek('g1-measure', 0), peek1 = bank.peek('g1-measure', 1);
assert.ok(peek0 && peek1 && peek0.id !== peek1.id);
assert.equal(bank.remaining('g1-measure'), beforePeek);
assert.equal(bank.next('g1-measure').id, peek0.id);
assert.equal(bank.remaining('g1-measure'), beforePeek - 1);
bank.consume('g1-measure', 2);
assert.equal(bank.remaining('g1-measure'), beforePeek - 3);
const sequenceState = new Map();
const sequenceContext = vm.createContext({window: {}, localStorage: {
  getItem: key => sequenceState.get(key) || null,
  setItem: (key, value) => sequenceState.set(key, value)
}});
vm.runInContext(fs.readFileSync(path.join(__dirname, 'question-bank.js'), 'utf8'), sequenceContext);
const sequenceBank = sequenceContext.window.MathQuestionBank;
for (const [topic, count] of Object.entries(bank.counts)) {
  const encountered = new Set();
  for (let i = 0; i < count; i++) {
    const q = sequenceBank.next(topic);
    assert.ok(q && !encountered.has(q.id), `Repeated during practice: ${topic} #${i}`);
    encountered.add(q.id);
  }
  assert.equal(encountered.size, count);
  assert.equal(sequenceBank.remaining(topic), 0);
  assert.equal(sequenceBank.next(topic), null, `Exhausted topic repeated: ${topic}`);
}
console.log(`Verified ${seenQuestions.size} distinct questions, four unique choices, and 20,000 per grade.`);
