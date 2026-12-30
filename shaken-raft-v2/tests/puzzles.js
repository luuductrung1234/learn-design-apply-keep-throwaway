// Kiểm tra mỗi câu đố có đúng một nước đầu dẫn đến chiến thắng: node tests/puzzles.js
const fs = require('fs'), path = require('path');
const { readPuzzle, winners, winIn } = require('../public/engine.js');
const text = fs.readFileSync(path.join(__dirname, '../public/puzzles.js'), 'utf8');
const list = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
const bad = list.filter(s => { const q = readPuzzle(s), w = winners(q.g, q.k); return winIn(q.g, 1) || w.length !== 1 || w[0].from !== q.first.from || w[0].to !== q.first.to; });
console.log(bad.length ? `Có ${bad.length} câu lỗi:\n${bad.join('\n')}` : `Cả ${list.length} câu đố đều đúng.`);
process.exit(bad.length ? 1 : 0);
