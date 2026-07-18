require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { initDB } = require('./db');
const { setIO, connectedUsers } = require('./sockets');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 10 * 60 * 1000 }, // 10 min — only needed for OAuth flow
}));
app.use(passport.initialize());
app.use(passport.session());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/auth', require('./routes/reset'));
app.use('/api/auth/google', require('./routes/google'));
app.use('/api/users', require('./routes/users'));
app.use('/api/matches', require('./routes/matches'));
app.use('/api/conversations', require('./routes/conversations'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/connections', require('./routes/connections'));
app.use('/api/geo', require('./routes/geo'));

io.on('connection', (socket) => {
  socket.on('join', (userId) => {
    connectedUsers[String(userId)] = socket.id;
    socket.userId = String(userId);
  });

  socket.on('send_message', ({ conversationId, recipientId, content, senderId }) => {
    const rid = connectedUsers[String(recipientId)];
    if (rid) io.to(rid).emit('new_message', { conversationId, senderId, content, type: 'text' });
  });

  socket.on('send_meetup', ({ conversationId, recipientId, message, senderId }) => {
    const rid = connectedUsers[String(recipientId)];
    if (rid) io.to(rid).emit('new_message', {
      conversationId, senderId,
      content: message.content,
      id: message.id,
      type: 'meetup',
      metadata: message.metadata,
      created_at: message.created_at,
    });
  });

  socket.on('disconnect', () => {
    if (socket.userId) delete connectedUsers[socket.userId];
  });
});

setIO(io);
initDB();

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => console.log(`Parlem server running on http://localhost:${PORT}`));
