# Hợp đồng HTTP của ứng dụng

Dùng đường dẫn tương đối từ origin của web. Gửi JSON với `Content-Type: application/json` cho các POST có body. Ngoài đăng ký và đăng nhập, client nên gửi `Authorization: Bearer <JWT>`. Bảng mô tả kết quả thành công của controller. Kiểm thử tự động trong [smoke test](../scripts/smoke-test.sh).

| Method | Đường dẫn | Body hoặc tham số | Kết quả |
|---|---|---|---|
| POST | `/api/auth/signup` | username, password, email | 201 UserDTO |
| POST | `/api/auth/login` | username, password | 200 token, username |
| GET | `/api/auth/user` | Danh tính phiên | 200 UserDTO |
| POST | `/api/auth/logout` | Không cần body | 204 |
| GET | `/api/post/getAllPosts` | Không tham số | 200 mảng PostDTO, giảm dần theo createdAt rồi id |
| GET | `/api/post/getPost/{postId}` | ID bài, cần JWT | 200 PostDTO, 401 nếu thiếu hoặc sai JWT, 404 RESOURCE_NOT_FOUND nếu không có bài |
| POST | `/api/post/createPost` | title, body | 201 PostDTO |
| DELETE | `/api/post/deletePost/{postId}` | ID bài của mình | 204 |
| GET | `/api/comment/getComments/{postId}` | ID bài | 200 mảng CommentDTO, mới trước |
| POST | `/api/comment/addComment` | postId, content | 201 CommentDTO |
| DELETE | `/api/comment/deleteComment/{commentId}` | ID bình luận của mình | 204 |

## Ví dụ ghi dữ liệu trên local

Gửi tới `/api/post/createPost` sau khi đăng nhập bằng tài khoản thử.

~~~json
{"title":"Bài kiểm thử","body":"Nội dung thử"}
~~~

Lấy `id` thực tế trong phản hồi thay cho số 42 khi gửi tới `/api/comment/addComment`. Nội dung bài trả về ở trường `content`.

~~~json
{"postId":42,"content":"Bình luận thử"}
~~~

Không gửi tác giả trong payload. Username dài 3–50 ký tự, mật khẩu 8–72, email đúng định dạng và tối đa 255. Title tối đa 255, body và content tối đa 10.000, các chuỗi bắt buộc không được để trắng. postId trong body phải dương.

## Đọc phản hồi

| Kiểu | Trường cần dùng trong giao diện |
|---|---|
| UserDTO | username, email |
| PostDTO | id, title, content, username, createdAt |
| CommentDTO | id, content, postId, username, createdAt |

Dùng `id` của CommentDTO để xóa bình luận. `postId` dùng để tải lại danh sách bình luận của bài tương ứng. Luôn đọc id từ phản hồi mới tạo vì các bảng cấp số độc lập.

## Phân loại lỗi

- 400 khi payload sai validation. Kiểm tra kiểu trường và độ dài.
- 401 khi sai thông tin đăng nhập hoặc thiếu JWT trên API được bảo vệ. 403 khi xóa nội dung của người khác.
- 409 khi trùng username hoặc email. Đổi dữ liệu thử. 204 không có JSON để parse.
- Nếu nhận HTML kèm `cf-mitigated: challenge`, kiểm tra rule Cloudflare và Ray ID trước khi quy lỗi cho controller.

Nguồn đối chiếu
- [AuthenticationController](../userauthservice/src/main/java/com/pnimac/auth/controller/AuthenticationController.java)
- [PostController](../postservice/src/main/java/com/pnimac/post/controller/PostController.java)
- [CommentController](../commentservice/src/main/java/com/pnimac/comment/controller/CommentController.java)
