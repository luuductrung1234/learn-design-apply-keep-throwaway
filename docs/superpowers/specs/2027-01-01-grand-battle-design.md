---
app: shaken-raft-v2
---
<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Chiếc Bè: chế độ Đại Chiến

## Yêu cầu

- Một chế độ nhiều quân hơn, có cách đi mới, quân mỗi bên xếp thành hai hàng.
- Có khai cuộc mà bè không nghiêng, để hai bên giành thế và rút quân khỏi mép mà không mất quân oan.
- Không phải chế độ mặc định: phải bật mới chơi được.
- Hai bên cân bằng.

## Luật

- Bàn 9x9, mỗi bên 18 quân, thế xếp cố định và đối xứng. Thuyền trưởng đứng hàng trước, không ở mép.
- Bảy loại quân: Thuyền trưởng, Trâu (đi thẳng vào địch thì húc), Vịt, Khỉ, Hải âu, Cá kiếm, Rùa (không trượt, giữ quân mình kề cạnh).
- 21 nước đầu (cả hai bên) bè không nghiêng, không húc được quân xuống biển. Đỏ đi 11 nước, xanh đi 10 và làm bè nghiêng trước.
- Sau đó: 5 vạch để bè trượt, từ nước thứ 13 sau khai cuộc là 4, từ nước thứ 49 là 2.
- Không có may rủi: không xếp ngẫu nhiên, bè không nứt. Hòa sau 50 nước không mất quân.
- Câu đố và mod chỉ dùng bàn thường.

## Thiết kế

- `engine.js` nhận cỡ bàn 7 hoặc 9 theo độ dài mảng quân. Luật của chế độ nằm trong `BATTLE`. Ván bàn thường chơi y hệt trước (đối chiếu 240 ván cùng hạt giống ngẫu nhiên).
- Máy chơi xét tiếp các nước ăn quân ở cuối độ sâu tính trước. Không có bước này thì 40% số ván ở độ sâu 2 kết thúc hòa.
- `game.js` dựng lại lưới theo cỡ bàn. Công tắc **Đại Chiến** nằm trong Cài đặt, áp dụng từ ván mới.
- Test giao diện của chế độ nằm ở `e2e/shaken-raft-v2-battle.spec.mjs`, chạy ở cỡ máy tính và điện thoại.

## Cân bằng

Máy tự đấu, cùng độ sâu hai bên, không đi đại. Bộ số `calm 21, late 2` được chọn vì ổn định nhất qua các độ sâu:

| Bộ số | Đỏ thắng ở độ sâu 2 | Đỏ thắng ở độ sâu 3 |
|---|---|---|
| Khai cuộc 20 nước, cuối ván 3 vạch | 48% | 57% |
| Khai cuộc 21 nước, cuối ván 3 vạch | 43% | 49% |
| Khai cuộc 20 nước, cuối ván 2 vạch | 49% | 59% |
| **Khai cuộc 21 nước, cuối ván 2 vạch (đã chọn)** | 47% | 48% |

Đo lại trên bản đã làm xong: xem số liệu trong pull request. Chạy `node tests/balance.js 100 daichien`.

## Giới hạn

- Số liệu là máy đấu máy ở 2 đến 4 nước. Người chơi có thể tìm ra khai cuộc mạnh mà máy không thấy.
- Ô cờ trên điện thoại nhỏ hơn bàn thường (khoảng 36px).
