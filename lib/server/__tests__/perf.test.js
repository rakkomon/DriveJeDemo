import {countReads, perfCommand, perfLine} from '../perf';

function fakeDb() {
  const calls = [];
  const tx = {
    get: async ref => (ref.query ? {size: ref.size, docs: []} : {exists: true, data: () => ({secret: 'IC 900101-10-1234'})}),
    getAll: async (...refs) => refs.map(() => ({exists: true})),
    set: () => 'set',
  };
  return {
    calls,
    projectId: 'demo-test',
    doc: path => ({path}),
    runTransaction: async (fn, options) => { calls.push(options); return fn(tx); },
  };
}

describe('perf', () => {
  const original = process.env.PERF_LOG;
  afterEach(() => { if (original === undefined) delete process.env.PERF_LOG; else process.env.PERF_LOG = original; jest.restoreAllMocks(); });

  it('counts documents read through a transaction and passes options through', async () => {
    const base = fakeDb();
    const {db, stats} = countReads(base);
    const out = await db.runTransaction(async tx => {
      await tx.getAll({}, {}, {});
      await tx.get({path: 'a'});
      await tx.get({query: true, size: 7});
      return tx.set();
    }, {readOnly: true});
    expect(out).toBe('set');
    expect(base.calls).toEqual([{readOnly: true}]);
    expect(stats).toEqual({reads: 11, operations: 3, transactions: 1});
    expect(db.projectId).toBe('demo-test');
    expect(db.doc('x')).toEqual({path: 'x'});
  });

  it('logs one line with only the command name, time and read count', async () => {
    process.env.PERF_LOG = '1';
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const command = perfCommand('demoCommand', async ({db, payload}) => db.runTransaction(async tx => { await tx.get({path: 'p'}); return payload; }));
    await expect(command({db: fakeDb(), payload: {name: 'Aina Rahman'}})).resolves.toEqual({name: 'Aina Rahman'});
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatch(/^\[perf\] demoCommand \d+ms 1 reads$/);
    expect(log.mock.calls[0][0]).not.toMatch(/Aina|IC/);
  });

  it('is silent and unwrapped unless PERF_LOG=1, and still logs when the command fails', async () => {
    delete process.env.PERF_LOG;
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const db = fakeDb();
    await perfCommand('quiet', async input => expect(input.db).toBe(db))({db});
    expect(log).not.toHaveBeenCalled();
    process.env.PERF_LOG = '1';
    await expect(perfCommand('failing', async () => { throw Error('boom'); })({db})).rejects.toThrow('boom');
    expect(log.mock.calls[0][0]).toMatch(/^\[perf\] failing \d+ms 0 reads$/);
    expect(perfLine('x', 12.6, 3)).toBe('[perf] x 13ms 3 reads');
  });
});
