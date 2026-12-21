const c = require('node:crypto');
const sha = t => c.createHash('sha256').update(t).digest('hex');
const hash = (p, salt = c.randomBytes(16).toString('hex')) => salt + ':' + c.scryptSync(p, salt, 32).toString('hex');
const verify = (p, stored) => c.timingSafeEqual(Buffer.from(hash(p, stored.split(':')[0])), Buffer.from(stored));
function start(db, userId) {
  const t = c.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), userId, Date.now() + 7 * 864e5);
  return t;
}
const current = (db, t) => t && db.prepare('SELECT u.id,u.org_id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE token=? AND expires>?').get(sha(t), Date.now());
const end = (db, t) => db.prepare('DELETE FROM sessions WHERE token=?').run(sha(t || ''));
module.exports = { hash, verify, start, current, end };
