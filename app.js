const STAGES_PER_GRADE = 100;
const GRADES = [
  {id:1,icon:'🌱',color:'#ffb976',soft:'#fff0df',tag:'Bắt đầu thật vui',intro:'Làm quen với các số đến 100, phép cộng trừ và những hình quen thuộc.',topics:[
    ['g1-numbers','Số đến 100','Số và phép tính','So sánh số lớn nhất, bé nhất đến 100','🔢'],
    ['g1-add','Cộng và trừ','Số và phép tính','Cộng trừ và tìm số chưa biết không nhớ','➕'],
    ['g1-shapes','Nhận biết hình phẳng','Hình học và đo lường','Đếm hình tam giác, tròn, vuông, chữ nhật','🔷'],
    ['g1-measure','Đo độ dài và xem giờ','Hình học và đo lường','Cộng trừ độ dài xăng-ti-mét và xem giờ đúng','📏'],
    ['g1-data','Gộp và bớt đồ vật','Số và phép tính','Bài toán thực tế thêm, bớt nhóm đồ vật','🧺']]},
  {id:2,icon:'🚀',color:'#7ac5ef',soft:'#e7f7ff',tag:'Thêm nhiều khám phá',intro:'Khám phá số đến 1000, bảng nhân chia, đo lường và dữ liệu.',topics:[
    ['g2-numbers','Số đến 1000','Số và phép tính','So sánh số lớn nhất, bé nhất đến 1000','🔢'],
    ['g2-add','Cộng trừ trong 1000','Số và phép tính','Tính toán và vận dụng','➕'],
    ['g2-times','Bảng nhân và chia','Số và phép tính','Luyện bảng nhân 2 và 5','✖️'],
    ['g2-measure','Đổi đơn vị, lít và đồng hồ','Hình học và đo lường','Đổi m, dm, cm, bài toán lít và xem đồng hồ','📏'],
    ['g2-data','Biểu đồ và số liệu','Thống kê và xác suất','Đọc biểu đồ tranh, tổng và so sánh nhiều hơn','📊']]},
  {id:3,icon:'🌈',color:'#df9cdc',soft:'#fceefd',tag:'Tự tin tiến bước',intro:'Luyện số đến 100 000, nhân chia, chu vi và thời gian.',topics:[
    ['g3-numbers','Số đến 100 000 và La Mã','Số và phép tính','Chữ số hàng nghìn và chữ số La Mã I–XX','🔢'],
    ['g3-times','Nhân, chia có dư và biểu thức','Số và phép tính','Nhân một chữ số, chia có dư và biểu thức','✖️'],
    ['g3-fractions','Một phần mấy','Số và phép tính','Nhận biết 1/2 đến 1/9','🍰'],
    ['g3-perimeter','Chu vi và diện tích','Hình học và đo lường','Chu vi hình chữ nhật, hình vuông và diện tích','⬜'],
    ['g3-time','Xem đồng hồ và đổi giờ','Hình học và đo lường','Xem giờ, phút và đổi giờ ra phút','🕒'],
    ['g3-data','Đọc số liệu','Thống kê và xác suất','Cộng số liệu của hai tổ','📊']]},
  {id:4,icon:'⭐',color:'#82cba8',soft:'#ebf9f0',tag:'Chinh phục thử thách',intro:'Làm việc với số lớn, phân số, hình học và dữ liệu.',topics:[
    ['g4-numbers','Làm tròn số','Số và phép tính','Làm tròn đến hàng nghìn','🔢'],
    ['g4-operations','Bốn phép tính','Số và phép tính','Tính với số tự nhiên','➗'],
    ['g4-fractions','Phân số','Số và phép tính','Cộng, trừ, nhân và chia phân số','🍰'],
    ['g4-geometry','Hình học và đơn vị diện tích','Hình học và đo lường','Diện tích hình chữ nhật, hình bình hành và đổi m², dm²','📐'],
    ['g4-data','Trung bình cộng và Tổng–Hiệu','Số và phép tính','Trung bình cộng và bài toán Tổng–Hiệu','📚']]},
  {id:5,icon:'🏆',color:'#f3b46e',soft:'#fff2df',tag:'Sẵn sàng bứt phá',intro:'Ôn phân số, số thập phân, tỉ số, thể tích và chuyển động.',topics:[
    ['g5-fractions','Phân số','Số và phép tính','Cộng trừ phân số cùng mẫu','🍰'],
    ['g5-decimals','Số thập phân','Số và phép tính','Cộng, trừ, nhân và chia số thập phân','🔢'],
    ['g5-ratio','Tỉ số và phần trăm','Số và phép tính','Tính phần trăm và bài toán giảm giá thực tế','💯'],
    ['g5-volume','Hình thang, thể tích và lít','Hình học và đo lường','Thể tích hình hộp, diện tích hình thang và đổi lít','🧊'],
    ['g5-speed','Chuyển động đều','Hình học và đo lường','Tính quãng đường, vận tốc và thời gian','🚲'],
    ['g5-data','Biểu đồ và thống kê','Thống kê và xác suất','Đọc số liệu và biểu đồ hình quạt tròn','📊']]}
];

const $ = s => document.querySelector(s);

let view='home',grade=(()=>{try{return Number(localStorage.getItem('vtn-grade'))||1}catch{return 1}})(),quiz=null,quizTriggerEl=null;
const data=()=>{try{return JSON.parse(localStorage.getItem('vtn-progress')||'{}')}catch{return {}}};
const save=(d)=>{try{localStorage.setItem('vtn-progress',JSON.stringify(d))}catch{}};
const gradeById=id=>GRADES.find(g=>g.id===id)||GRADES[0];
const allTopics=()=>GRADES.flatMap(g=>g.topics.map(t=>({grade:g.id,key:t[0],name:t[1],domain:t[2],desc:t[3],icon:t[4]})));
const stats=()=>{let d=data(),entries=Object.values(d);return {done:entries.reduce((s,x)=>s+x.sessions,0),correct:entries.reduce((s,x)=>s+x.correct,0),questions:entries.reduce((s,x)=>s+x.questions,0)}};
const percent=id=>{let d=data(),ts=gradeById(id).topics,practiced=ts.filter(t=>d[t[0]]?.sessions).length;return Math.round(practiced/ts.length*100)};
function gradeCards(){return `<div class="grade-grid">${GRADES.map(g=>`<button class="grade-card ${g.id===grade?'active':''}" data-grade="${g.id}" data-target="learn"><span class="grade-icon" style="background:${g.soft}">${g.icon}</span><strong>Lớp ${g.id}</strong><small>${g.tag}</small></button>`).join('')}</div>`}
function topicRows(g,limit=5){return `<div class="topic-list">${g.topics.slice(0,limit).map(t=>`<button class="topic-row" data-topic="${t[0]}"><span class="topic-icon" style="background:${g.soft}">${t[4]}</span><span class="topic-copy"><strong>${t[1]}</strong><small>${t[2]} · ${t[3]}</small></span><span class="topic-arrow">›</span></button>`).join('')}</div>`}
function home(){let g=gradeById(grade),s=stats();return `<section class="hero"><div class="hero-copy"><div class="eyebrow">✦ Chào mừng em đến với</div><h1>Học Toán vui,<br><em>mỗi ngày một điều hay!</em></h1><p>Chọn lớp học của em, khám phá từng chủ đề và luyện tập theo nhịp độ của riêng mình.</p><button class="primary-button" data-view="learn">Bắt đầu học ngay <span>→</span></button></div><div class="hero-art" aria-hidden="true"><span class="art-cloud">☁</span><span class="art-star">✦</span><span class="art-pencil">✏️</span><span class="art-book">📚</span></div></section><div class="section-heading"><div><h2>Em học lớp mấy?</h2><p>Chọn đúng lớp để xem các bài học phù hợp</p></div></div>${gradeCards()}<div class="section-heading"><div><h2>Khám phá Toán lớp ${grade}</h2><p>${g.topics.length} chủ đề nhỏ, nhiều điều thú vị</p></div><button class="text-link" data-view="learn">Xem tất cả →</button></div><div class="study-layout"><div class="topic-panel">${topicRows(g)}</div><div class="progress-panel"><div class="eyebrow">HÀNH TRÌNH CỦA EM</div><div class="progress-ring" style="--percent:${percent(grade)}%"><strong>${percent(grade)}%</strong></div><h3>Cứ từng bước một!</h3><p>Hoàn thành một chủ đề, em lại tiến gần hơn tới mục tiêu của mình.</p><div class="mini-stat"><span>Lượt luyện tập</span><b>${s.done}</b></div></div></div>`}
function learn(){let g=gradeById(grade);return `<div class="page-heading"><div><div class="eyebrow">KHÁM PHÁ KIẾN THỨC</div><h1>Chủ đề Toán lớp ${grade}</h1><p>Kho 100.000 câu tự biên soạn theo chương trình GDPT 2018 · 20.000 câu mỗi lớp. Chọn chủ đề để luyện 5 câu mỗi lượt.</p></div><div class="grade-tabs">${GRADES.map(x=>`<button class="grade-tab ${x.id===grade?'active':''}" data-grade="${x.id}">Lớp ${x.id}</button>`).join('')}</div></div><div class="learning-intro"><span class="big-icon">${g.icon}</span><div><h2>${g.tag}</h2><p>${g.intro}</p></div></div>${['Số và phép tính','Hình học và đo lường','Thống kê và xác suất'].map(domain=>{let ts=g.topics.filter(t=>t[2]===domain);return ts.length?`<div class="domain-label">${domain.toUpperCase()}</div><div class="topic-grid">${ts.map(t=>`<button class="topic-card" data-topic="${t[0]}"><span class="topic-icon" style="background:${g.soft}">${t[4]}</span><span><strong>${t[1]}</strong><p>${t[3]}</p><span class="topic-link">${window.MathQuestionBank?.remaining(t[0]) ?? 0} câu mới · Luyện tập ngay →</span></span></button>`).join('')}</div>`:''}).join('')}`}
function progress(){let s=stats(),d=data();return `<div class="page-heading"><div><div class="eyebrow">HÀNH TRÌNH HỌC TẬP</div><h1>Tiến độ của em</h1><p>Kết quả được lưu trên trình duyệt của thiết bị này.</p></div></div><div class="progress-summary"><div class="summary-card"><span>🎯</span><strong>${s.done}</strong><small>Lượt luyện tập</small></div><div class="summary-card"><span>✅</span><strong>${s.correct}</strong><small>Câu trả lời đúng</small></div><div class="summary-card"><span>✨</span><strong>${s.questions?Math.round(s.correct/s.questions*100):0}%</strong><small>Tỉ lệ trả lời đúng</small></div></div><div class="learning-intro"><span class="big-icon">📈</span><div><h2>Tiến độ theo lớp</h2><p>Mỗi chủ đề đã luyện ít nhất một lần được tính là hoàn thành.</p></div></div><div class="progress-table">${GRADES.map(g=>`<div class="progress-line"><strong>Lớp ${g.id}</strong><div class="bar"><span style="width:${percent(g.id)}%"></span></div><small>${g.topics.filter(t=>d[t[0]]?.sessions).length}/${g.topics.length} chủ đề</small></div>`).join('')}</div>${s.done===0?'<div class="empty-state">Em chưa luyện tập lần nào. Hãy chọn một chủ đề để bắt đầu nhé!</div>':''}`}
function render(){const main=$('#mainContent');main.innerHTML=view==='home'?home():view==='learn'?learn():progress();$('#breadcrumbText').textContent=view==='home'?'Trang chủ':view==='learn'?`Chủ đề lớp ${grade}`:'Tiến độ';document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('#sidebarGrades').innerHTML=GRADES.map(g=>`<button class="grade-item ${g.id===grade?'active':''}" data-grade="${g.id}" data-target="play" aria-pressed="${g.id===grade}"><span class="grade-dot" style="background:${g.color}">${g.id}</span> Toán lớp ${g.id}</button>`).join('')}
function makeQuizQuestion(key){return window.MathQuestionBank?.next(key)||null}
function buildTopicRound(key,maxCount=5){
  const bank=window.MathQuestionBank;
  if(!bank||typeof bank.remaining!=='function')return {status:'unavailable',questions:[]};
  const avail=bank.remaining(key);
  if(avail<=0)return {status:'empty',questions:[]};
  const len=Math.min(maxCount,avail),questions=[];
  for(let idx=0;idx<len;idx++){
    const q=typeof bank.peek==='function'?bank.peek(key,idx):makeQuizQuestion(key);
    if(q)questions.push(q);
  }
  if(!questions.length)return {status:'unavailable',questions:[]};
  return {status:'ok',questions};
}
function quizFocusableNodes(root){
  if(!root)return [];
  return Array.from(root.querySelectorAll('button:not([disabled]):not([hidden]),[href],input:not([disabled]):not([hidden]),select:not([disabled]):not([hidden]),textarea:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])')).filter(el=>!el.hidden&&el.offsetParent!==null||el===root);
}
function focusQuizDialog(){
  const overlay=$('#quizOverlay');
  if(!overlay||overlay.hidden)return;
  const dialog=overlay.querySelector('[role="dialog"]')||overlay;
  const target=dialog.querySelector('.answer-button:not([disabled]),.realm-main-button,.quiz-next:not([hidden]),[data-close]')||dialog;
  if(target===dialog&&!dialog.hasAttribute('tabindex'))dialog.setAttribute('tabindex','-1');
  target?.focus?.({preventScroll:true});
}
function captureQuizTrigger(){
  const active=document.activeElement,overlay=$('#quizOverlay');
  if(active&&active!==document.body&&(!overlay||!overlay.contains(active)))quizTriggerEl=active;
}
function renderQuizNotice(boxClass,emoji,title,message,ariaLabel,closeClass='quiz-next',buttonText='Quay lại chọn chủ đề →'){
  const overlay=$('#quizOverlay');
  if(!overlay)return;
  quiz=null;
  overlay.hidden=false;
  document.body.style.overflow='hidden';
  const btnCls=boxClass==='quiz-box'?'close-button':'battle-close';
  const msgCls=boxClass==='quiz-box'?'result-copy':'victory-copy';
  const titleTag=boxClass==='quiz-box'?`<div class="result-star">${emoji}</div><h2 class="result-title">${title}</h2>`:`<div class="victory-burst">${emoji}</div><h2>${title}</h2>`;
  const topHtml=boxClass==='quiz-box'?`<div class="quiz-top"><span class="eyebrow">THÔNG BÁO CHỦ ĐỀ</span><button class="${btnCls}" data-close aria-label="Đóng">×</button></div>`:`<button class="${btnCls}" data-close aria-label="Đóng">×</button>`;
  overlay.innerHTML=`<div class="${boxClass}" role="dialog" aria-modal="true" aria-label="${ariaLabel}">${topHtml}${titleTag}<p class="${msgCls}">${message}</p><div class="quiz-actions"><button class="${closeClass}" data-close>${buttonText}</button></div></div>`;
  focusQuizDialog();
}
function openQuiz(key){
  if(quiz?.advanceTimer)clearTimeout(quiz.advanceTimer);
  const topic=allTopics().find(t=>t.key===key);
  if(!topic)return;
  captureQuizTrigger();
  const round=buildTopicRound(key,5);
  if(round.status==='unavailable'){
    renderQuizNotice('quiz-box','⚠️','Kho câu hỏi đang bận','Kho câu hỏi tạm thời chưa sẵn sàng. Em hãy tải lại trang hoặc thử lại sau nhé.','Kho câu hỏi tạm thời không khả dụng');
    return;
  }
  if(round.status==='empty'){
    renderQuizNotice('quiz-box','🏅','Em đã luyện hết chủ đề này!','Không còn câu hỏi mới trong chủ đề này. Hãy quay lại để chọn một chủ đề khác nhé.','Đã hoàn thành chủ đề');
    return;
  }
  quiz={topic,index:0,score:0,answered:false,consumed:0,questions:round.questions};
  $('#quizOverlay').hidden=false;
  document.body.style.overflow='hidden';
  renderQuiz();
}
function closeQuiz(){
  if(quiz?.advanceTimer)clearTimeout(quiz.advanceTimer);
  quiz=null;
  const overlay=$('#quizOverlay');
  if(overlay){overlay.hidden=true;overlay.innerHTML='';}
  document.body.style.overflow='';
  const restoreEl=quizTriggerEl;
  quizTriggerEl=null;
  render();
  if(restoreEl&&typeof restoreEl.focus==='function'&&document.contains(restoreEl))restoreEl.focus({preventScroll:true});
  else $('#mainContent')?.focus?.({preventScroll:true});
}
function renderQuiz(){
  if(!quiz)return;
  const el=$('#quizOverlay'),total=quiz.questions.length;
  if(quiz.index>=total){
    const d=data(),entry=d[quiz.topic.key]||{sessions:0,correct:0,questions:0};
    entry.sessions++;entry.correct+=quiz.score;entry.questions+=total;d[quiz.topic.key]=entry;save(d);
    const good=quiz.score>=Math.ceil(total*0.6);
    el.innerHTML=`<div class="quiz-box" role="dialog" aria-modal="true" aria-label="Kết quả luyện tập"><div class="quiz-top"><span class="eyebrow">HOÀN THÀNH CHỦ ĐỀ</span><button class="close-button" data-close aria-label="Đóng">×</button></div><div class="result-star">${good?'🏆':'🌟'}</div><h2 class="result-title">${good?'Tuyệt vời lắm!':'Em đã cố gắng rất tốt!'}</h2><div class="result-score">${quiz.score}/${total}</div><p class="result-copy">Em trả lời đúng ${quiz.score} trong ${total} câu về “${quiz.topic.name}”. Mỗi lần luyện tập đều giúp em tiến bộ.</p><div class="quiz-actions"><button class="quiz-next" data-close>Quay lại chủ đề →</button></div></div>`;
    focusQuizDialog();
    return;
  }
  const q=quiz.questions[quiz.index],visual=window.QuestionVisuals?.renderFor(q)||'';
  el.innerHTML=`<div class="quiz-box" role="dialog" aria-modal="true" aria-label="Luyện tập ${quiz.topic.name}"><div class="quiz-top"><span class="eyebrow">LỚP ${quiz.topic.grade} · ${quiz.topic.name.toUpperCase()}</span><button class="close-button" data-close aria-label="Đóng">×</button></div><div class="quiz-track"><span style="width:${quiz.index/total*100}%"></span></div><div class="eyebrow">CÂU ${quiz.index+1} / ${total}</div><h2>${q.question}</h2>${visual}<div class="answer-grid">${q.options.map((a,i)=>`<button class="answer-button" data-answer="${i}">${a}</button>`).join('')}</div><div id="feedbackArea" role="status" aria-live="polite" aria-atomic="true"></div><div class="quiz-actions"><button class="quiz-next" id="quizNext" hidden>${quiz.index===total-1?'Xem kết quả':'Câu tiếp theo →'}</button></div></div>`;
  focusQuizDialog();
}
document.addEventListener('click',e=>{let btn=e.target.closest('button');if(!btn)return;if(btn.dataset.close!==undefined){closeQuiz();return}if(btn.dataset.answer!==undefined&&quiz&&!quiz.answered){let q=quiz.questions[quiz.index],answer=q.options[Number(btn.dataset.answer)],ok=answer===q.answer;quiz.answered=true;window.MathQuestionBank?.consume?.(quiz.topic.key,1);quiz.consumed=(quiz.consumed||0)+1;if(ok)quiz.score++;document.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(b.textContent===q.answer)b.classList.add('correct');else if(b===btn)b.classList.add('wrong')});$('#feedbackArea').innerHTML=`<div class="feedback ${ok?'':'error'}"><strong>${ok?'Chính xác! 🎉':`Chưa đúng. Đáp án là ${q.answer}.`}</strong><br>${q.explanation}</div>`;$('#quizNext').hidden=false;return}if(btn.id==='quizNext'&&quiz){quiz.index++;quiz.answered=false;renderQuiz();return}if(btn.dataset.grade){grade=Number(btn.dataset.grade);try{localStorage.setItem('vtn-grade',grade)}catch{}view=btn.dataset.target||view;render();window.scrollTo(0,0);return}if(btn.dataset.topic){openQuiz(btn.dataset.topic);return}if(btn.dataset.view){view=btn.dataset.view;render();window.scrollTo(0,0)}});
document.addEventListener('keydown',e=>{
  const overlay=$('#quizOverlay'),isOpen=overlay&&!overlay.hidden;
  if(!isOpen)return;
  if(e.key==='Escape'){e.preventDefault();closeQuiz();return}
  if(e.key==='Tab'){
    const nodes=quizFocusableNodes(overlay.querySelector('[role="dialog"]')||overlay);
    if(!nodes.length)return;
    const first=nodes[0],last=nodes[nodes.length-1];
    if(e.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});
render();



