import assert from 'node:assert/strict';
import { once } from 'node:events';
import { verify } from 'node:crypto';
import test from 'node:test';
import { createPartner, source } from '../tools/local-partner.mjs';

const tables = source.tables;
test('联调资料编号和来源可读', async () => {
  const server = createPartner();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const index = await (await fetch(base)).json();
    assert.equal(index.name, source.title);
    for (const key of source.entryTables) {
      const response = await fetch(base + '/data/' + key);
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.deepEqual(body.rows, tables[key]);
      assert(body.rows.length > 0);
      assert.equal(new Set(body.rows.map(r => r.id)).size, body.rows.length);
    }
    assert.equal((await fetch(base + '/data/missing')).status, 404);
  } finally {
    server.close();
  }
});

test('记录是否接件独立于客户端能否收到回执', async () => {
  const server = createPartner();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const url = base + '/' + source.outlet;
    const payload = Buffer.from('合成报文的原字节');
    const body = source.outlet === 'signatures'
      ? { keyRef: tables.attestationKeys[0].id, payload: payload.toString('base64url') } : { notice: '合成接件' };
    const send = (name, mode, data = body) => fetch(url + '/' + name, {
      method: 'POST', headers: { 'x-local-delivery': mode, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    });
    await assert.rejects(send('demo-before', 'lost-before'));
    assert.equal((await fetch(url + '/demo-before')).status, 404);
    await assert.rejects(send('demo-after', 'lost-after'));
    const saved = await (await fetch(url + '/demo-after')).json();
    assert.deepEqual(await (await send('demo-after', 'normal')).json(), saved);
    assert.equal((await send('demo-after', 'normal', { ...body, changed: true })).status, 409);
    if (source.outlet === 'signatures') {
      const keys = await (await fetch(base + '/keys')).json();
      const { publicKey } = keys.find(k => k.keyRef === saved.keyRef);
      assert(verify(null, payload, publicKey, Buffer.from(saved.signature, 'base64url')));
    }
  } finally {
    server.close();
  }
});

import { staffDirectory } from '../tools/generated-staff.mjs';
test('模拟身份服务发出的回执有独立的签名及挑战', () => {
  const { token, publicKey } = staffDirectory().issue("reg-a7", '本地挑战', 35);
  const [header, payload, signature] = token.split('.');
  assert(verify(null, Buffer.from(header + '.' + payload), publicKey, Buffer.from(signature, 'base64url')));
  const claims = JSON.parse(Buffer.from(payload, 'base64url'));
  assert.equal(claims.challenge, '本地挑战');
  assert.equal(claims.aud, 'local-sport-desk');
  assert.equal(claims.exp, 38);
});

test('资料关系 assign', () => { const first = tables.appointments.find(r => r.id === "a2"); const next = tables.appointments.find(r => r.id === "a3"); assert(first.end > next.replacement); assert(tables.appointmentCorrections.find(r => r.appointment === first.id).received > next.replacement); });

test('资料关系 score', () => { const [first, note, penalty, restored] = tables.scorecards; assert.deepEqual(first.lines, note.lines); assert.notDeepEqual(first.lines, penalty.lines); assert.deepEqual(first.lines, restored.lines); });
