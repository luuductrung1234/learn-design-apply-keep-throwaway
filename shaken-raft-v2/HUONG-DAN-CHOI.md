# Hướng dẫn chơi Chiếc Bè

Chiếc Bè là game cờ chiến thuật. Bạn có thể đấu với máy, đấu hai người trên cùng một thiết bị, hoặc giải câu đố. Bàn cờ là một chiếc bè giữa biển. Mỗi nước đi làm bè nghiêng một chút, và khi nghiêng quá mức, mọi quân cờ cùng trượt.

## Mục tiêu

Bạn thắng khi Thuyền trưởng xanh của máy **bị ăn** hoặc **rơi xuống biển**. Bạn thua nếu điều đó xảy ra với Thuyền trưởng đỏ của mình.

## Chế độ chơi

| Chế độ | Cách chơi |
|---|---|
| Đấu máy | Bạn cầm quân đỏ, máy cầm quân xanh. Trước nước đi đầu tiên, bấm **Đổi sang quân xanh** nếu muốn đổi bên: máy cầm quân đỏ và đi trước, còn bàn cờ lật lại để quân xanh của bạn ở phía dưới. Có 6 mức độ khó. |
| Hai người | Hai người chơi chung một thiết bị và lần lượt đi. Quân đỏ đi trước. Quân xanh được vẽ quay ngược, để người ngồi đối diện nhìn đúng chiều. |
| Câu đố | Tìm cách để quân đỏ chắc chắn thắng trong 2 hoặc 3 nước. Mỗi ngày có một câu mới. |

Cả Đấu máy và Hai người có thể chơi trên bàn thường (7x7) hoặc bật [Đại Chiến](#đại-chiến) (9x9).

Trong hướng dẫn này, "bạn" là quân đỏ và "máy" là quân xanh (nếu bạn đổi bên thì màu ngược lại, còn "bạn" vẫn ở phía dưới). Khi chơi hai người, luật giống hệt cho cả hai bên.

### Sáu mức độ khó

| Mức | Máy chơi thế nào |
|---|---|
| Tập chơi | Chỉ nghĩ 1 nước và hay đi đại. Dành cho ván đầu tiên |
| Dễ | Nghĩ 1 nước |
| Vừa | Nghĩ 2 nước, thỉnh thoảng đi sai |
| Khó | Nghĩ 3 nước |
| Rất khó | Nghĩ 4 nước |
| Cao thủ | Nghĩ sâu nhất có thể trong khoảng một giây |

Mức "Khó" trong bản cũ mạnh bằng "Rất khó" bây giờ.

## Bắt đầu ván

Bàn cờ có 7 hàng, 7 cột. Quân của bạn luôn ở phía dưới, và quân đỏ đi trước.

Mặc định, thứ tự quân được xếp ngẫu nhiên mỗi ván, hai bên luôn giống nhau. Nếu tắt trong Cài đặt, quân luôn xếp như sau:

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
| Vạch được tô màu quanh bè | Mức nghiêng về phía đó |

## Bè nghiêng như thế nào

Đây là phần quan trọng nhất. Mỗi nước đi chỉ cần xem hai điều:

1. **Hướng đi:** đi về phía nào, phía đó được thêm vạch.
2. **Trọng lượng của quân:** đó là số vạch được thêm. Đi xa hay gần không quan trọng.

Ví dụ: Trâu đi lên thì phía trên thêm 3 vạch. Vịt sang phải 3 ô thì phía phải chỉ thêm 1 vạch.

**Đi chéo tính cho cả hai phía.** Trâu đi chéo lên phải thì phía trên thêm 3 và phía phải thêm 3.

**Hai phía đối diện trừ cho nhau.** Trên và dưới là một cặp, trái và phải là một cặp. Phía trên đang có 2 vạch mà Trâu đi xuống (3), thì phía trên về 0 và phía dưới có 1.

Nước đi của máy cũng làm bè nghiêng theo đúng cách này.

**Xem giải thích ngay trên bàn cờ.** Sau mỗi nước, số như **+3** hoặc **−1** hiện cạnh phía vừa thay đổi. Hai dòng phía trên bàn cờ ghi riêng nước gần nhất của từng bên, ví dụ: "Bạn: Trâu đi lên, trên +3".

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
| 17 đến 32 | Bão lớn | 3 |
| Từ 33 trở đi | Siêu bão | 2 |

Siêu bão có thể tắt trong Cài đặt. Khi đó, từ nước 17 trở đi luôn cần 3 vạch.

## Bè vỡ dần

Đây là một mục trong Cài đặt, bật sẵn. Càng về cuối ván, chỗ đứng càng ít.

1. **Từ nước 25, bè bắt đầu nứt.** Cứ 5 nước lại có thêm vài ô nứt: đợt đầu 2 ô, đợt sau 3 ô, rồi 4 ô, tăng dần.
2. **Ô nứt vỡ sau 5 nước.** Ô nứt có màu cam và vết nứt đen. Trong 5 nước đó, quân vẫn đi qua và đứng trên ô được.
3. **Khi vỡ, ô thành lỗ thủng.** Quân nào đang đứng trên đó rơi xuống biển, kể cả Thuyền trưởng và Cua.

**Ô nào dễ nứt?** Ô nứt được chọn ngẫu nhiên, nhưng mỗi lượt quân đi qua làm ô đó dễ nứt hơn. Ô có 4 lượt đi qua dễ nứt gấp 5 lần ô chưa ai đi qua. Đi vào, lướt qua hoặc trượt vào đều được tính. Vết xước trên mặt bè cho biết ô đã mòn nhiều hay ít. Chạm vào một ô trống để xem con số chính xác.

Dòng chữ đậm cạnh bàn cờ đếm ngược số nước còn lại trước khi vỡ.

Nếu bè vừa đến lúc trượt vừa đến lúc vỡ, bè trượt trước rồi mới vỡ.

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
| Bên đến lượt không còn nước nào để đi | Bên đó thua |

## Câu đố

- **Câu hôm nay:** mọi người chơi trong cùng ngày nhận cùng một câu. Giải liên tiếp nhiều ngày để tăng chuỗi.
- **Câu ngẫu nhiên:** luyện tập thêm, không tính vào chuỗi.
- **Gợi ý:** bấm lần đầu để xem nên đi quân nào, bấm lần nữa để xem ô đến.

Mỗi câu chỉ có một nước đầu đúng. Nếu đi sai, máy sẽ thoát được và bạn có thể thử lại. Có 100 câu, nên câu hôm nay sẽ lặp lại sau 100 ngày.

## Đại Chiến

Chế độ lớn hơn, nhiều quân hơn và không có may rủi. Chế độ này **tắt sẵn**: vào **Cài đặt**, bật **Đại Chiến**, rồi bắt đầu ván mới. Áp dụng cho Đấu máy và Hai người. Câu đố vẫn dùng bàn thường.

### Thế xếp quân

Bàn 9x9, mỗi bên 18 quân xếp hai hàng. Thế này cố định, hai bên đối xứng:

```
Hàng 8 (trước)   V   K   V   V   TT  V   V   K   V
Hàng 9 (sau)     R   HA  CK  Tr  V   Tr  CK  HA  R

TT = Thuyền trưởng, Tr = Trâu, V = Vịt, K = Khỉ, HA = Hải âu, CK = Cá kiếm, R = Rùa
```

### Bảy loại quân

| Quân | Số quân mỗi bên | Cách đi | Trọng lượng |
|---|---|---|---|
| Thuyền trưởng | 1 | 1 ô theo mọi hướng | 2 |
| Trâu | 2 | 1 ô. Đi chéo vào địch thì ăn. Đi thẳng vào địch thì **húc** | 3 |
| Vịt | 7 | Đi thẳng 1 đến 3 ô, không nhảy qua quân khác | 1 |
| Khỉ | 2 | Đi thẳng 1 ô, hoặc **nhảy** qua một quân đứng kề (ta hay địch), theo cả 8 hướng | 1 |
| Hải âu | 2 | Nhảy như quân mã. Bè nghiêng cả hai hướng | 1 |
| Cá kiếm | 2 | Đi chéo 1 đến 3 ô, không nhảy qua quân khác | 1 |
| Rùa | 2 | Đi thẳng 1 ô | 3 |

Giao diện La Mã gọi Khỉ là **Lính đổ bộ**, Hải âu là **Kỵ binh**, Cá kiếm là **Cung thủ**, Rùa là **Mai rùa**.

**Húc:** Trâu chiếm ô của quân địch, còn quân địch bị đẩy lùi một ô theo cùng hướng. Nếu nó đang ở mép, nó rơi xuống biển. Nếu sau lưng nó có quân khác thì không húc được. Ô có quân bị húc có vòng đứt nét.

**Rùa neo bè:** Rùa không bao giờ bị trượt. Quân cùng màu đứng sát cạnh Rùa (trên, dưới, trái, phải) cũng không trượt.

### Khai cuộc lặng sóng

21 nước đầu (tính cả hai bên) bè **không nghiêng**: đỏ đi 11 nước, xanh đi 10 nước. Dùng thời gian này để rút quân khỏi mép và giành thế. Vẫn ăn quân được, nhưng chưa húc được quân xuống biển. Dòng chữ cạnh bàn cờ đếm ngược số nước còn lại.

Xanh là bên làm bè nghiêng trước. Đây là phần bù cho việc đỏ đi trước.

### Sau khai cuộc

| Nước thứ, tính từ lúc hết khai cuộc | Số vạch để bè trượt |
|---|---|
| 1 đến 12 | 5 |
| 13 đến 48 | 4 |
| Từ 49 | 2 |

Bè không nứt. Các mục Xếp quân ngẫu nhiên, Siêu bão, Bè vỡ dần và các mod không áp dụng. Ván hòa nếu 50 nước liền không có quân nào bị ăn hay bị rơi.

## Cài đặt

**Giao diện:** chọn một trong bốn kiểu. Đổi là thấy ngay, kể cả khi đang chơi dở, và máy nhớ lựa chọn của bạn.

| Giao diện | Trông như thế nào |
|---|---|
| Mặc định | Biển nắng, hình màu trên đĩa đỏ và xanh |
| Sáng | Giấy dó, quân vẽ kiểu tranh khắc gỗ |
| Tối | Đêm trên biển, quân là đèn ống phát sáng |
| La Mã | Boong chiến thuyền La Mã cổ, quân là lính La Mã trên khiên tròn |

Giao diện La Mã đổi tên quân trên bàn cờ: Thuyền trưởng là **Đô đốc**, Trâu là **Lính khiên**, Vịt là **Lính thương**, Cua là **Tay chèo**. Luật đi và trọng lượng giữ nguyên.

**Nhạc nền:** bật sẵn và bắt đầu từ lần chạm đầu tiên. Tắt hay bật là có tác dụng ngay, không ảnh hưởng ván đang chơi.

**Đại Chiến:** tắt sẵn. Xem mục [Đại Chiến](#đại-chiến). Khi bật, ba mục dưới đây bị khóa.

**Luật:** cả ba mục dưới đây đều bật sẵn và có thể tắt. Nếu ván đang chơi dở, thay đổi áp dụng từ ván mới.

| Mục | Khi bật |
|---|---|
| Xếp quân ngẫu nhiên | Mỗi ván có thế khai cuộc khác nhau |
| Siêu bão | Từ nước 33, chỉ cần 2 vạch là bè trượt |
| Bè vỡ dần | Từ nước 25, các ô nứt rồi vỡ. Khi bật, ván cờ gần như không bao giờ hòa |

Câu đố luôn dùng luật cố định, không bị ảnh hưởng bởi các mục luật trong Cài đặt.

## Tự chỉnh luật (mod)

Kéo xuống dưới bàn cờ để chọn mod có sẵn hoặc tự tạo:

| Mod có sẵn | Khác biệt |
|---|---|
| Vịnh đá ngầm | Có 4 tảng đá trên bè |
| Bè thủng | Có 2 lỗ thủng ở hàng giữa |
| Cua bám bè | Mỗi bên có 2 Cua thay cho 2 Vịt |
| Hỗn loạn | Có cả ba thứ trên, và bè trượt sớm hơn |

Bạn tự chỉnh được:

- **Quân Cua:** đi ngang tối đa 3 ô, hoặc lên xuống 1 ô. Nặng 2 và không bao giờ bị trượt.
- **Vịt đi tối đa:** 2, 3 hoặc 4 ô.
- **Bè trượt lúc đầu ván:** khi đủ 4, 5 hoặc 6 vạch.
- **Bản đồ:** chạm vào ba hàng giữa để đặt đá ngầm hoặc lỗ thủng.

**Đá ngầm** chặn đường đi và giữ lại quân đang trượt. **Lỗ thủng** không ai đi qua được, và quân trượt vào sẽ rơi xuống biển.

Bấm **Chơi với luật này** để bắt đầu. Nếu Đại Chiến đang bật, nút này tắt nó đi. Bấm **Sao chép** để lấy mã mod gửi cho bạn bè. Người nhận dán mã vào cùng chỗ đó là chơi được đúng luật của bạn.

## Các nút

- **Tập chơi đến Cao thủ:** mức chơi của máy. Người mới nên bắt đầu ở mức Tập chơi.
- **Đi lại:** quay về trước nước đi gần nhất của bạn. Khi chơi hai người, mỗi lần bấm lùi một nước. Dùng được nhiều lần.
- **Ván mới:** chơi lại từ đầu.
- **Cài đặt:** đổi giao diện, bật hoặc tắt nhạc nền, Xếp quân ngẫu nhiên, Siêu bão và Bè vỡ dần.

Ván đang chơi được lưu trong trình duyệt, nên bạn có thể đóng trang rồi quay lại chơi tiếp.

Trên máy tính, bạn có thể dùng phím mũi tên để di chuyển giữa các ô và phím Enter để chọn.

## Mẹo cho người mới

- **Giữ Thuyền trưởng xa mép.** Đứng ở mép có thể thua chỉ vì một lần trượt.
- **Tìm quân địch ở mép.** Dồn vạch về phía đó để hất chúng xuống biển mà không cần ăn.
- **Đi ngược hướng để giảm vạch** khi phía có quân của bạn sắp đầy.
- **Dùng Trâu khi muốn bè trượt, dùng Vịt khi muốn giữ bè yên.**
- **Cẩn thận lúc biển đổi mức.** Nếu một phía đang có 4 vạch khi mức trượt giảm từ 5 xuống 4, nước tiếp theo sẽ làm bè trượt, kể cả khi quân đi ngang. Phải đi ngược hướng để giảm vạch. Những lần giảm sau cũng vậy.
- **Đừng để Thuyền trưởng đi mãi trên một lối.** Ô mòn dễ nứt, nên cuối ván hãy đưa Thuyền trưởng đến vùng ít vết xước.
- **Dùng ô nứt làm bẫy.** Đẩy hoặc dụ quân địch vào ô sắp vỡ, nhất là ngay trước lúc hết đếm ngược.
- **Dấu ✕ chỉ báo thua ngay.** Nó không báo trước nước đáp trả của máy.

Trước mỗi nước đi, hãy tự hỏi: phía nào sắp đầy, và ai đang đứng ở mép phía đó?
