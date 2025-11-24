const WebSocket = require('ws');
const http = require('http');

// Crear servidor HTTP (OBLIGATORIO para Railway)
const server = http.createServer((req, res) => {
  // Health check endpoint - REQUERIDO para Railway
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'OK',
      message: 'Voice Camp Server is running',
      timestamp: new Date().toISOString(),
      clients: clients.size,
      uptime: process.uptime()
    }));
    return;
  }
  
  // Para cualquier otra ruta
  res.writeHead(404);
  res.end('Not Found');
});

// Crear servidor WebSocket
const wss = new WebSocket.Server({ 
  server,
  perMessageDeflate: false
});

// Almacenar clientes conectados
const clients = new Set();

wss.on('connection', (ws, req) => {
  console.log('✅ Nuevo cliente conectado');
  clients.add(ws);

  // Enviar mensaje de confirmación
  ws.send(JSON.stringify({
    type: 'connected',
    message: 'Conectado al servidor Voice Camp',
    timestamp: new Date().toISOString()
  }));

  ws.on('message', (message) => {
    console.log('📤 Audio recibido:', message.length, 'bytes');
    
    // Reenviar a todos los demás clientes
    clients.forEach(client => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  });

  ws.on('close', () => {
    console.log('🔴 Cliente desconectado');
    clients.delete(ws);
    console.log(`👥 Clientes conectados: ${clients.size}`);
  });

  ws.on('error', (error) => {
    console.log('❌ Error WebSocket:', error);
    clients.delete(ws);
  });
});

// Manejar cierre graceful del servidor
process.on('SIGTERM', () => {
  console.log('🛑 Recibió SIGTERM, apagando servidor...');
  wss.close(() => {
    server.close(() => {
      console.log('✅ Servidor apagado correctamente');
      process.exit(0);
    });
  });
});

// Iniciar servidor en el puerto que Railway asigne
const PORT = process.env.PORT || 8080;
server.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 ==================================');
  console.log('   VOICE CAMP SERVER INICIADO');
  console.log('🚀 ==================================');
  console.log(`📍 Puerto: ${PORT}`);
  console.log(`📍 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📍 Health: http://localhost:${PORT}/health`);
  console.log(`👥 Clientes: ${clients.size}`);
  console.log('🚀 ==================================');
});