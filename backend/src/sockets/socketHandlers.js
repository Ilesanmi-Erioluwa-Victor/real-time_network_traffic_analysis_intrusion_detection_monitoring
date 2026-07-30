let io = null;

function initSocketIO(server) {
  io = require('socket.io')(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('subscribe:alerts', () => {
      socket.join('alerts');
    });

    socket.on('subscribe:flows', () => {
      socket.join('flows');
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

function emitAlert(alert) {
  if (io) {
    io.to('alerts').emit('alert:triggered', alert);
  }
}

function emitAlertStatusChange(alert) {
  if (io) {
    io.to('alerts').emit('alert:statusChanged', alert);
  }
}

function emitFlowIngested(summary) {
  if (io) {
    io.to('flows').emit('flow:ingested', summary);
  }
}

module.exports = { initSocketIO, emitAlert, emitAlertStatusChange, emitFlowIngested };
