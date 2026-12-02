/* 100,000 original practice questions indexed by grade and topic.
   Curriculum reference: Chương trình GDPT môn Toán, TT 32/2018/TT-BGDĐT.
   These are generated practice questions, not Ministry-issued exam papers. */
(function () {
  const counts = Object.freeze({
    'g1-numbers': 5000, 'g1-add': 7000, 'g1-shapes': 1000, 'g1-measure': 3500, 'g1-data': 3500,
    'g2-numbers': 6500, 'g2-add': 10000, 'g2-times': 300, 'g2-measure': 1600, 'g2-data': 1600,
    'g3-numbers': 5000, 'g3-times': 7000, 'g3-fractions': 1000, 'g3-perimeter': 3000, 'g3-time': 2000, 'g3-data': 2000,
    'g4-numbers': 5000, 'g4-operations': 7000, 'g4-fractions': 3000, 'g4-geometry': 3000, 'g4-data': 2000,
    'g5-fractions': 3500, 'g5-decimals': 5000, 'g5-ratio': 3000, 'g5-volume': 3500, 'g5-speed': 3000, 'g5-data': 2000
  });
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const source = 'Câu luyện tập tự biên soạn';
  const curriculumReference = 'https://storage-vnportal.vnpt.vn/edu-vtu/4803/2023/Thongtu32/3.-chuong-trinh-mon-toan.pdf';
  const under100 = [];
  for (let a = 1; a <= 99; a++) for (let b = 1; a + b <= 100; b++) under100.push([a, b]);
  const noCarryUnder100 = under100.filter(([a, b]) => a % 10 + b % 10 < 10);
  const fractionObjects = ['chiếc bánh', 'tấm bìa', 'tờ giấy', 'thanh kẹo', 'quả dưa', 'hình tròn', 'hình vuông', 'chiếc pizza', 'thanh gỗ', 'miếng vải', 'tấm thẻ', 'thanh socola', 'dải ruy băng'];
  const children = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Huy', 'Lan', 'Linh', 'Mai', 'Nam'];
  const groupObjects = ['hộp bút', 'giỏ táo', 'túi bi', 'khay bánh', 'bó hoa', 'kệ sách', 'hộp kẹo', 'rổ cam'];
  const groupItems = ['chiếc bút', 'quả táo', 'viên bi', 'chiếc bánh', 'bông hoa', 'quyển sách', 'viên kẹo', 'quả cam'];
  const vehicles = ['Xe đạp', 'Xe buýt', 'Ô tô', 'Tàu hỏa', 'Thuyền máy'];
  const g1ClockActivities = ['thức dậy', 'ăn sáng', 'vào lớp', 'tan học', 'ăn trưa', 'ngủ trưa', 'đọc sách', 'tập thể dục', 'ăn tối', 'đi ngủ'];
  const g2ClockPlaces = ['ở nhà', 'ở lớp học'];
  const g3RomanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  const g3RomanContexts = ['trên mặt đồng hồ', 'ở đầu chương sách', 'trên tấm thẻ', 'ở mục lục', 'trên bảng tên lớp', 'trên lịch treo tường', 'trên đồng xu', 'trên cột mốc', 'trên bìa vở', 'trên huy hiệu'];
  const remainderPairs = [];
  for (let div = 2; div <= 9; div++) for (let rem = 1; rem < div; rem++) remainderPairs.push([div, rem]);
  const g1Shapes = [['▲', 'hình tam giác'], ['●', 'hình tròn'], ['■', 'hình vuông'], ['▬', 'hình chữ nhật']];
  function grade3MultiplicationIsSuitable(value, multiplier) {
    let carries = 0, previousCarried = false, carry = 0;
    while (value > 0) {
      const product = (value % 10) * multiplier + carry;
      carry = Math.floor(product / 10);
      const carried = carry > 0;
      if (carried && (previousCarried || ++carries > 2)) return false;
      previousCarried = carried;
      value = Math.floor(value / 10);
    }
    return true;
  }
  const grade3Multiplication = Object.fromEntries(Array.from({length: 8}, (_, offset) => {
    const multiplier = offset + 2, operands = [];
    for (let value = 100; value * multiplier <= 99999; value++) {
      if (grade3MultiplicationIsSuitable(value, multiplier)) operands.push(value);
    }
    return [multiplier, operands];
  }));
  const viNumberFormat = new Intl.NumberFormat('vi-VN');
  const fmt = n => viNumberFormat.format(Number(n));
  const tenth = n => `${Math.floor(n / 10)},${n % 10}`;
  const time = minutes => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
  const rotate = (items, seed) => {
    const shift = seed % items.length;
    return items.slice(shift).concat(items.slice(0, shift));
  };
  function choices(answer, wrong, seed) {
    const options = [String(answer), ...wrong.map(String)];
    if (new Set(options).size !== 4) throw new Error('Trùng đáp án');
    return {answer: String(answer), options: rotate(options, seed)};
  }
  function numeric(question, value, explanation, seed, unit = '', step = 1, maximum = Infinity) {
    const format = n => `${fmt(n)}${unit}`;
    const answer = format(value), wrong = [];
    for (let delta = 1; wrong.length < 3; delta++) {
      for (const sign of [1, -1]) {
        const candidate = value + sign * delta * step;
        if (candidate >= 0 && candidate <= maximum && candidate !== value && !wrong.includes(format(candidate))) wrong.push(format(candidate));
        if (wrong.length === 3) break;
      }
    }
    return {question, explanation, ...choices(answer, wrong, seed)};
  }
  function fraction(question, numerator, denominator, explanation, seed) {
    const answer = `${numerator}/${denominator}`;
    const wrong = [];
    if (numerator === 1 && denominator <= 9) {
      for (const alt of [denominator - 1, denominator + 1, denominator - 2, denominator + 2, denominator + 3]) {
        const option = `1/${alt}`;
        if (alt >= 2 && option !== answer && !wrong.includes(option)) wrong.push(option);
        if (wrong.length === 3) break;
      }
    } else {
      for (let delta = 1; wrong.length < 3; delta++) {
        for (const sign of [1, -1]) {
          const candidate = numerator + sign * delta;
          const option = `${candidate}/${denominator}`;
          if (candidate >= 1 && candidate !== numerator && !wrong.includes(option)) wrong.push(option);
          if (wrong.length === 3) break;
        }
      }
    }
    return {question, explanation, ...choices(answer, wrong, seed)};
  }
  function build(key, i) {
    let a, b, c, d, n, j, mode, answer, question, explanation;
    switch (key) {
      case 'g1-numbers': {
        mode = i % 2; j = Math.floor(i / 2);
        const base = 1 + (j % 85), gap = 1 + Math.floor(j / 85);
        const n1 = base, n2 = ((base - 1 + gap) % 100) + 1;
        const n3 = ((base - 1 + gap + 7) % 100) + 1, n4 = ((base - 1 + gap + 15) % 100) + 1;
        const list = [n2, n4, n1, n3];
        const target = mode ? Math.min(...list) : Math.max(...list);
        const wrong = list.filter(x => x !== target);
        return {
          question: `Trong các số ${list.join(', ')}, số nào ${mode ? 'bé nhất' : 'lớn nhất'}?`,
          explanation: `So sánh bốn số ${list.join(', ')}; số ${mode ? 'bé nhất' : 'lớn nhất'} là ${target}.`,
          ...choices(target, wrong, i)
        };
      }
      case 'g1-add':
        mode = i % 3; j = Math.floor(i / 3); [a, b] = noCarryUnder100[j % noCarryUnder100.length];
        if (mode === 0) return numeric(`${a} + ${b} = ?`, a + b, `Cộng ${a} với ${b} được ${a + b}.`, i, '', 1, 100);
        if (mode === 1) return numeric(`${a + b} − ${b} = ?`, a, `Vì ${a} + ${b} = ${a + b} nên ${a + b} − ${b} = ${a}.`, i, '', 1, 100);
        return numeric(`${a} + ? = ${a + b}`, b, `Vì ${a} + ${b} = ${a + b} nên số cần tìm là ${b}.`, i, '', 1, 100);
      case 'g1-shapes': {
        const [symbol, shapeName] = g1Shapes[i % g1Shapes.length];
        n = (i * 4099 + 137) % 16384;
        const symbols = [];
        for (let k = 0; k < 7; k++) {symbols.push(g1Shapes[n % 4][0]); n = Math.floor(n / 4);}
        a = symbols.filter(x => x === symbol).length;
        return numeric(`Trong dãy hình ${symbols.join(' ')}, có bao nhiêu ${shapeName} ${symbol}?`, a, `Đếm các ${shapeName} ${symbol} trong dãy, được ${a} hình.`, i, ' hình', 1, 100);
      }
      case 'g1-measure':
        mode = i % 3; j = Math.floor(i / 3);
        if (mode === 2) {
          const h = 1 + (j % 12), r1 = Math.floor(j / 12), child = children[r1 % 10], act = g1ClockActivities[Math.floor(r1 / 10) % 10];
          const w1 = h === 12 ? 1 : h + 1, w2 = h === 1 ? 12 : h - 1, w3 = ((h + 2) % 12) + 1;
          return {
            question: `Đồng hồ của ${child} khi ${act} có kim ngắn chỉ số ${h}, kim dài chỉ số 12. Đồng hồ chỉ mấy giờ?`,
            explanation: `Khi kim dài chỉ số 12 và kim ngắn chỉ số ${h} thì đồng hồ chỉ ${h} giờ.`,
            ...choices(`${h} giờ`, [`${w1} giờ`, `${w2} giờ`, `${w3} giờ`], i)
          };
        }
        [a, b] = noCarryUnder100[j % noCarryUnder100.length];
        return mode
          ? numeric(`Một sợi dây dài ${a + b} cm, cắt đi ${b} cm. Sợi dây còn lại dài bao nhiêu xăng-ti-mét?`, a, `Trừ hai đoạn: ${a + b} − ${b} = ${a} cm.`, i, ' cm', 1, 100)
          : numeric(`Một sợi dây dài ${a} cm, nối thêm ${b} cm. Sợi dây dài bao nhiêu xăng-ti-mét?`, a + b, `Cộng hai đoạn: ${a} + ${b} = ${a + b} cm.`, i, ' cm', 1, 100);
      case 'g1-data':
        mode = i % 2; j = Math.floor(i / 2); [a, b] = noCarryUnder100[j % noCarryUnder100.length];
        return mode
          ? numeric(`Trong rổ có ${a + b} quả, lấy ra ${b} quả. Trong rổ còn lại bao nhiêu quả?`, a, `Lấy ${a + b} − ${b} = ${a} quả.`, i, ' quả', 1, 100)
          : numeric(`Giỏ A có ${a} quả và giỏ B có ${b} quả. Hai giỏ có tất cả bao nhiêu quả?`, a + b, `Cộng số quả trong hai giỏ: ${a} + ${b} = ${a + b} quả.`, i, ' quả', 1, 100);
      case 'g2-numbers': {
        mode = i % 2; j = Math.floor(i / 2);
        const base = 100 + (j % 650), gap = 11 + Math.floor(j / 650) * 17;
        const n1 = base, n2 = 100 + ((base - 100 + gap) % 900);
        const n3 = 100 + ((base - 100 + gap + 23) % 900), n4 = 100 + ((base - 100 + gap + 109) % 900);
        const list = [n2, n4, n1, n3];
        const target = mode ? Math.max(...list) : Math.min(...list);
        const wrong = list.filter(x => x !== target);
        return {
          question: `Trong các số ${list.join(', ')}, số nào ${mode ? 'lớn nhất' : 'bé nhất'}?`,
          explanation: `So sánh theo hàng trăm, chục, đơn vị; số ${mode ? 'lớn nhất' : 'bé nhất'} là ${target}.`,
          ...choices(target, wrong, i)
        };
      }
      case 'g2-add':
        mode = i % 2; j = Math.floor(i / 2); a = 100 + j % 500; b = 1 + Math.floor(j / 500);
        return mode ? numeric(`${a + b} − ${b} = ?`, a, `Lấy ${a + b} trừ ${b} được ${a}.`, i)
          : numeric(`${a} + ${b} = ?`, a + b, `Đặt tính theo hàng rồi cộng được ${a + b}.`, i);
      case 'g2-times':
        mode = i % 2; j = Math.floor(i / 2); a = [2, 5][j % 2]; b = 1 + Math.floor(j / 2) % 10;
        n = Math.floor(j / 20); c = groupObjects[n]; d = groupItems[n];
        return mode ? numeric(`Có ${a * b} ${d} chia đều vào ${b} ${c}. Mỗi ${c} có bao nhiêu ${d}?`, a, `Vì ${a} × ${b} = ${a * b} nên ${a * b} : ${b} = ${a}.`, i)
          : numeric(`Có ${b} ${c}, mỗi ${c} có ${a} ${d}. Có tất cả bao nhiêu ${d}?`, a * b, `${a} × ${b} = ${a * b}.`, i);
      case 'g2-measure':
        mode = i % 4; j = Math.floor(i / 4);
        if (mode === 0) {
          a = 1 + j % 16; b = Math.floor(j / 16);
          return numeric(`${a} m ${b} cm bằng bao nhiêu xăng-ti-mét?`, a * 100 + b, `1 m = 100 cm nên ${a} m ${b} cm = ${a * 100 + b} cm.`, i, ' cm', 10);
        }
        if (mode === 1) {
          a = 1 + Math.floor(j / 9); b = 1 + j % 9;
          return numeric(`${a} dm ${b} cm bằng bao nhiêu xăng-ti-mét?`, a * 10 + b, `1 dm = 10 cm nên ${a} dm ${b} cm = ${a * 10 + b} cm.`, i, ' cm');
        }
        if (mode === 3) {
          const min = (j % 2) ? 30 : 15, h = 1 + Math.floor(j / 2) % 12, ctxIdx = Math.floor(j / 24);
          const child = children[ctxIdx % 10], place = g2ClockPlaces[Math.floor(ctxIdx / 10) % 2];
          const altMin = min === 15 ? 30 : 15, nextH = (h % 12) + 1, prevH = h === 1 ? 12 : h - 1;
          return {
            question: `Đồng hồ của ${child} ${place} có kim ngắn chỉ qua số ${h}, kim dài chỉ số ${min === 15 ? 3 : 6}. Đồng hồ chỉ mấy giờ?`,
            explanation: `Kim ngắn qua số ${h}, kim dài chỉ số ${min === 15 ? 3 : 6} (${min} phút) nên đồng hồ chỉ ${h} giờ ${min} phút.`,
            ...choices(`${h} giờ ${min} phút`, [`${h} giờ ${altMin} phút`, `${nextH} giờ ${min} phút`, `${prevH} giờ ${min} phút`], i)
          };
        }
        a = 5 + j % 30; b = 5 + Math.floor(j / 30);
        return numeric(`Can thứ nhất đựng ${a} lít nước, can thứ hai đựng ${b} lít nước. Cả hai can đựng bao nhiêu lít nước?`, a + b, `Cộng số lít nước ở hai can: ${a} + ${b} = ${a + b} lít.`, i, ' lít');
      case 'g2-data':
        mode = i % 2; j = Math.floor(i / 2); a = 1 + j % 40; b = 1 + Math.floor(j / 40);
        return mode
          ? numeric(`Biểu đồ tranh cho biết tổ 1 vẽ ${a + b} bức tranh, tổ 2 vẽ ${a} bức tranh. Tổ 1 vẽ nhiều hơn tổ 2 bao nhiêu bức tranh?`, b, `Lấy ${a + b} − ${a} = ${b} bức tranh.`, i, ' bức tranh')
          : numeric(`Biểu đồ cho biết lớp 2A trồng ${a} cây, lớp 2B trồng ${b} cây. Hai lớp trồng bao nhiêu cây?`, a + b, `Cộng hai số liệu: ${a} + ${b} = ${a + b} cây.`, i, ' cây');
      case 'g3-numbers':
        if (i < 400) {
          mode = i % 2; j = Math.floor(i / 2);
          const val = 1 + (j % 20), roman = g3RomanNumerals[val - 1], ctx = g3RomanContexts[Math.floor(j / 20) % g3RomanContexts.length];
          if (mode === 0) {
            return numeric(`Chữ số La Mã ${roman} ${ctx} biểu thị số tự nhiên nào?`, val, `Chữ số La Mã ${roman} có giá trị là ${val}.`, i, '', 1, 20);
          }
          const wrongRomans = [];
          for (let delta = 1; wrongRomans.length < 3; delta++) {
            for (const sign of [1, -1]) {
              const candVal = val + sign * delta;
              if (candVal >= 1 && candVal <= 20 && candVal !== val) {
                const candR = g3RomanNumerals[candVal - 1];
                if (!wrongRomans.includes(candR)) wrongRomans.push(candR);
              }
              if (wrongRomans.length === 3) break;
            }
          }
          return {
            question: `Số ${val} viết bằng chữ số La Mã ${ctx} là gì?`,
            explanation: `Số ${val} viết bằng chữ số La Mã là ${roman}.`,
            ...choices(roman, wrongRomans, i)
          };
        }
        n = 10000 + i;
        return numeric(`Chữ số hàng nghìn của số ${fmt(n)} là chữ số nào?`, Math.floor(n / 1000) % 10, `Tách số ${fmt(n)} theo các hàng để tìm chữ số hàng nghìn.`, i);
      case 'g3-times':
        mode = i % 3; j = Math.floor(i / 3);
        if (mode === 0) {
          b = 2 + j % 8; n = Math.floor(j / 8); c = grade3Multiplication[b]; a = c[n % c.length];
          return numeric(`${a} × ${b} = ?`, a * b, `Nhân ${a} với ${b} được ${a * b}.`, i, '', b);
        }
        if (mode === 2) {
          [b, c] = remainderPairs[j % remainderPairs.length];
          a = 3 + Math.floor(j / remainderPairs.length);
          const dividend = a * b + c;
          const wrongDiv = [`${a + 1} (dư ${c})`, `${a - 1} (dư ${c})`];
          if (b >= 3) {
            const altRem = c + 1 < b ? c + 1 : c - 1;
            wrongDiv.push(`${a} (dư ${altRem})`);
          } else {
            wrongDiv.push(`${a + 2} (dư ${c})`);
          }
          return {
            question: `Phép chia ${dividend} : ${b} có thương và số dư là bao nhiêu?`,
            explanation: `Vì ${b} × ${a} + ${c} = ${dividend} (với ${c} < ${b}) nên ${dividend} : ${b} = ${a} (dư ${c}).`,
            ...choices(`${a} (dư ${c})`, wrongDiv, i)
          };
        }
        a = 10 + j % 50; b = 2 + Math.floor(j / 50) % 10; c = 2 + Math.floor(j / 500);
        return numeric(`Tính giá trị biểu thức: ${a} + ${b} × ${c} = ?`, a + b * c, `Thực hiện nhân trước, cộng sau: ${b} × ${c} = ${b * c}, rồi ${a} + ${b * c} = ${a + b * c}.`, i);
      case 'g3-fractions':
        d = 2 + i % 8; c = fractionObjects[Math.floor(i / 8) % fractionObjects.length];
        a = children[Math.floor(i / (8 * fractionObjects.length))];
        return fraction(`Một ${c} được chia đều thành ${d} phần bằng nhau. ${a} tô 1 phần (■ ${'□ '.repeat(d - 1).trim()}). Phần được tô là phân số nào của ${c}?`, 1, d, `Một trong ${d} phần bằng nhau được viết là 1/${d}.`, i);
      case 'g3-perimeter':
        mode = i % 3; j = Math.floor(i / 3);
        if (mode === 0) {
          a = 3 + j % 40; b = 2 + Math.floor(j / 40);
          return numeric(`Hình chữ nhật có hai cạnh kề dài ${a} cm và ${b} cm. Chu vi bằng bao nhiêu?`, 2 * (a + b), `Chu vi = (${a} + ${b}) × 2 = ${2 * (a + b)} cm.`, i, ' cm', 2);
        }
        if (mode === 1) {
          a = 2 + j;
          return numeric(`Hình vuông có cạnh dài ${a} cm. Chu vi hình vuông bằng bao nhiêu?`, 4 * a, `Chu vi hình vuông = ${a} × 4 = ${4 * a} cm.`, i, ' cm', 4);
        }
        a = 3 + j % 40; b = 2 + Math.floor(j / 40);
        return numeric(`Hình chữ nhật có chiều dài ${a} cm và chiều rộng ${b} cm. Diện tích bằng bao nhiêu?`, a * b, `Diện tích = ${a} × ${b} = ${a * b} cm².`, i, ' cm²', b);
      case 'g3-time':
        mode = i % 2; j = Math.floor(i / 2); a = 1 + j % 20; b = 1 + Math.floor(j / 20);
        if (mode === 1) {
          return numeric(`${a} giờ ${b} phút bằng bao nhiêu phút?`, a * 60 + b, `1 giờ = 60 phút nên ${a} giờ ${b} phút = ${a * 60 + b} phút.`, i, ' phút');
        }
        n = a * 60 + b;
        answer = time(n); question = `Đồng hồ chỉ ${a}:00. Sau ${b} phút, đồng hồ chỉ mấy giờ?`;
        explanation = `Từ ${a}:00 cộng ${b} phút được ${answer}.`;
        return {question, explanation, ...choices(answer, [time(n + 5), time(n + 10), time(n - 5)], i)};
      case 'g3-data':
        a = 1 + i % 50; b = 1 + Math.floor(i / 50);
        return numeric(`Bảng số liệu ghi tổ Một thu gom ${a} vỏ lon, tổ Hai thu gom ${b} vỏ lon. Hai tổ có tất cả bao nhiêu vỏ lon?`, a + b, `${a} + ${b} = ${a + b} vỏ lon.`, i, ' vỏ lon');
      case 'g4-numbers':
        n = 100000 + i * 37; a = Math.round(n / 1000) * 1000;
        return numeric(`Làm tròn số ${fmt(n)} đến hàng nghìn.`, a, `Xét chữ số hàng trăm để làm tròn: ${fmt(n)} thành ${fmt(a)}.`, i, '', 1000);
      case 'g4-operations':
        mode = i % 4; j = Math.floor(i / 4); a = 1000 + j; b = 2 + j % 19;
        if (mode === 0) return numeric(`${fmt(a)} + ${b} = ?`, a + b, `${fmt(a)} + ${b} = ${fmt(a + b)}.`, i);
        if (mode === 1) return numeric(`${fmt(a)} − ${b} = ?`, a - b, `${fmt(a)} − ${b} = ${fmt(a - b)}.`, i);
        if (mode === 2) return numeric(`${fmt(a)} × ${b} = ?`, a * b, `${fmt(a)} × ${b} = ${fmt(a * b)}.`, i, '', b);
        return numeric(`${fmt(a * b)} : ${b} = ?`, a, `Vì ${fmt(a)} × ${b} = ${fmt(a * b)} nên thương là ${fmt(a)}.`, i);
      case 'g4-fractions':
        mode = i % 4; j = Math.floor(i / 4);
        if (mode === 0) {
          d = 21 + j % 20; a = 1 + Math.floor(j / 20) % 10; b = 1 + Math.floor(j / 200);
          return fraction(`${a}/${d} + ${b}/${d} = ?`, a + b, d, `Cộng tử số ${a} + ${b} = ${a + b}, giữ nguyên mẫu số ${d}.`, i);
        }
        if (mode === 1) {
          d = 21 + j % 20; a = 8 + Math.floor(j / 20) % 10; b = 1 + Math.floor(j / 200);
          return fraction(`${a}/${d} − ${b}/${d} = ?`, a - b, d, `Trừ tử số ${a} − ${b} = ${a - b}, giữ nguyên mẫu số ${d}.`, i);
        }
        if (mode === 3) {
          const sub = j % 2, k = Math.floor(j / 2);
          b = 2 + (k % 5); a = 1 + (Math.floor(k / 5) % 5);
          d = 3 + (Math.floor(k / 25) % 5); c = 1 + Math.floor(k / 125);
          if (sub === 0) {
            return fraction(`${a}/${b} × ${c}/${d} = ?`, a * c, b * d, `Nhân tử số với tử số, mẫu số với mẫu số: (${a} × ${c})/(${b} × ${d}) = ${a * c}/${b * d}.`, i);
          }
          return fraction(`${a}/${b} : ${c}/${d} = ?`, a * d, b * c, `Lấy ${a}/${b} nhân với phân số đảo ngược ${d}/${c}: (${a} × ${d})/(${b} × ${c}) = ${a * d}/${b * c}.`, i);
        }
        d = 21 + j % 25; a = 1 + Math.floor(j / 25) % 8; b = 2 + Math.floor(j / 200);
        return fraction(`${a}/${d} × ${b} = ?`, a * b, d, `Nhân tử số ${a} × ${b} = ${a * b}, giữ nguyên mẫu số ${d}.`, i);
      case 'g4-geometry':
        mode = i % 3; j = Math.floor(i / 3);
        if (mode === 0) {
          a = 3 + j % 40; b = 2 + Math.floor(j / 40);
          return numeric(`Hình chữ nhật có hai cạnh kề dài ${a} cm và ${b} cm. Diện tích bằng bao nhiêu?`, a * b, `Diện tích = ${a} × ${b} = ${a * b} cm².`, i, ' cm²', b);
        }
        if (mode === 1) {
          a = 4 + j % 40; b = 3 + Math.floor(j / 40);
          return numeric(`Hình bình hành có độ dài đáy ${a} cm và chiều cao ${b} cm. Diện tích bằng bao nhiêu?`, a * b, `Diện tích hình bình hành = đáy × chiều cao = ${a} × ${b} = ${a * b} cm².`, i, ' cm²', b);
        }
        a = 1 + j % 20; b = 1 + Math.floor(j / 20);
        return numeric(`${a} m² ${b} dm² bằng bao nhiêu dm²?`, a * 100 + b, `1 m² = 100 dm² nên ${a} m² ${b} dm² = ${a * 100 + b} dm².`, i, ' dm²');
      case 'g4-data':
        mode = i % 2; j = Math.floor(i / 2);
        if (mode === 0) {
          a = 30 + j % 100; b = 1 + Math.floor(j / 100);
          return numeric(`Ba ngày, bạn An đọc lần lượt ${a - b}, ${a}, ${a + b} trang. Trung bình mỗi ngày đọc bao nhiêu trang?`, a, `(${a - b} + ${a} + ${a + b}) : 3 = ${a} trang.`, i, ' trang');
        }
        a = 20 + j % 100; b = 1 + Math.floor(j / 100);
        return numeric(`Tổng của hai số là ${2 * a}, hiệu của hai số là ${2 * b}. Tìm số lớn.`, a + b, `Số lớn = (tổng + hiệu) : 2 = (${2 * a} + ${2 * b}) : 2 = ${a + b}.`, i);
      case 'g5-fractions':
        mode = i % 2; j = Math.floor(i / 2); d = 21 + j % 25; a = 8 + Math.floor(j / 25) % 10; b = 1 + Math.floor(j / 250) % 7;
        return mode ? fraction(`Tính phân số: ${a}/${d} − ${b}/${d} = ?`, a - b, d, `Trừ tử số ${a} − ${b} = ${a - b}, giữ mẫu số ${d}.`, i)
          : fraction(`Tính phân số: ${a}/${d} + ${b}/${d} = ?`, a + b, d, `Cộng tử số ${a} + ${b} = ${a + b}, giữ mẫu số ${d}.`, i);
      case 'g5-decimals':
        mode = i % 4; j = Math.floor(i / 4);
        if (mode === 2) {
          a = 11 + j % 250; b = 2 + Math.floor(j / 250); n = a * b;
          question = `${tenth(a)} × ${b} = ?`;
          explanation = `Nhân số thập phân: ${tenth(a)} × ${b} = ${tenth(n)}.`;
          return {question, explanation, ...choices(tenth(n), [tenth(n + 1), tenth(n - 1), tenth(n + 10)], i)};
        }
        if (mode === 3) {
          b = 2 + (j % 8); c = 11 + Math.floor(j / 8); n = c * b;
          question = `${tenth(n)} : ${b} = ?`;
          explanation = `Chia số thập phân cho số tự nhiên: ${tenth(n)} : ${b} = ${tenth(c)}.`;
          return {question, explanation, ...choices(tenth(c), [tenth(c + 1), tenth(c - 1), tenth(c + 10)], i)};
        }
        a = 100 + j % 300; b = 1 + Math.floor(j / 300);
        n = mode ? a - b : a + b;
        question = `${tenth(a)} ${mode ? '−' : '+'} ${tenth(b)} = ?`;
        explanation = `Đặt thẳng hàng dấu phẩy: ${question.slice(0, -2)} = ${tenth(n)}.`;
        return {question, explanation, ...choices(tenth(n), [tenth(n + 1), tenth(n - 1), tenth(n + 10)], i)};
      case 'g5-ratio':
        mode = i % 2; j = Math.floor(i / 2);
        if (mode === 0) {
          a = 1 + j % 75; b = 100 * (1 + Math.floor(j / 75));
          return numeric(`${a}% của ${fmt(b)} là bao nhiêu?`, a * b / 100, `${fmt(b)} × ${a} : 100 = ${fmt(a * b / 100)}.`, i);
        }
        a = 5 + j % 50; b = 1000 * (1 + Math.floor(j / 50));
        return numeric(`Một món hàng giá ${fmt(b)} đồng, được giảm ${a}%. Số tiền được giảm là bao nhiêu đồng?`, a * b / 100, `Số tiền giảm = ${fmt(b)} × ${a} : 100 = ${fmt(a * b / 100)} đồng.`, i, ' đồng');
      case 'g5-volume':
        mode = i % 3; j = Math.floor(i / 3);
        if (mode === 0) {
          a = 2 + j % 10; b = 2 + Math.floor(j / 10) % 10; c = 2 + Math.floor(j / 100);
          return numeric(`Hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${c} cm. Thể tích bằng bao nhiêu?`, a * b * c, `Thể tích = ${a} × ${b} × ${c} = ${a * b * c} cm³.`, i, ' cm³', a * b);
        }
        if (mode === 1) {
          a = 4 + (j % 20) * 2; b = 2 + (Math.floor(j / 20) % 10) * 2; c = 2 + Math.floor(j / 200);
          return numeric(`Hình thang có đáy lớn ${a} cm, đáy bé ${b} cm và chiều cao ${c} cm. Diện tích hình thang bằng bao nhiêu?`, (a + b) * c / 2, `Diện tích hình thang = (${a} + ${b}) × ${c} : 2 = ${(a + b) * c / 2} cm².`, i, ' cm²');
        }
        a = 1 + j % 25; b = 10 + Math.floor(j / 25) * 10;
        return numeric(`Một bể nước có thể tích ${a} m³ ${b} dm³. Bể chứa được bao nhiêu lít nước (biết 1 dm³ = 1 lít)?`, a * 1000 + b, `1 m³ = 1 000 dm³ nên ${a} m³ ${b} dm³ = ${fmt(a * 1000 + b)} dm³ = ${fmt(a * 1000 + b)} lít.`, i, ' lít');
      case 'g5-speed':
        mode = i % 3; j = Math.floor(i / 3); a = 20 + j % 50; c = vehicles[Math.floor(j / 250)];
        if (mode === 0) {
          b = 1 + Math.floor(j / 50) % 5;
          return numeric(`${c} đi với vận tốc ${a} km/giờ trong ${b} giờ. Quãng đường đi được là bao nhiêu?`, a * b, `Quãng đường = vận tốc × thời gian = ${a} × ${b} = ${a * b} km.`, i, ' km', a);
        }
        if (mode === 1) {
          b = 2 + Math.floor(j / 50) % 5;
          return numeric(`${c} đi quãng đường ${a * b} km trong ${b} giờ. Vận tốc của xe là bao nhiêu?`, a, `Vận tốc = quãng đường : thời gian = ${a * b} : ${b} = ${a} km/giờ.`, i, ' km/giờ');
        }
        b = 1 + Math.floor(j / 50) % 5;
        return numeric(`${c} đi quãng đường ${a * b} km với vận tốc ${a} km/giờ. Thời gian đi là bao nhiêu?`, b, `Thời gian = quãng đường : vận tốc = ${a * b} : ${a} = ${b} giờ.`, i, ' giờ');
      case 'g5-data':
        mode = i % 2; j = Math.floor(i / 2);
        if (mode === 0) {
          a = 10 + j % 50; b = 10 + Math.floor(j / 50);
          return numeric(`Biểu đồ ghi thư viện cho mượn ${a} cuốn sách vào thứ Hai và ${b} cuốn vào thứ Ba. Tổng hai ngày là bao nhiêu?`, a + b, `${a} + ${b} = ${a + b} cuốn.`, i, ' cuốn');
        }
        a = 5 + j % 50; b = 100 * (1 + Math.floor(j / 50));
        return numeric(`Biểu đồ hình quạt tròn của ${fmt(b)} học sinh cho biết có ${a}% học sinh thích Bóng đá. Có bao nhiêu học sinh thích Bóng đá?`, a * b / 100, `Số học sinh thích Bóng đá = ${fmt(b)} × ${a} : 100 = ${fmt(a * b / 100)} học sinh.`, i, ' học sinh');
      default: throw new Error(`Chủ đề không có trong ngân hàng: ${key}`);
    }
  }
  function at(key, index) {
    if (!Number.isInteger(index) || index < 0 || index >= counts[key]) throw new RangeError(`Câu hỏi ${key} #${index}`);
    const question = build(key, index);
    return {id: `${key}-${index + 1}`, grade: Number(key[1]), topic: key, source, curriculumReference, ...question};
  }
  const memoryCursors = {};
  function cursorFor(key) {
    const storageKey = `vqt-bank-cursor-${key}`;
    let cursor = memoryCursors[key] || 0;
    try { cursor = Math.max(cursor, Number(localStorage.getItem(storageKey)) || 0); } catch {}
    return Math.max(0, Math.floor(cursor));
  }
  function remaining(key) {
    return Math.max(0, (counts[key] || 0) - cursorFor(key));
  }
  function topicIndexFor(key, cursor) {
    const count = counts[key];
    const hash = [...key].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 0) >>> 0;
    return (cursor * 37 + hash) % count;
  }
  function peek(key, offset = 0) {
    const count = counts[key];
    if (!count) return null;
    const step = Math.floor(Number(offset) || 0);
    if (step < 0) return null;
    const pos = cursorFor(key) + step;
    if (pos >= count) return null;
    return at(key, topicIndexFor(key, pos));
  }
  function consume(key, n = 1) {
    const count = counts[key];
    if (!count) return 0;
    const steps = Math.max(0, Math.floor(Number(n) || 0));
    if (!steps) return remaining(key);
    const nextCursor = Math.min(count, cursorFor(key) + steps);
    memoryCursors[key] = nextCursor;
    try { localStorage.setItem(`vqt-bank-cursor-${key}`, String(nextCursor)); } catch {}
    return Math.max(0, count - nextCursor);
  }
  function next(key) {
    const q = peek(key, 0);
    if (!q) return null;
    consume(key, 1);
    return q;
  }
  window.MathQuestionBank = Object.freeze({
    counts, total, source, curriculumReference, at, peek, consume, next, remaining,
    countForGrade: grade => Object.entries(counts).filter(([key]) => Number(key[1]) === grade).reduce((sum, [,n]) => sum + n, 0)
  });
})();
