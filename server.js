const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const { Server } = require('socket.io');
const defaultBank = require('./question-bank');
const bankPath = path.join(__dirname, 'question-bank.json');
let bank = fs.existsSync(bankPath) ? JSON.parse(fs.readFileSync(bankPath, 'utf8')) : defaultBank;

const port = Number(process.env.PORT || 3000);
const root = __dirname;
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname);
  if (pathname === '/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{"ok":true}'); }
  if (['/server.js', '/question-bank.js', '/question-bank.json'].includes(pathname)) { res.writeHead(404); return res.end('Not found'); }
  const requestPath = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(root, `.${requestPath}`);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end('Not found');
  }
  const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png' };
  types['.svg'] = 'image/svg+xml';
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
});
const io = new Server(server, { cors: { origin: true }, maxHttpBufferSize: 1e5 });
const rooms = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cleanName = value => String(value || '').trim().replace(/[<>]/g, '').slice(0, 22);
const QUESTION_DURATION = 10000;
const REVEAL_DURATION = 3000;
const TEXT_EXPLANATIONS = {
  hasPartner: 'Vì có bồ rồi thì chúc mừng nhé!',
  noPartner: 'An ủi bằng 1 điểm và chúc có người đi chơi noel cùng nhé!'
};
function normalizeTextAnswer(value) {
  return String(value || '').trim().toLocaleLowerCase('vi')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/\s+/g, '');
}
function isCorrectAnswer(question, choice) {
  if (question.type === 'text') return normalizeTextAnswer(choice) === normalizeTextAnswer(question.correct);
  return choice === question.correct;
}
function resultFor(question, submission) {
  if (question.type === 'custom_choice') {
    const choice = submission.choice;
    return {
      correct: null,
      choice,
      points: question.choicePoints?.[choice] ?? (choice === 1 ? 1 : 0),
      explanation: question.choiceExplanations?.[choice] || (choice === 0 ? TEXT_EXPLANATIONS.hasPartner : TEXT_EXPLANATIONS.noPartner)
    };
  }
  const correct = isCorrectAnswer(question, submission.choice);
  const points = correct ? 100 + Math.max(0, Math.floor((QUESTION_DURATION - submission.elapsed) / 1000) * 2) : 0;
  return { correct, choice: submission.choice, points };
}
const publicQuestion = (room, socketId) => {
  const q = room.questions[room.index];
  if (!q) return null;
  return { title: room.title, icon: room.icon, index: room.index, total: room.questions.length, type: q.type || 'mcq', text: q.q, answers: q.a, image: q.image || '', imageAlt: q.imageAlt || q.q, timeLimit: QUESTION_DURATION / 1000, endsAt: room.endsAt, answered: room.answered.has(socketId), submittedChoice: room.submissions.get(socketId)?.choice };
};
function rankings(room) {
  return [...room.players.values()].sort((a,b) => b.score-a.score || b.correct-a.correct || a.joinOrder-b.joinOrder)
    .map((p,i) => ({ id:p.id, name:p.name, score:p.score, correct:p.correct, answered:room.answered.has(p.id), online:p.online, rank:i+1 }));
}
function revealPayload(room) {
  const q = room.questions[room.index];
  const choiceCounts = q.type === 'custom_choice'
    ? [0, 0].map((_, index) => [...room.submissions.values()].filter(submission => submission.choice === index).length)
    : undefined;
  return {
    index:room.index,
    type:q.type || 'mcq',
    correctIndex:q.type === 'mcq' ? q.correct : undefined,
    correctAnswer:q.type === 'text' ? q.correct : undefined,
    explanation:q.explanation || q.note || '',
    choiceCounts,
    revealDuration:REVEAL_DURATION,
    nextAt:room.revealNextAt
  };
}
function broadcastRoom(room) {
  const players = rankings(room);
  io.to(room.code).emit('room:update', { code:room.code, title:room.title, state:room.state, hostName:room.hostName, players, index:room.index, total:room.questions.length, answersReceived:room.answered.size });
}
function stopTimers(room) {
  clearTimeout(room.timer);
  clearTimeout(room.revealTimer);
  room.timer = null;
  room.revealTimer = null;
}
function revealAnswer(room) {
  if (room.state !== 'playing' || room.revealed) return;
  clearTimeout(room.timer);
  clearTimeout(room.revealTimer);
  room.timer = null;
  room.revealTimer = null;
  room.revealed = true;
  const q = room.questions[room.index];
  for (const [playerId, submission] of room.submissions) {
    const player = room.players.get(playerId);
    if (!player) continue;
    const result = resultFor(q, submission);
    player.score += result.points;
    if (result.correct) player.correct++;
    io.to(playerId).emit('answer:result', result);
  }
  broadcastRoom(room);
  const nextAt = Date.now() + REVEAL_DURATION;
  room.revealNextAt = nextAt;
  room.revealTimer = setTimeout(() => {
    room.revealTimer = null;
    advance(room);
  }, REVEAL_DURATION);
  io.to(room.code).emit('question:reveal', revealPayload(room));
}
function advance(room) {
  if (room.state !== 'playing') return;
  stopTimers(room);
  room.index++;
  room.answered.clear();
  room.submissions.clear();
  room.revealed = false;
  room.revealNextAt = null;
  if (room.index >= room.questions.length) {
    room.state = 'finished';
    broadcastRoom(room);
    io.to(room.code).emit('game:finished', { rankings:rankings(room), title:room.title });
    return;
  }
  broadcastRoom(room);
  room.questionStartedAt = Date.now();
  room.endsAt = room.questionStartedAt + QUESTION_DURATION;
  for (const socketId of [...room.players.keys(), room.hostId]) io.to(socketId).emit('question:show', publicQuestion(room, socketId));
  room.timer = setTimeout(() => revealAnswer(room), QUESTION_DURATION);
}
io.on('connection', socket => {
  socket.emit('server:ready', { now:Date.now() });
  socket.on('server:time', ({ sentAt } = {}, ack = () => {}) => ack({ now:Date.now(), sentAt }));
  socket.on('bank:get', (ack = () => {}) => ack({ bank }));
  socket.on('bank:update', (incoming, ack = () => {}) => {
    try {
      if (!incoming || typeof incoming !== 'object' || Object.keys(incoming).length < 1 || Object.keys(incoming).length > 12) throw new Error('Bộ câu hỏi không hợp lệ.');
      const updated = {};
      for (const [id, set] of Object.entries(incoming)) {
        if (!/^[a-z0-9_-]{1,30}$/.test(id) || !set || typeof set.title !== 'string' || !Array.isArray(set.questions) || set.questions.length < 1 || set.questions.length > 100) throw new Error('Mỗi bộ câu hỏi cần có ít nhất một câu.');
        const questions = set.questions.map(q => {
          if (!q || typeof q.q !== 'string' || !q.q.trim() || q.q.length > 500 || !Array.isArray(q.a)) throw new Error('Câu hỏi hoặc đáp án không đúng định dạng.');
          const type = q?.type || 'mcq';
          const validAnswers = Array.isArray(q?.a) && q.a.every(answer => typeof answer === 'string' && answer.trim() && answer.length <= 300);
          const validMcq = type === 'mcq' && q.a?.length === 4 && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 4;
          const validText = type === 'text' && q.a?.length === 0 && typeof q.correct === 'string' && q.correct.trim();
          const validCustom = type === 'custom_choice' && q.a?.length === 2;
          if (!validAnswers || !(validMcq || validText || validCustom)) throw new Error('Câu hỏi hoặc đáp án không đúng định dạng.');
          return {
            type,
            q:q.q.trim(),
            a:q.a.map(a=>a.trim()),
            correct:q.correct,
            choicePoints:type === 'custom_choice' && Array.isArray(q.choicePoints) ? q.choicePoints.slice(0,2) : undefined,
            choiceExplanations:type === 'custom_choice' && Array.isArray(q.choiceExplanations) ? q.choiceExplanations.slice(0,2).map(text=>String(text).slice(0,500)) : undefined,
            image:typeof q.image === 'string' ? q.image.trim().slice(0,500) : '',
            imageAlt:typeof q.imageAlt === 'string' ? q.imageAlt.trim().slice(0,200) : '',
            explanation:typeof q.explanation === 'string' ? q.explanation.trim().slice(0,500) : typeof q.note === 'string' ? q.note.trim().slice(0,500) : ''
          };
        });
        updated[id] = { title:set.title.trim().slice(0,80), icon:String(set.icon||'✦').slice(0,8), questions };
      }
      fs.writeFileSync(bankPath, JSON.stringify(updated, null, 2), 'utf8');
      bank = updated;
      for (const room of rooms.values()) if (room.state === 'waiting' && room.quizId) {
        const sets = room.quizId === 'all' ? Object.values(bank) : (bank[room.quizId] ? [bank[room.quizId]] : []);
        if (sets.length) { room.questions = sets.flatMap(set=>set.questions.map(q=>({...q}))); room.title = room.quizId === 'all' ? 'Tất cả chủ đề' : sets[0].title; }
      }
      ack({ ok:true, bank });
    } catch (error) { ack({ error:error.message || 'Không thể lưu bộ câu hỏi.' }); }
  });
  socket.on('room:create', ({ name, quizId } = {}, ack = () => {}) => {
    name = cleanName(name) || 'Host';
    const selected = quizId === 'all' ? Object.values(bank) : [bank[bank[quizId] ? quizId : Object.keys(bank)[0]]];
    const questions = selected.flatMap(set => set.questions.map(q => ({ ...q })));
    let code;
    do { code = Array.from({length:6}, () => alphabet[Math.floor(Math.random()*alphabet.length)]).join(''); } while (rooms.has(code));
    const room = { code, hostId:socket.id, hostName:name, quizId, title:selected.length===1?selected[0].title:'Tất cả chủ đề', icon:selected.length===1?selected[0].icon:'sparkles', questions, players:new Map(), state:'waiting', index:-1, answered:new Set(), submissions:new Map(), revealed:false, joinOrder:0, timer:null, revealTimer:null, revealNextAt:null };
    rooms.set(code, room);
    socket.join(code); socket.data.roomCode=code; socket.data.role='host';
    ack({ ok:true, code, title:room.title, players:[] });
    broadcastRoom(room);
  });
  socket.on('room:join', ({ code, name, resumeToken } = {}, ack = () => {}) => {
    code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6); name=cleanName(name);
    const room=rooms.get(code);
    if (!name) return ack({error:'Nhập tên hiển thị trước khi vào phòng.'});
    if (!room) return ack({error:'Không tìm thấy phòng. Kiểm tra lại mã hoặc link mời nhé.'});
    const token = typeof resumeToken === 'string' ? resumeToken.slice(0,100) : '';
    const previous = token && [...room.players.entries()].find(([, player]) => player.resumeToken === token);
    if (room.state !== 'waiting' && !previous) return ack({error:'Quiz đã bắt đầu. Chỉ người chơi đã vào phòng trước đó mới có thể tham gia lại.'});
    let player;
    if (previous) {
      const [oldId, existing] = previous;
      if (oldId !== socket.id) {
        room.players.delete(oldId);
        if (room.answered.delete(oldId)) room.answered.add(socket.id);
        if (room.submissions.has(oldId)) {
          room.submissions.set(socket.id, room.submissions.get(oldId));
          room.submissions.delete(oldId);
        }
        const oldSocket = io.sockets.sockets.get(oldId);
        if (oldSocket) { oldSocket.leave(code); oldSocket.data.roomCode = null; }
      }
      player = existing;
      player.id = socket.id;
      player.name = name;
      player.online = true;
    } else {
      player = { id:socket.id, name, score:0, correct:0, joinOrder:room.joinOrder++, resumeToken:randomUUID(), online:true };
    }
    room.players.set(socket.id,player); socket.join(code); socket.data.roomCode=code; socket.data.role='player';
    ack({ok:true,code,title:room.title,role:'player',playerToken:player.resumeToken,resumed:!!previous});
    broadcastRoom(room);
    if (room.state === 'playing') {
      socket.emit('question:show', publicQuestion(room, socket.id));
      if (room.revealed) {
        const submission = room.submissions.get(socket.id);
        if (submission) {
          socket.emit('answer:result', resultFor(room.questions[room.index], submission));
        }
        socket.emit('question:reveal', revealPayload(room));
      }
    } else if (room.state === 'finished') {
      socket.emit('game:finished', { rankings:rankings(room), title:room.title });
    }
  });
  socket.on('room:leave', () => {
    const code=socket.data.roomCode, room=rooms.get(code), player=room?.players.get(socket.id);
    if (!room || !player) return;
    socket.leave(code);
    socket.data.roomCode=null;
    if (room.state === 'waiting') room.players.delete(socket.id);
    else player.online=false;
    broadcastRoom(room);
  });
  socket.on('game:start', () => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id || room.state!=='waiting') return;
    stopTimers(room); room.state='playing'; room.index=-1; advance(room);
  });
  socket.on('answer:submit', ({ choice } = {}, ack = () => {}) => {
    const room=rooms.get(socket.data.roomCode), player=room?.players.get(socket.id);
    if (!room || !player || room.state!=='playing') return ack({error:'Lượt chơi hiện không nhận câu trả lời.'});
    const q = room.questions[room.index];
    if (q.type === 'text') {
      if (typeof choice !== 'string' || !choice.trim() || choice.length > 300) return ack({error:'Hãy nhập câu trả lời hợp lệ.'});
    } else if (!Number.isInteger(choice) || choice<0 || choice>=q.a.length) return ack({error:'Đáp án không hợp lệ.'});
    if (room.revealed || Date.now() >= room.endsAt) return ack({error:'Đã hết thời gian trả lời câu này.'});
    if (room.answered.has(socket.id)) return ack({error:'Bạn đã gửi đáp án cho câu này rồi.'});
    room.answered.add(socket.id);
    room.submissions.set(socket.id, { choice, elapsed:Date.now()-room.questionStartedAt });
    ack({ok:true});
    broadcastRoom(room);
    if (room.answered.size >= room.players.size) revealAnswer(room);
  });
  socket.on('room:close', (ack = () => {}) => {
    const code=socket.data.roomCode, room=rooms.get(code);
    if(!room || room.hostId!==socket.id) return ack({error:'Chỉ host của phòng mới có thể đóng phòng.'});
    stopTimers(room); io.to(code).emit('room:closed'); rooms.delete(code); socket.data.roomCode=null; ack({ok:true});
  });
  socket.on('disconnect', () => {
    const code=socket.data.roomCode, room=rooms.get(code); if(!room) return;
    if(room.hostId===socket.id){stopTimers(room);io.to(code).emit('room:closed');rooms.delete(code);return;}
    const player=room.players.get(socket.id);
    if (room.state === 'playing' || room.state === 'finished') {
      if (player) player.online=false;
      broadcastRoom(room);
      return;
    }
    room.players.delete(socket.id);room.answered.delete(socket.id);broadcastRoom(room);
  });
});
server.listen(port, '0.0.0.0', () => console.log(`QuizLab Live listening on ${port}`));
