import assert from 'assert';
import { io as ioClient, Socket } from 'socket.io-client';
import { createCampusServer } from './server.js';
import { _clearAuthStoresForTest } from './auth.js';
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

  const { server } = createCampusServer();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://localhost:${address.port}`;

  try {
    console.log('1. Testing Health & Admin Auth...');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);

    const unauthAdmin = await fetch(`${baseUrl}/api/admin/reports`);
    assert.strictEqual(unauthAdmin.status, 401, 'Admin reports must reject missing token');

    const badAdmin = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { 'x-admin-token': 'wrong-token' },
    });
    assert.strictEqual(badAdmin.status, 401, 'Admin reports must reject wrong token');

    const okAdmin = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { 'x-admin-token': process.env.ADMIN_TOKEN },
    });
    assert.strictEqual(okAdmin.status, 200);

    console.log('2. Testing OTP Flow & Domain Restriction...');
    const badDomainRes = await fetch(`${baseUrl}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'outsider@gmail.com' }),
    });
    assert.strictEqual(badDomainRes.status, 403);

    // Capture console.log briefly to read dev OTP
    let capturedOtp = '';
    const origLog = console.log;
    console.log = (...args: any[]) => {
      const line = args.join(' ');
      const m = line.match(/code=(\d{6})/);
      if (m) capturedOtp = m[1];
      origLog(...args);
    };

    const otpReq = await fetch(`${baseUrl}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice.cs@gecidukki.ac.in' }),
    });
    console.log = origLog;
    assert.strictEqual(otpReq.status, 200);
    assert.match(capturedOtp, /^\d{6}$/, 'Dev OTP should be logged');

    // Wrong OTP attempt
    const wrongOtp = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice.cs@gecidukki.ac.in', code: '000000' }),
    });
    assert.strictEqual(wrongOtp.status, 401);

    // Valid OTP
    const validOtp = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice.cs@gecidukki.ac.in', code: capturedOtp }),
    });
    assert.strictEqual(validOtp.status, 200);
    const aliceAuth = (await validOtp.json()) as { data: { sessionToken: string } };
    assert.ok(aliceAuth.data.sessionToken);

    // Second user via dev-verify
    const bobRes = await fetch(`${baseUrl}/api/auth/dev-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob.ec@gecidukki.ac.in' }),
    });
    const bobAuth = (await bobRes.json()) as { data: { sessionToken: string } };

    console.log('3. Testing Socket Handshake Auth...');
    const unauthSocket = ioClient(baseUrl, { transports: ['websocket'] });
    const connErr = await onceEvent<Error>(unauthSocket, 'connect_error');
    assert.strictEqual(connErr.message, 'AUTH_REQUIRED');
    unauthSocket.close();

    const s1 = ioClient(baseUrl, {
      auth: { sessionToken: aliceAuth.data.sessionToken },
      transports: ['websocket'],
    });
    const s2 = ioClient(baseUrl, {
      auth: { sessionToken: bobAuth.data.sessionToken },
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
    s1.emit('message-send', { text: 'Hello from campus library!' });
    const msg2 = await recvP2;
    assert.strictEqual(msg2.text, 'Hello from campus library!');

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

    // s1 is challenger (player1), so s1 moves first
    const stateP = onceEvent<{ gameType: string; state: { board: any[] } }>(s2, 'game_state_update');
    s1.emit('game_action', { gameType: 'tictactoe', payload: { index: 0 } });
    const tttState = await stateP;
    assert.strictEqual(tttState.state.board[0], 'X');

    // RPS happy path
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
    assert.ok(reportsData.reports[0].recentMessages.length >= 1, 'Report should attach recent messages');

    s1.close();
    s2.close();
    console.log('✅ All integration tests passed!');
  } finally {
    _clearAuthStoresForTest();
    for (const b of banStore.listBans()) {
      banStore.removeBan(b.emailHash);
    }
    server.close();
  }
}

runIntegrationTests().catch((err) => {
  console.error('❌ Integration test failed:', err);
  process.exit(1);
});
