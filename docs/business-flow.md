# Luồng nghiệp vụ BlogApp

Người đọc đăng nhập để xem bài và bình luận. Một người dùng có thể viết bài, bình luận trên bài của người khác và xóa nội dung do mình tạo. Dùng hai tài khoản thử A và B để phân biệt quyền sở hữu với quyền đăng nhập.

~~~mermaid
sequenceDiagram
    actor A as Người dùng
    participant UI as React
    participant GW as Gateway
    participant U as UserAuth
    participant P as PostService
    participant C as CommentService
    A->>UI: Đăng nhập
    UI->>GW: POST /api/auth/login
    GW->>U: Xác minh tài khoản
    U-->>GW: JWT và username
    GW-->>UI: 200
    UI->>GW: Tạo bài với Bearer JWT
    GW->>P: createPost
    P-->>GW: 201 và id bài
    GW-->>UI: PostDTO
    UI->>GW: Bình luận với postId
    GW->>C: addComment
    C-->>GW: 201 và id bình luận
    GW-->>UI: CommentDTO
~~~

## Ranh giới xử lý

Trên dev, trình duyệt gọi cùng origin `https://blogapp-dev.todicode.tech`. Cloudflare chuyển tiếp qua ALB và Traefik. Frontend phục vụ giao diện, đường `/api` đi tới Gateway. Khi chạy [Compose](../compose.yaml), bắt đầu tại `http://localhost:3000`. Dùng [hợp đồng API](api.md) cho cả hai môi trường.

| Tình huống | Trạng thái cần kiểm | Cách tiếp tục |
|---|---|---|
| Tạo bài thành công, thêm bình luận lỗi | Tìm bài theo id đã trả về | Thử lại phần bình luận sau khi kiểm danh sách hiện có |
| Mất phản hồi khi ghi | Kiểm tra bản ghi theo tài khoản, nội dung thử và thời điểm | Tránh gửi lại POST mù vì có thể tạo bản ghi trùng |
| B xóa nội dung của A | Mong đợi 403 và dữ liệu vẫn còn | A đọc lại rồi dọn bình luận trước bài |
| Phiên hết hạn | API yêu cầu đăng nhập trả 401 | Đăng nhập lại, kiểm trạng thái trước khi lặp thao tác ghi |

Các service ghi độc lập. Xem [ERD](database.md) khi điều tra lệch dữ liệu và [xác thực](authentication.md) khi điều tra quyền.
