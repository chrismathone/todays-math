// Loads the needed keys from the two env files into the child env without printing them, then runs the bench.
const fs = require('fs'); const { spawnSync } = require('child_process');
const get = (file, name) => { const m = fs.readFileSync(file, 'utf8').match(new RegExp('^' + name + '=(.+)$', 'm')); if (!m) throw new Error('missing ' + name); return m[1].trim().replace(/^"|"$/g, ''); };
const ML = '/Volumes/새 볼륨/mathlab/.env', TM = '/Users/bagsoseon/orca/todays-math/.env';
const env = { ...process.env,
  DATABASE_URL: get(ML, 'DIRECT_URL'),
  GEMINI_API_KEY: get(ML, 'GEMINI_API_KEY'),
  BENCH_ANTHROPIC_KEY: get(TM, 'ANTHROPIC_API_KEY'),
  NODE_ENV: 'production', VERCEL: '1' };
const r = spawnSync('npx', ['tsx', 'bench/run.ts', ...process.argv.slice(2)], { cwd: __dirname + '/app', env, stdio: 'inherit' });
process.exit(r.status ?? 1);
