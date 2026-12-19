export const mockConfig = Object.freeze({ draws: { A: 20, B: 25, C: 25 }, durationSeconds: 75 * 60, passScore: 56 });
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function drawMock(sections, config = mockConfig, random = Math.random) {
  return shuffle(Object.entries(config.draws).flatMap(([id, count]) => {
    const pool = sections.find(s => s.section === id)?.questions ?? [];
    if (pool.length < count) throw new Error(`Not enough questions in ${id}`);
    return shuffle(pool, random).slice(0, count);
  }), random);
}
export function scoreAttempt(questions, answers) {
  return questions.filter(q => answers[q.id] === q.correctOptionId).length;
}
export function breakdown(questions, answers, field = "topic") {
  const groups = {};
  questions.forEach(q => {
    const value = groups[q[field]] ?? { correct: 0, total: 0 };
    value.total++;
    if (answers[q.id] === q.correctOptionId) value.correct++;
    groups[q[field]] = value;
  });
  return Object.entries(groups).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);
}
