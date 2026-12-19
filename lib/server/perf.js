// Timing and read counts for portal commands. A log line is only `[perf] <command> <ms>ms <reads> reads`:
// never a payload, an identifier or a personal value. On when PERF_LOG=1 (portal:local always sets it).
const enabled = () => process.env.PERF_LOG === '1';

function readsOf(result) {
  if (Array.isArray(result)) return result.length;          // tx.getAll(...refs)
  if (result && typeof result.size === 'number') return result.size; // query snapshot
  return 1;                                                   // one document
}

function countingTransaction(tx, stats) {
  return new Proxy(tx, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (key === 'get' || key === 'getAll') {
        return async (...args) => {
          const result = await value.apply(target, args);
          stats.operations += 1;
          stats.reads += readsOf(result);
          return result;
        };
      }
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

// Wraps a Firestore instance so that every read made through a transaction is counted in `stats`.
// Options such as {readOnly: true} are passed through unchanged.
export function countReads(db, stats = {reads: 0, operations: 0, transactions: 0}) {
  const proxy = new Proxy(db, {
    get(target, key) {
      if (key === 'runTransaction') {
        return (fn, options) => target.runTransaction(tx => { stats.transactions += 1; return fn(countingTransaction(tx, stats)); }, options);
      }
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  return {db: proxy, stats};
}

export function perfLine(name, ms, reads) {
  return `[perf] ${name} ${Math.round(ms)}ms ${reads} reads`;
}

// Wraps a command ({db, ...}) => result. Behaviour and result are unchanged; with PERF_LOG=1 one line is logged.
export function perfCommand(name, command) {
  return async function perfWrapped(input = {}) {
    if (!enabled() || !input?.db) return command(input);
    const {db, stats} = countReads(input.db);
    const started = performance.now();
    try { return await command({...input, db}); }
    finally { console.log(perfLine(name, performance.now() - started, stats.reads)); }
  };
}
