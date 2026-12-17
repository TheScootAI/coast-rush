import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import vm from 'node:vm';

const sources = ['engine', 'ghost'].map(name =>
  readFileSync(new URL('../docs/' + name + '.js', import.meta.url), 'utf8')
);

vm.runInNewContext(sources.join('\n') + '\n' + `
const routeAt = iso => dailyRoute(new Date(iso));
for (const [before, after, previous, next] of [
  ['2025-01-15T07:59:59Z', '2025-01-15T08:00:00Z', '2025-01-14', '2025-01-15'],
  ['2025-03-09T07:59:59Z', '2025-03-09T08:00:00Z', '2025-03-08', '2025-03-09'],
  ['2025-03-10T06:59:59Z', '2025-03-10T07:00:00Z', '2025-03-09', '2025-03-10'],
  ['2025-11-03T07:59:59Z', '2025-11-03T08:00:00Z', '2025-11-02', '2025-11-03']
]) {
  assert.equal(routeAt(before).day, previous);
  assert.equal(routeAt(after).day, next);
}
assert.deepEqual(routeAt('2025-03-09T08:00:00Z'), routeAt('2025-03-10T06:59:59Z'));

const routes = Array.from({ length: 8 }, (_, offset) =>
  dailyRoute(new Date(Date.UTC(2025, 2, 8 + offset, 20)))
);
assert.equal(new Set(routes.slice(0, 4).map(route => route.level)).size, courses.length);

for (const [{ level, seed }, repeat] of routes.slice(0, 4).map((route, i) => [route, routes[i + 4]])) {
  assert.equal(level, repeat.level);
  const layout = generate(level, seed);
  const pacer = paceRun(level, layout);
  assert.deepEqual(pacer, paceRun(level, generate(level, seed)));
  assert.deepEqual(pacer, simulateRun(level, layout, pacer.i, pacer.events));
  assert(validRun(level, layout, pacer));
  assert.equal(pacer.splits.length, 4);
  let previous = 0;
  for (const split of pacer.splits) {
    assert(split > previous);
    previous = split;
  }
  assert.equal(previous, pacer.time);

  const events = [[0, -1], [0, 0], [30, 1], [30, 0], [95, 0]];
  const i = 2;
  const rider = newRider(i);
  rider.l = rider.goal = 2;
  for (const [tick, key] of events) {
    advance(rider, tick, layout, level);
    handleInput(rider, key);
  }
  while (!rider.done && rider.tick < hz * 600) advance(rider, rider.tick + 1, layout, level);
  assert(rider.done, 'manual replay finishes');
  const run = simulateRun(level, layout, i, events);
  assert.deepEqual(run.events, events);
  assert.equal(run.time, rider.done);
  assert(validRun(level, layout, run));

  for (const bad of [
    null,
    { ...run, i: 99 },
    { ...run, time: run.time + 1 },
    { ...run, events: [[-1, 0]] },
    { ...run, events: [[9, 0], [8, 0]] },
    { ...run, events: [[0, 99]] }
  ]) assert.equal(validRun(level, layout, bad), false);
}
`, { assert });

console.log('Pacific daily rotation, pacer splits, and deterministic replay checks passed.');

// Keep the balance comparison and rollover independent of the test clock.
class RaceDate extends Date {
  static now(){return Date.parse('2026-12-17T18:00:00Z')}
  constructor(...args){super(...(args.length?args:[RaceDate.now()]))}
}
const storage=new Map();
vm.runInNewContext(sources.join('\n')+'\n'+`
const route=dailyRoute(), c=chaseSetup(route);
c.target=c.pace;
resetChase(c);
let runner=chaseRider(2);
advanceChase(c,runner,hz*160);
assert.equal(c.ghost.done,c.pace.time);
assert.equal(c.splits[3],runner.done);
assert.equal(saveChase(c,runner),true);
assert.equal(chaseSetup(route).record.best.time,runner.done);
const slow=runner.done;
c.target=c.record.best;
resetChase(c);
runner=chaseRider(c.pace.i);
for(const [tick,key] of c.pace.events){
 advanceChase(c,runner,tick);
 assert(handleInput(runner,key));
 c.events.push([runner.tick,key]);
}
advanceChase(c,runner,hz*160);
assert.equal(runner.done,c.pace.time);
assert.deepEqual(c.splits,c.pace.splits);
assert.equal(saveChase(c,runner),true);
assert(slow>runner.done);
const pb=runner.done;
sessionChase=null;
const reloaded=chaseSetup(route);
assert.equal(reloaded.record.best.time,pb);
reloaded.target=reloaded.record.best;
resetChase(reloaded);
runner=chaseRider(2);
for(let tick=7;!runner.done;tick+=7)advanceChase(reloaded,runner,tick);
assert.equal(reloaded.ghost.done,pb);
assert.equal(saveChase(reloaded,runner),false);
assert.equal(chaseSetup(route).record.best.time,pb);
assert.equal(chaseSetup(dailyRoute(new Date(Date.now()+86400000))).record.best,null);
sessionChase=null;save(dailyKey,'{bad');
assert.equal(chaseSetup(route).record.best,null);
`,{assert,Date:RaceDate,read:k=>storage.get(k),save:(k,v)=>storage.set(k,v)});
console.log('Live input playback, split fidelity, save, reload, slower attempts and stale data passed.');
