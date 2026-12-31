// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Dữ liệu của Chợ Sushi Đêm: nguyên liệu, món, khách và các con số để cân bằng.
(function (root) {
  const ING = [
    { id: 'rice', name: 'Cơm' }, { id: 'salmon', name: 'Cá hồi' }, { id: 'shrimp', name: 'Tôm' },
    { id: 'egg', name: 'Trứng' }, { id: 'nori', name: 'Rong biển' }, { id: 'wasabi', name: 'Wasabi' },
  ];
  const WASABI = 5;
  const RULES = { target: 20, tokens: 10, hold: 3, take: 3, alike: 2, alikeFrom: 4, wasabi: 5, supply: { 2: 4, 3: 5 }, show: { 2: 3, 3: 4 }, visitorPoints: 3 };
  const COUNTERS = [{ id: 'basic', name: 'Sơ Cấp' }, { id: 'middle', name: 'Trung Cấp' }, { id: 'high', name: 'Cao Cấp' }];

  // 8 công thức Sơ Cấp, 6 Trung Cấp, 4 Cao Cấp, mỗi công thức 5 món: 40, 30 và 20 món.
  // Mỗi công thức áp dụng cho cả năm nguyên liệu nên không nguyên liệu nào được lợi hơn.
  // cost: [bước, số lượng]. Bước k nghĩa là nguyên liệu đứng sau nguyên liệu được giảm k vị trí. Mục đầu là nguyên liệu chính.
  const RECIPES = [
    { counter: 0, pts: 0, cost: [[1, 3], [2, 1], [3, 1]] },
    { counter: 0, pts: 0, cost: [[2, 4], [4, 1]] },
    { counter: 0, pts: 0, cost: [[3, 2], [4, 2], [1, 1]] },
    { counter: 0, pts: 1, cost: [[4, 5], [2, 2]] },
    { counter: 0, pts: 0, cost: [[1, 2], [2, 1], [3, 1], [4, 1]] },
    { counter: 0, pts: 0, cost: [[4, 3], [1, 2]] },
    { counter: 0, pts: 0, cost: [[2, 3], [3, 1], [0, 1]] },
    { counter: 0, pts: 1, cost: [[3, 4], [1, 2], [4, 1]] },
    { counter: 1, pts: 1, cost: [[1, 4], [3, 3], [2, 1]] },
    { counter: 1, pts: 2, cost: [[2, 5], [0, 3], [4, 2]] },
    { counter: 1, pts: 3, cost: [[3, 6], [1, 3], [4, 3]] },
    { counter: 1, pts: 1, cost: [[4, 5], [2, 2], [1, 1]] },
    { counter: 1, pts: 2, cost: [[1, 5], [4, 3], [3, 2]] },
    { counter: 1, pts: 3, cost: [[2, 6], [0, 4], [1, 2]] },
    { counter: 2, pts: 4, cost: [[4, 6], [2, 4], [1, 3]] },
    { counter: 2, pts: 5, cost: [[1, 8], [3, 5], [0, 2]] },
    { counter: 2, pts: 4, cost: [[2, 7], [1, 3], [3, 3]] },
    { counter: 2, pts: 5, cost: [[3, 7], [4, 4], [2, 4]] },
  ];
  // Tên món, xếp theo nguyên liệu được giảm rồi theo thứ tự công thức ở trên.
  const NAMES = [
    ['Cơm nắm muối mè', 'Cơm nắm mơ chua', 'Cơm chiên giòn', 'Túi đậu ngọt', 'Cơm nắm rong biển', 'Cơm viên nướng', 'Cơm trà xanh', 'Cơm cháy mè rang',
      'Cơm trộn phố đêm', 'Cơm cuộn đèn lồng', 'Cơm ép khuôn gỗ', 'Cơm lươn nướng', 'Cơm cuộn hoa đào', 'Cơm hấp lá sen', 'Thố cơm bếp trưởng', 'Núi cơm trăng rằm', 'Thuyền cơm lễ hội', 'Cơm dát vàng'],
    ['Nigiri cá hồi', 'Cá hồi khò lửa', 'Cuộn cá hồi bơ', 'Cá hồi sốt cam', 'Cá hồi xiên nướng', 'Nón cá hồi', 'Cá hồi áp chảo', 'Cơm nắm cá hồi',
      'Hoa hồng cá hồi', 'Cuộn sóng cam', 'Cá hồi hun khói', 'Tô cá hồi hai màu', 'Cá hồi nướng miso', 'Cuộn cá hồi phô mai', 'Thuyền cá hồi', 'Cá hồi dát vàng', 'Bụng cá hồi quý', 'Cá hồi hải đăng'],
    ['Nigiri tôm', 'Tôm chiên xù', 'Cuộn tôm dưa leo', 'Tôm nướng muối', 'Nón tôm giòn', 'Cơm nắm tôm', 'Tô tôm chua ngọt', 'Bánh tôm vuông',
      'Cuộn tôm giòn', 'Tôm cay phố mưa', 'Tháp tôm', 'Tôm ngọt đôi', 'Xiên tôm sốt tỏi', 'Cuộn tôm xoài', 'Tôm hùm đèn đỏ', 'Đại tiệc tôm đêm', 'Tôm sú thượng hạng', 'Tô tôm sóng lớn'],
    ['Nigiri trứng', 'Trứng cuộn mật ong', 'Trứng hấp ly', 'Bánh trứng nướng', 'Cơm nắm trứng muối', 'Cuộn trứng hành', 'Nón trứng', 'Trứng ngâm tương',
      'Trứng cá tí tách', 'Trứng cuộn năm tầng', 'Trứng lòng đào', 'Trứng xiên sốt ngọt', 'Cuộn trứng phô mai', 'Trứng khò lửa', 'Mây trứng bếp trưởng', 'Trứng mặt trời', 'Thuyền trứng vàng', 'Tháp trứng nắng'],
    ['Cuộn dưa leo', 'Rong biển giòn', 'Cuộn củ cải', 'Súp rong biển', 'Cơm nắm tía tô', 'Xiên rong biển', 'Nigiri rong nho', 'Nón dưa leo',
      'Nón rong biển', 'Cuộn cầu vồng', 'Thuyền rong biển', 'Rong biển trộn mè', 'Cuộn rau củ nướng', 'Rong biển năm lớp', 'Cuộn sao băng', 'Vườn biển đêm', 'Thuyền lá xanh', 'Tháp rong biển'],
  ];
  const DISHES = [];
  RECIPES.forEach((r, k) => { for (let i = 0; i < 5; i++) {
    const cost = [0, 0, 0, 0, 0]; r.cost.forEach(([step, n]) => { cost[(i + step) % 5] = n; });
    DISHES.push({ id: DISHES.length, name: NAMES[i][k], counter: r.counter, pts: r.pts, gives: i, main: (i + r.cost[0][0]) % 5, cost });
  } });

  // ing: số món cần có theo nguyên liệu được giảm. counter: số món cần có theo quầy.
  const VISITORS = [
    { name: 'Thuyền trưởng phà', ing: [0, 3, 0, 0, 2], counter: [0, 0, 0] },
    { name: 'Y tá ca đêm', ing: [3, 0, 0, 2, 0], counter: [0, 0, 0] },
    { name: 'Nhạc công đường phố', ing: [2, 0, 3, 0, 0], counter: [0, 0, 0] },
    { name: 'Cụ bán ô', ing: [0, 2, 0, 3, 0], counter: [0, 0, 0] },
    { name: 'Tài xế taxi', ing: [0, 0, 2, 0, 3], counter: [0, 0, 0] },
    { name: 'Cô giáo dạy vẽ', ing: [1, 1, 1, 1, 1], counter: [0, 2, 0] },
    { name: 'Thợ sửa đèn', ing: [0, 0, 0, 0, 0], counter: [3, 3, 0] },
    { name: 'Mèo đưa thư', ing: [0, 0, 0, 0, 0], counter: [2, 2, 1] },
  ].map((v, id) => ({ id, ...v }));

  const api = { ING, WASABI, RULES, COUNTERS, DISHES, VISITORS };
  root.SushiData = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
