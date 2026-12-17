# A Tài - landing page 3D

Trang bán bánh mì và xôi: 3D bằng three.js, đặt món qua Zalo, đếm khách bằng Cloudflare Durable Object.

## Đưa lên Cloudflare

Cần Node.js 22 trở lên.

```bash
npm install
npx wrangler login     # chỉ lần đầu
npm run deploy
```

Xong sẽ có địa chỉ `https://a-tai.<tài khoản>.workers.dev`. Bộ đếm được tạo tự động, không phải cài thêm gì và chạy được trên gói miễn phí.

Nếu nối GitHub trong bảng điều khiển Cloudflare (Workers & Pages > Create > Import a repository):
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Đừng kéo thả thư mục `dist` lên Pages: cách đó không có `worker/`, nên số khách sẽ không hiện.

## Chạy thử trên máy

```bash
npm run dev      # đủ cả bộ đếm, http://localhost:8787
npm run dev:ui   # chỉ giao diện, sửa là thấy ngay
```

## Thư mục

```
a-tai/
├── index.html            chữ trên trang: thực đơn, câu chuyện, địa chỉ
├── wrangler.jsonc        cấu hình Cloudflare, số khách khởi đầu
├── vite.config.js
├── worker/
│   └── index.js          API /api/visits và bộ đếm
├── public/               ảnh, icon, _headers (chép nguyên vào dist)
│   └── images/
└── src/
    ├── main.js
    ├── styles.css
    ├── ui/
    │   ├── order.js      phiếu đặt món, chép đơn sang Zalo
    │   ├── visits.js     hiện số khách
    │   └── hours.js      giờ mở bán
    └── scene/
        ├── stage.js      canvas, cuộn trang, chọn cảnh
        ├── food.js       chữ A TÀI nổi và ổ bánh mở ra
        ├── loaf.js       vỏ và ruột bánh
        ├── fillings.js   chả, chà bông, dưa leo, ngò, ớt
        ├── street.js     con đường và xe bánh mì trong câu chuyện
        ├── people.js     nhân vật
        ├── bake.js       gộp khối 3D cho nhẹ máy
        ├── letters.json  nét chữ A TÀI
        └── util.js
```

## Sửa nhanh

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Giá | `index.html`, các nút `class="burst"`: đổi cả `data-price` và chữ trong `<b>`. Đổi thêm thẻ `description` ở đầu file |
| Giữ hai chữ không rớt hàng | Viết `Sa&nbsp;Đéc` thay vì `Sa Đéc` |
| Câu chuyện | `index.html`, các khối `class="page"` (giữ đủ 6 khối để khớp cảnh 3D) |
| Số điện thoại, Zalo | `index.html`, tìm `0963730809` và `0963&nbsp;730&nbsp;809` |
| Giờ bán | `src/ui/hours.js`, câu ghi giờ và `openingHours` trong `index.html` |
| Số khách khởi đầu | `START_COUNT` trong `wrangler.jsonc` |

## Cách đếm khách

Số hiện ra = `START_COUNT` (1212) + số lượt ghé thật. Một người tải lại trang trong vòng 30 phút chỉ tính một lượt (nhờ một cookie tên `atai_ghe`). Trang tự cập nhật số mỗi phút.
