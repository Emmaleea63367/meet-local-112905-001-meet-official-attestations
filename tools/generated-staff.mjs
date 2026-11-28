import { generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { source } from './local-partner.mjs';

const directories = ['identities', 'workers', 'registrations', 'operators', 'people'];
const encode = object => Buffer.from(JSON.stringify(object)).toString('base64url');

export function staffDirectory() {
  const issuers = new Map();
  const directory = directories.flatMap(key => source.tables[key] ?? []);
  return {
    issue(recordId, challenge, at, strength = 'recent') {
      const record = directory.find(({ id }) => id === recordId);
      if (!record || !record.subject) throw new Error('查不到合成登录主体');
      const issuer = record.issuer ?? record.home;
      if (!issuers.has(issuer)) issuers.set(issuer, generateKeyPairSync('ed25519'));
      const key = issuers.get(issuer);
      const header = encode({ alg: 'EdDSA', kid: issuer });
      const fields = encode({ iss: issuer, sub: record.subject, aud: 'local-sport-desk', challenge,
        jti: randomBytes(16).toString('base64url'), at, exp: at + 3, strength });
      const bytes = Buffer.from(header + '.' + fields);
      return {
        issuer,
        publicKey: key.publicKey.export({ type: 'spki', format: 'pem' }),
        token: bytes + '.' + sign(null, bytes, key.privateKey).toString('base64url'),
      };
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , record, challenge = 'local-desk-check', time = '35'] = process.argv;
  console.log(JSON.stringify(staffDirectory().issue(record, challenge, Number(time)), null, 2));
}
