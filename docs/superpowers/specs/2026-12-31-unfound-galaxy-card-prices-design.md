# Thiên Hà Độc Bản: lá mạnh phải trả giá, bốc 2 trong 3

## Vì sao

Lá mạnh ra bàn quá dễ nên trận kết thúc chóng vánh. Trong mô phỏng máy đấu máy với luật cũ, khoảng 65% lá giá từ 5 chỉ tốn năng lượng, và 38% số trận xong trong 6 lượt.

## Luật mới

- **Trả giá.** Mọi lá từ giá 5, kể cả lá ghép, có thêm một giá ngoài năng lượng:
  - Giá 5 đến 6: mất 4 máu tàu mẹ, hy sinh quân yếu nhất, hoặc hủy lá rẻ nhất khác trên tay.
  - Từ giá 7: mất 7 máu, hy sinh quân mạnh nhất, hoặc hủy mọi lá khác trên tay (ít nhất 1 lá).
- **Chỉ số.** Từ giá 5, tổng công thủ ít nhất bằng 1,5 lần giá.
- **Hiệu ứng cực mạnh** (`fxValue` từ 5) chỉ có ở lá từ giá 5.
- **Bốc bài.** Đầu lượt có 3 lá mới, người đi lấy 2, lá còn lại bị hủy. Đối thủ có 3 lá mới khác ở lượt của mình.
- **Tàu mẹ** có 40 máu. Tay vẫn tối đa 4 lá.
- **Độc nhất.** Giữ nguyên bộ chống trùng; chữ ký của lá gồm cả giá phải trả. Lá ghép không qua bộ này.

## Các cách đã cân nhắc

| Cách | Lá giá 5+ mỗi trận | Trận xong trong 6 lượt |
|---|---|---|
| Luật cũ | 6,6 | 38% |
| Năng lượng tăng chậm hơn | 5,9 | 38% |
| Lá lớn đợi thêm 1 lượt | 6,2 | 25% |
| Trả giá đắt | 3,4 | 37% |
| **Trả giá đắt và 40 máu (đã chọn)** | 4,6 | 17% |

Đo lại sau khi làm xong (máy cấp Phi công): 4,7 lá và 17%.

## Ghi chú khi làm

- Trả giá là bắt buộc nên không được bù điểm chỉ số. Bản thử có bù điểm khiến lá lớn ra bàn 6,0 lần mỗi trận. Chỉ lá mang hiệu ứng cực mạnh mới được bù, nếu không các hiệu ứng này gần như không thể xuất hiện.
- Khi hy sinh, chỗ trên bàn được giữ cho quân mới (`g.keep`), để drone sinh ra lúc quân bị hy sinh nổ không chiếm mất.
