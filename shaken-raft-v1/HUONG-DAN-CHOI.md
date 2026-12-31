# Hướng dẫn chơi Chiếc Bè

Chiếc Bè là game cờ chiến thuật cho một người chơi với máy. Bàn cờ là một chiếc bè giữa biển. Mỗi nước đi làm bè nghiêng một chút, và khi nghiêng quá mức, mọi quân cờ cùng trượt.

## Mục tiêu

Bạn thắng khi Thuyền trưởng xanh của máy **bị ăn** hoặc **rơi xuống biển**. Bạn thua nếu điều đó xảy ra với Thuyền trưởng đỏ của mình.

## Bắt đầu ván

Bàn cờ có 7 hàng, 7 cột. Bạn cầm quân đỏ ở phía dưới và đi trước.

```
         1   2   3   4   5   6   7
Hàng 1   .   .   .   .   .   .   .
Hàng 2   V   Tr  V   TT  V   Tr  V    <- máy (xanh)
Hàng 3   .   .   .   .   .   .   .
Hàng 4   .   .   .   .   .   .   .
Hàng 5   .   .   .   .   .   .   .
Hàng 6   V   Tr  V   TT  V   Tr  V    <- bạn (đỏ)
Hàng 7   .   .   .   .   .   .   .

V = Vịt, Tr = Trâu, TT = Thuyền trưởng
```

## Các quân cờ

| Quân | Số quân mỗi bên | Cách đi | Trọng lượng |
|---|---|---|---|
| Thuyền trưởng | 1 | 1 ô theo mọi hướng, kể cả chéo | 2 |
| Trâu | 2 | 1 ô theo mọi hướng, kể cả chéo | 3 |
| Vịt | 4 | Đi thẳng 1 đến 3 ô, không đi chéo, không nhảy qua quân khác | 1 |

Số chấm vàng trên mỗi quân là trọng lượng của quân đó.

## Một lượt đi

1. Chạm vào một quân đỏ. Các ô đi được sẽ hiện dấu đỏ.
2. Chạm vào ô muốn đến. Nếu ô đó có quân xanh, bạn ăn quân đó.
3. Bè nghiêng theo nước đi của bạn. Nếu một phía đầy vạch, bè trượt.
4. Đến lượt máy.

Bạn không thể đi vào ô đang có quân của mình.

### Ý nghĩa các dấu trên bàn cờ

| Dấu | Ý nghĩa |
|---|---|
| Chấm đỏ | Ô đi được |
| Vòng đỏ | Ô có quân địch, đi vào là ăn |
| ≋ | Đi vào ô này, bè sẽ trượt |
| ✕ | Đi vào ô này, bạn thua ngay |
| Vạch vàng quanh bè | Mức nghiêng về phía đó |

## Bè nghiêng như thế nào

Đây là phần quan trọng nhất. Mỗi nước đi chỉ cần xem hai điều:

1. **Hướng đi:** đi về phía nào, phía đó được thêm vạch.
2. **Trọng lượng của quân:** đó là số vạch được thêm. Đi xa hay gần không quan trọng.

Ví dụ: Trâu đi lên thì phía trên thêm 3 vạch. Vịt sang phải 3 ô thì phía phải chỉ thêm 1 vạch.

**Đi chéo tính cho cả hai phía.** Trâu đi chéo lên phải thì phía trên thêm 3 và phía phải thêm 3.

**Hai phía đối diện trừ cho nhau.** Trên và dưới là một cặp, trái và phải là một cặp. Phía trên đang có 2 vạch mà Trâu đi xuống (3), thì phía trên về 0 và phía dưới có 1.

Nước đi của máy cũng làm bè nghiêng theo đúng cách này.

## Khi bè trượt

Khi một phía đủ vạch:

- Tất cả quân của cả hai bên trượt 1 ô về phía đó.
- Quân đang đứng ở mép phía đó rơi xuống biển và mất luôn.
- Cặp vừa đầy trở về 0. Cặp còn lại giữ nguyên số vạch.

Nếu cả hai cặp cùng đầy, bè trượt chéo.

### Biển mạnh dần

Càng về sau bè càng dễ trượt. Tính nước đi của cả hai bên:

| Nước thứ | Biển | Số vạch để bè trượt |
|---|---|---|
| 1 đến 8 | Biển êm | 5 |
| 9 đến 16 | Biển động | 4 |
| Từ 17 trở đi | Bão lớn | 3 |

## Ví dụ từng nước

Đầu ván, cần 5 vạch để bè trượt:

| Nước | Ai đi | Thay đổi | Trên/dưới | Trái/phải |
|---|---|---|---|---|
| 1 | Bạn: Trâu đi lên | lên 3 | trên 3 | 0 |
| 2 | Máy: Vịt đi xuống | xuống 1, trừ vào phía trên | trên 2 | 0 |
| 3 | Bạn: Thuyền trưởng đi chéo lên phải | lên 2, phải 2 | trên 4 | phải 2 |
| 4 | Máy: Trâu sang trái | trái 3, xóa 2 vạch phải, dư 1 | trên 4 | trái 1 |
| 5 | Bạn: Vịt đi lên | lên 1 | **trên 5, bè trượt lên** | trái 1 |

Sau nước 5, mọi quân trượt lên 1 ô. Cặp trên/dưới về 0, phía trái vẫn còn 1 vạch.

## Kết thúc ván

| Tình huống | Kết quả |
|---|---|
| Thuyền trưởng xanh bị ăn hoặc rơi xuống biển | Bạn thắng |
| Thuyền trưởng đỏ bị ăn hoặc rơi xuống biển | Máy thắng |
| Hai Thuyền trưởng cùng rơi một lúc | Bên vừa đi thua |
| 40 nước liền không có quân nào bị ăn hay bị rơi | Hòa |

## Các nút

- **Dễ, Vừa, Khó:** mức chơi của máy. Người mới nên bắt đầu ở mức Dễ.
- **Đi lại:** quay về trước nước đi gần nhất của bạn. Dùng được nhiều lần.
- **Ván mới:** chơi lại từ đầu.
- **Cài đặt:** bật hoặc tắt nhạc nền. Nhạc bật sẵn và bắt đầu từ lần chạm đầu tiên.

Trên máy tính, bạn có thể dùng phím mũi tên để di chuyển giữa các ô và phím Enter để chọn.

## Mẹo cho người mới

- **Giữ Thuyền trưởng xa mép.** Đứng ở mép có thể thua chỉ vì một lần trượt.
- **Tìm quân địch ở mép.** Dồn vạch về phía đó để hất chúng xuống biển mà không cần ăn.
- **Đi ngược hướng để giảm vạch** khi phía có quân của bạn sắp đầy.
- **Dùng Trâu khi muốn bè trượt, dùng Vịt khi muốn giữ bè yên.**
- **Cẩn thận lúc biển đổi mức.** Nếu một phía đang có 4 vạch khi mức trượt giảm từ 5 xuống 4, nước tiếp theo sẽ làm bè trượt, kể cả khi quân đi ngang. Phải đi ngược hướng để giảm vạch. Lúc giảm từ 4 xuống 3 cũng vậy.
- **Dấu ✕ chỉ báo thua ngay.** Nó không báo trước nước đáp trả của máy.

Trước mỗi nước đi, hãy tự hỏi: phía nào sắp đầy, và ai đang đứng ở mép phía đó?
