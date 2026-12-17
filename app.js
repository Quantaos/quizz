const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const params=new URLSearchParams(location.search), serverAvailable=typeof io==='function';
const socket=serverAvailable?io():{on(){},emit(event,payload,ack){if(ack)ack({error:'Máy chủ quiz chưa chạy. Hãy cài Node.js rồi mở start-quizlab.bat.'})}};
let roomCode='',currentQuestion=null,selectedChoice=null,answerResult=null,timerHandle=null,revealTimerHandle=null,toastHandle=null,serverOffset=0,joinInProgress=false,lastTickSecond=null;
const storedName=localStorage.getItem('quizlabLiveName')||'';
$('#playerName').value=storedName;$('#headerAvatar').textContent=storedName?storedName[0].toUpperCase():'?';
if(params.get('room'))$('#roomCode').value=params.get('room').toUpperCase().slice(0,6);
function showToast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastHandle);toastHandle=setTimeout(()=>el.classList.remove('visible'),3200)}
function setServer(ready){$('#serverDot').classList.toggle('online',ready);$('#serverLabel').textContent=ready?'Máy chủ đang hoạt động':'Mất kết nối máy chủ'}
if(!serverAvailable){$('#serverLabel').textContent='Cần chạy start-quizlab.bat';$('#serverDot').classList.remove('online');$('#homeMessage').textContent='Để vào phòng trực tiếp, hãy khởi chạy máy chủ QuizLab trước.'}
function setScreen(name){$('#homeScreen').classList.toggle('hidden',name!=='home');$('#roomScreen').classList.toggle('hidden',name!=='room');window.scrollTo({top:0,behavior:'smooth'})}
function displayName(){const name=$('#playerName').value.trim().replace(/[<>]/g,'').slice(0,22);if(!name){$('#playerName').focus();showToast('Nhập tên hiển thị trước nhé.');return''}$('#playerName').value=name;localStorage.setItem('quizlabLiveName',name);$('#headerAvatar').textContent=name[0].toUpperCase();return name}
function enterRoom(ack){roomCode=ack.code;document.body.classList.remove('room-playing');$('#roomScreen').classList.remove('is-playing');history.replaceState({},'',`${location.pathname}?room=${ack.code}`);$('#roomTitle').textContent=ack.title||'Phòng chơi';$('#displayRoomCode').textContent=ack.code;$('#roomSubtitle').textContent=ack.resumed?'Đã kết nối lại — quiz tiếp tục đúng câu đang diễn ra.':'Bạn đã vào phòng. Chờ host bắt đầu quiz nhé!';$('#waitingPanel').classList.remove('hidden');$('#questionPanel').classList.add('hidden');$('#resultPanel').classList.add('hidden');$('#roomStatus').textContent='PHÒNG CHỜ';setScreen('room')}
function sendJoin(code,name,showError){if(joinInProgress)return;joinInProgress=true;const key=`quizlabLivePlayer:${code}`;socket.emit('room:join',{name,code,resumeToken:localStorage.getItem(key)||''},ack=>{joinInProgress=false;if(ack?.error){if(showError)showToast(ack.error);else $('#homeMessage').textContent=ack.error;return}if(ack?.playerToken)localStorage.setItem(key,ack.playerToken);enterRoom(ack)})}
function joinRoom(){const name=displayName();if(!name)return;const code=$('#roomCode').value.trim().toUpperCase();if(code.length!==6){$('#homeMessage').textContent='Mã phòng gồm 6 ký tự.';return}$('#homeMessage').textContent='Đang tìm phòng…';sendJoin(code,name,true);$('#homeMessage').textContent=''}
$('#joinRoom').addEventListener('click',joinRoom);$('#roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));$('#roomCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom()});
$('#leaveRoom').addEventListener('click',()=>{if(roomCode)socket.emit('room:leave');roomCode='';currentQuestion=null;clearInterval(timerHandle);clearInterval(revealTimerHandle);document.body.classList.remove('room-playing');$('#roomScreen').classList.remove('is-playing');params.delete('room');setScreen('home');history.replaceState({},'',location.pathname)});
socket.on('connect',()=>{setServer(true);const sentAt=Date.now();socket.emit('server:time',{sentAt},reply=>{if(reply)serverOffset=reply.now-(sentAt+(Date.now()-sentAt)/2)});const code=roomCode||params.get('room');const name=$('#playerName').value.trim()||localStorage.getItem('quizlabLiveName')||storedName;if(code&&name)sendJoin(code,name,false)});
socket.on('disconnect',()=>{joinInProgress=false;setServer(false)});socket.on('connect_error',()=>{joinInProgress=false;setServer(false)});socket.on('server:ready',()=>setServer(true));
socket.on('room:update',data=>{if(roomCode&&data.code!==roomCode)return;if(!roomCode)roomCode=data.code;document.body.classList.toggle('room-playing',data.state==='playing');$('#roomScreen').classList.toggle('is-playing',data.state==='playing');$('#roomTitle').textContent=data.title;$('#displayRoomCode').textContent=data.code;$('#playerCount').textContent=data.players.length;$('#playersEmpty').classList.toggle('hidden',data.players.length>0);window.QuizEffects?.captureLeaderboard();$('#scoreboard').innerHTML=data.players.map(p=>`<div class="score-row ${p.id===socket.id?'is-you':''}" data-flip-id="${escapeHtml(p.id)}"><span class="score-rank">${p.rank===1?'<i data-lucide="trophy"></i>':p.rank===2?'<i data-lucide="medal"></i>':p.rank===3?'<i data-lucide="award"></i>':String(p.rank).padStart(2,'0')}</span><span class="score-avatar">${escapeHtml(p.name[0].toUpperCase())}</span><span class="score-name"><strong>${escapeHtml(p.name)}${p.id===socket.id?' <i>BẠN</i>':''}</strong><small>${p.correct} câu đúng${data.state==='playing'?(p.answered?' · Đã trả lời':' · Đang chơi'):''}${p.online===false?' · Mất kết nối':''}</small></span><b class="score-total">${p.score.toLocaleString('vi-VN')}<small>điểm</small></b></div>`).join('');window.QuizEffects?.animateLeaderboard();if(data.state==='waiting'){$('#roomStatus').textContent='PHÒNG CHỜ';$('#waitingPanel').classList.remove('hidden')}if(data.state==='playing'){$('#roomStatus').textContent='ĐANG DIỄN RA';$('#waitingPanel').classList.add('hidden');$('#playersTitle').innerHTML=`Bảng xếp hạng <b id="playerCount">${data.players.length}</b>`}if(data.state==='finished')$('#roomStatus').textContent='ĐÃ KẾT THÚC'});
socket.on('question:show',q=>{if(!roomCode)return;currentQuestion=q;renderQuestion(q)});
function renderQuestion(q){
  clearInterval(timerHandle);clearInterval(revealTimerHandle);selectedChoice=Number.isInteger(q.submittedChoice)?q.submittedChoice:null;answerResult=null;
  $('#questionPanel').classList.remove('hidden');$('#waitingPanel').classList.add('hidden');$('#resultPanel').classList.add('hidden');
  if(q.type==='text')selectedChoice=typeof q.submittedChoice==='string'?q.submittedChoice:null;
  const options=q.type==='text'
    ?`<form id="textAnswerForm" class="text-answer-form"><input id="textAnswerInput" type="text" maxlength="300" placeholder="Nhập câu trả lời của bạn..." autocomplete="off" value="${escapeHtml(typeof q.submittedChoice==='string'?q.submittedChoice:'')}" ${q.answered?'disabled':''}/><button class="live-button primary-button" type="submit" ${q.answered?'disabled':''}>Gửi đáp án</button></form>`
    :q.answers.map((answer,i)=>`<button class="live-answer ${selectedChoice===i?'chosen-answer':''}" data-choice="${i}" aria-pressed="${selectedChoice===i}"><span>${String.fromCharCode(65+i)}</span>${escapeHtml(answer)}</button>`).join('');
  const image=q.image?`<img class="question-image" src="${escapeHtml(q.image)}" alt="${escapeHtml(q.imageAlt||q.text)}" loading="eager" onerror="this.hidden=true">`:'';
  $('#questionPanel').innerHTML=`<div class="question-meta"><span>CÂU ${q.index+1} / ${q.total}</span><span id="timerBadge" class="timer-badge">${q.timeLimit||10} giây</span></div><div class="timer-progress-track"><i id="timerProgressBar"></i></div><div class="question-progress"><i style="width:${q.index/q.total*100}%"></i></div><p class="eyebrow">${escapeHtml(q.title)}</p><h2 class="live-question">${escapeHtml(q.text)}</h2>${image}<div class="live-answers">${options}</div><div class="question-bottom"><span id="answerFeedback">${q.answered?'Đã ghi nhận đáp án — chờ xem giải thích...':'Chọn đáp án của bạn'}</span><div class="reveal-countdown hidden" id="revealCountdown" aria-live="polite"><span id="revealCountdownLabel"></span><div class="reveal-countdown-track"><i id="revealCountdownBar"></i></div></div></div>`;
  if(q.answered)disableChoices();
  $$('[data-choice]').forEach(button=>button.addEventListener('click',()=>{
    if(q.answered||selectedChoice!==null)return;
    const chosen=Number(button.dataset.choice);selectedChoice=chosen;q.answered=true;window.QuizEffects?.animateAnswerSelect(button);disableChoices();
    $$('[data-choice]').forEach(option=>{
      const isChosen=Number(option.dataset.choice)===chosen;
      option.classList.toggle('chosen-answer',isChosen);
      option.setAttribute('aria-pressed',String(isChosen));
    });
    submitAnswer(q,chosen);
  }));
  const textForm=$('#textAnswerForm');
  if(textForm){
    textForm.addEventListener('submit',event=>{event.preventDefault();const input=$('#textAnswerInput'),answer=input.value.trim();if(!answer||q.answered)return;selectedChoice=answer;q.answered=true;disableChoices();submitAnswer(q,answer)});
    if(!q.answered){
      const input=$('#textAnswerInput'),form=textForm;
      input.focus({preventScroll:true});
      setTimeout(()=>form.scrollIntoView({behavior:'smooth',block:'center'}),200);
      window.visualViewport?.addEventListener('resize',()=>{if(document.activeElement===input)form.scrollIntoView({behavior:'smooth',block:'center'})},{once:true});
    }
  }
  updateClock(q);
  window.QuizEffects?.animateQuestionEnter();
}
function submitAnswer(question,choice){
  const feedback=$('#answerFeedback');
  if(feedback)feedback.textContent='Đã ghi nhận đáp án — chờ xem giải thích...';
  socket.emit('answer:submit',{choice},result=>{
    if(currentQuestion!==question)return;
    if(!result?.ok){if(feedback)feedback.textContent=result?.error||'Không gửi được câu trả lời.';return}
    question.answered=true;
  });
}
socket.on('answer:result',result=>{
  if(!currentQuestion)return;
  answerResult=result;
});
socket.on('question:reveal',data=>{
  if(!currentQuestion||data.index!==currentQuestion.index)return;
  clearInterval(timerHandle);
  const timerBadge=$('#timerBadge');if(timerBadge){timerBadge.textContent='Giải thích';timerBadge.classList.remove('timer-low')}
  if(data.type==='mcq')$$('[data-choice]').forEach((button,i)=>{if(i===data.correctIndex)button.classList.add('right-answer');if(i===selectedChoice&&i!==data.correctIndex)button.classList.add('wrong-answer')});
  const isCorrect=data.type==='custom_choice'?null:selectedChoice===null?null:(answerResult?.correct??selectedChoice===data.correctIndex);
  window.QuizEffects?.animateQuestionReveal({isCorrect});
  disableChoices();const feedback=$('#answerFeedback');if(!feedback)return;
  if(data.type==='custom_choice'){
    if(selectedChoice===null)feedback.textContent='Hết giờ! Bạn chưa chọn đáp án.';
    else feedback.textContent=`${answerResult?.explanation||''} +${answerResult?.points??(selectedChoice===1?1:0)} điểm`;
  }else if(data.type==='text'){
    const entered=typeof selectedChoice==='string'?`Bạn đã nhập: ${selectedChoice}. `:'';
    const points=answerResult?.points?` Chính xác! +${answerResult.points} điểm.`:selectedChoice===null?' Hết giờ! Bạn chưa gửi đáp án.':'';
    feedback.textContent=`${entered}Đáp án chuẩn: ${data.correctAnswer}.${points}${data.explanation?` ${data.explanation}`:''}`;
  }else{
    if(answerResult)feedback.textContent=answerResult.correct?`Chính xác! +${answerResult.points} điểm`:'Chưa chính xác.';
    else if(selectedChoice!==null)feedback.textContent=selectedChoice===data.correctIndex?'Chính xác!':'Chưa chính xác.';
    else feedback.textContent='Hết giờ! Bạn chưa chọn đáp án.';
    if(data.explanation)feedback.textContent+=` ${data.explanation}`;
  }
  startRevealCountdown(data.nextAt,data.revealDuration);
});
function startRevealCountdown(nextAt,duration=3000){const panel=$('#revealCountdown'),bar=$('#revealCountdownBar'),label=$('#revealCountdownLabel');if(!panel||!bar||!label)return;clearInterval(revealTimerHandle);const deadline=Number(nextAt)||Date.now()+duration;panel.classList.remove('hidden');const tick=()=>{const remaining=Math.max(0,deadline-(Date.now()+serverOffset));bar.style.width=`${Math.min(100,Math.max(0,100-remaining/duration*100))}%`;label.textContent=`Tự chuyển câu sau ${Math.ceil(remaining/1000)} giây`;if(remaining===0)clearInterval(revealTimerHandle)};tick();revealTimerHandle=setInterval(tick,50)}
function updateClock(q){const badge=$('#timerBadge'),bar=$('#timerProgressBar');if(!badge)return;lastTickSecond=null;const tick=()=>{const remaining=Math.max(0,q.endsAt-(Date.now()+serverOffset)),seconds=Math.ceil(remaining/1000);badge.textContent=`${seconds} giây`;if(bar){bar.style.width=`${Math.min(100,remaining/(q.timeLimit*1000)*100)}%`;bar.classList.toggle('timer-low',seconds<=3)}if(seconds<=3){badge.classList.add('timer-low');if(seconds!==lastTickSecond){window.QuizEffects?.sound.tick(seconds);lastTickSecond=seconds}}if(seconds<=0)clearInterval(timerHandle)};tick();timerHandle=setInterval(tick,150)}
function disableChoices(){$$('[data-choice]').forEach(b=>b.disabled=true);const input=$('#textAnswerInput'),submit=$('#textAnswerForm button[type="submit"]');if(input)input.disabled=true;if(submit)submit.disabled=true}
socket.on('game:finished',data=>{clearInterval(timerHandle);clearInterval(revealTimerHandle);document.body.classList.remove('room-playing');$('#roomScreen').classList.remove('is-playing');currentQuestion=null;$('#waitingPanel').classList.add('hidden');$('#questionPanel').classList.add('hidden');$('#resultPanel').classList.remove('hidden');const mine=data.rankings.find(p=>p.id===socket.id);$('#resultPanel').innerHTML=`<div class="finish-card"><div class="finish-icon"><i data-lucide="trophy"></i></div><p class="eyebrow">${escapeHtml(data.title)}</p><h2>${mine?`Bạn xếp hạng #${mine.rank}!`:'Quiz đã kết thúc!'}</h2><p>Bạn đạt ${mine?mine.score:0} điểm và trả lời đúng ${mine?mine.correct:0} câu. Bảng xếp hạng cuối cùng ở bên cạnh.</p><button class="live-button primary-button" id="backFromResults">Về trang chủ <i data-lucide="arrow-right"></i></button></div>`;window.QuizEffects?.animateFinishPodium();$('#backFromResults').onclick=()=>{roomCode='';setScreen('home');history.replaceState({},'',location.pathname)}});
socket.on('room:closed',()=>{clearInterval(timerHandle);clearInterval(revealTimerHandle);document.body.classList.remove('room-playing');$('#roomScreen').classList.remove('is-playing');roomCode='';currentQuestion=null;setScreen('home');showToast('Host đã đóng phòng chơi.')});
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
