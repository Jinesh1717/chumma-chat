import assert from 'assert';
import { io as ioClient, Socket } from 'socket.io-client';
import { createCampusServer } from './server.js';
import { _clearSessionStoresForTest } from './session.js';
import { banStore } from './bans.js';

function onceEvent<T = any>(socket: Socket, event: string, timeoutMs = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for event "${event}"`)), timeoutMs);
    socket.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

async function runIntegrationTests() {
  process.env.ADMIN_TOKEN = 'test-admin-secret-token-123';
  process.env.SERVER_SECRET = 'test-server-secret-key-at-least-16-chars';
  process.env.NODE_ENV = 'development';
  process.env.MAX_SOCKETS_PER_IP = '4';

  const { server, matchmaker } = createCampusServer();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://localhost:${address.port}`;

  try {
    console.log('1. Testing Health & Admin Auth...');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { product: string };
    assert.strictEqual(healthJson.product, 'Chumma Chat');

    const unauthAdmin = await fetch(`${baseUrl}/api/admin/reports`);
    assert.strictEqual(unauthAdmin.status, 401);

    const badAdmin = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { 'x-admin-token': 'wrong-token' },
    });
    assert.strictEqual(badAdmin.status, 401);

    const okAdmin = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { 'x-admin-token': process.env.ADMIN_TOKEN },
    });
    assert.strictEqual(okAdmin.status, 200);

    console.log('2. Testing Anonymous Session Creation (Turnstile dev bypass)...');
    const ses1Res = await fetch(`${baseUrl}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'QuietBanyan', avatar: '🦉' }),
    });
    assert.strictEqual(ses1Res.status, 200);
    const setCookies = ses1Res.headers.get('set-cookie') || '';
    assert.ok(setCookies.includes('chumma_device='), 'Should set chumma_device httpOnly cookie');
    assert.ok(setCookies.includes('chumma_session='), 'Should set chumma_session httpOnly cookie');
    const ses1 = (await ses1Res.json()) as { data: { sessionToken: string; deviceId: string; pinSeed: number } };
    assert.ok(ses1.data.sessionToken);
    assert.ok(ses1.data.pinSeed > 0);

    const ses2Res = await fetch(`${baseUrl}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'CanteenCrew', avatar: '🐱' }),
    });
    const ses2 = (await ses2Res.json()) as { data: { sessionToken: string; deviceId: string } };

    console.log('3. Testing Socket Handshake Auth...');
    const unauthSocket = ioClient(baseUrl, { transports: ['websocket'] });
    const connErr = await onceEvent<Error>(unauthSocket, 'connect_error');
    assert.strictEqual(connErr.message, 'AUTH_REQUIRED');
    unauthSocket.close();

    const s1 = ioClient(baseUrl, {
      auth: { sessionToken: ses1.data.sessionToken },
      transports: ['websocket'],
    });
    const s2 = ioClient(baseUrl, {
      auth: { sessionToken: ses2.data.sessionToken },
      transports: ['websocket'],
    });
    await Promise.all([onceEvent(s1, 'auth-success'), onceEvent(s2, 'auth-success')]);

    console.log('4. Testing Matchmaking & Clean Chat...');
    const matchP1 = onceEvent(s1, 'matched');
    const matchP2 = onceEvent(s2, 'matched');
    s1.emit('join-queue');
    s2.emit('join-queue');
    await Promise.all([matchP1, matchP2]);

    const recvP2 = onceEvent<{ text: string }>(s2, 'message-received');
    s1.emit('message-send', { text: 'Chumma chatting from Idukki!' });
    const msg2 = await recvP2;
    assert.strictEqual(msg2.text, 'Chumma chatting from Idukki!');

    console.log('5. Testing Strike Ladder (3 mild -> 30s cooldown)...');
    for (let i = 1; i <= 3; i++) {
      const warnP = onceEvent<{ infractionCount: number; cooldownSeconds: number }>(s1, 'moderation-warning');
      s1.emit('message-send', { text: 'm/f?' });
      const warn = await warnP;
      if (i === 3) {
        assert.strictEqual(warn.cooldownSeconds, 30);
      }
    }

    console.log('6. Testing Game Happy Paths (TicTacToe & RPS)...');
    const chalP = onceEvent<{ gameType: string }>(s2, 'game_challenged');
    s1.emit('challenge_game', { gameType: 'tictactoe' });
    const chal = await chalP;
    assert.strictEqual(chal.gameType, 'tictactoe');

    const startedP = onceEvent(s1, 'game_started');
    const initTttP = onceEvent(s1, 'game_state_update');
    s2.emit('accept_game', { gameType: 'tictactoe' });
    await Promise.all([startedP, initTttP]);

    const stateP = onceEvent<{ gameType: string; state: { board: any[] } }>(s2, 'game_state_update');
    s1.emit('game_action', { gameType: 'tictactoe', payload: { index: 0 } });
    const tttState = await stateP;
    assert.strictEqual(tttState.state.board[0], 'X');

    const rpsStart = onceEvent(s1, 'game_started');
    const rpsInit = onceEvent(s1, 'game_state_update');
    s1.emit('challenge_game', { gameType: 'rps' });
    await onceEvent(s2, 'game_challenged');
    s2.emit('accept_game', { gameType: 'rps' });
    await Promise.all([rpsStart, rpsInit]);

    const rpsPick1 = onceEvent(s1, 'game_state_update');
    s1.emit('game_action', { gameType: 'rps', payload: { choice: 'rock' } });
    await rpsPick1;

    const rpsUpdate = onceEvent<{ state: { round: number; lastRoundResult: any } }>(s1, 'game_state_update');
    s2.emit('game_action', { gameType: 'rps', payload: { choice: 'scissors' } });
    const rpsState = await rpsUpdate;
    assert.ok(rpsState.state.lastRoundResult);

    console.log('7. Testing Report & Block with Transcript...');
    const ackP = onceEvent(s1, 'report-acknowledged');
    s1.emit('report-block', { reason: 'Integration test report' });
    await ackP;

    const reportsRes = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { 'x-admin-token': process.env.ADMIN_TOKEN },
    });
    const reportsData = (await reportsRes.json()) as { reports: Array<{ recentMessages: any[] }> };
    assert.ok(reportsData.reports.length >= 1);
    assert.ok(reportsData.reports[0].recentMessages.length >= 1);

    console.log('8. Testing Shadow-Ban Isolation...');
    s1.close();
    s2.close();
    await new Promise((r) => setTimeout(r, 100));
    matchmaker.setShadowBan(ses1.data.deviceId, true);
    const s1Re = ioClient(baseUrl, { auth: { sessionToken: ses1.data.sessionToken }, transports: ['websocket'] });
    const s2Re = ioClient(baseUrl, { auth: { sessionToken: ses2.data.sessionToken }, transports: ['websocket'] });
    await Promise.all([onceEvent(s1Re, 'auth-success'), onceEvent(s2Re, 'auth-success')]);
    let matchedShadow = false;
    s1Re.on('matched', () => { matchedShadow = true; });
    s1Re.emit('join-queue');
    s2Re.emit('join-queue');
    await new Promise((r) => setTimeout(r, 250));
    assert.strictEqual(matchedShadow, false, 'Shadow-banned device must not match with normal device');

    s1Re.close();
    s2Re.close();
    console.log('✅ All integration tests passed!');
  } finally {
    _clearSessionStoresForTest();
    for (const b of banStore.listBans()) {
      banStore.expire(b.key);
    }
    server.close();
  }
}

runIntegrationTests().catch((err) => {
  console.error('❌ Integration test failed:', err);
  process.exit(1);
});
