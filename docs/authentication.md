# Đăng nhập, JWT và quyền sở hữu

## Theo dấu một phiên

1. Khi đăng ký, UserAuth kiểm tra trùng username và email, mã hóa mật khẩu bằng PasswordEncoder trước khi lưu. Kiểm tra dữ liệu phản hồi qua UserDTO.
2. Khi đăng nhập, AuthenticationManager kiểm thông tin đăng nhập. UserAuth phát JWT ký HS256 với subject là username. [Compose](../compose.yaml) đặt JWT_EXPIRATION_SECONDS bằng 3600. Kiểm cấu hình từng môi trường trước khi suy ra thời hạn.
3. Client gửi Bearer token trong header. Theo dấu qua Gateway tới filter của service. Với UserAuth, JwtAuthenticationFilter nạp UserDetails, kiểm token rồi đặt Authentication vào SecurityContext. Post và Comment có JwtRequestFilter riêng.
4. Khi tạo, controller dùng `authentication.getName()` cho tác giả. Khi xóa, controller truyền tên này cùng id xuống service để kiểm quyền. Không dựa vào username do client gửi.
5. Logout trả 204. [AuthContext](../blog-client/src/context/AuthContext.jsx) lưu token ở `localStorage` với khóa `jwtToken` và xóa khóa này khi đăng xuất. Khi debug chỉ kiểm tra khóa còn tồn tại hay không, không sao chép giá trị. Controller không ghi danh sách thu hồi, vì vậy cần tính tới thời gian sống còn lại của token khi xử lý sự cố.

## Kiểm chứng bằng hai tài khoản local

| Ca thử | Kết quả mong đợi |
|---|---|
| A đăng nhập sai mật khẩu | 401 BAD_CREDENTIALS |
| GET danh sách bài thiếu token hoặc token hết hạn | 401 |
| A tạo bài, B bình luận | Tác giả lần lượt là A và B |
| B xóa bài của A, A xóa bình luận của B | 403, cả hai bản ghi còn nguyên |
| B xóa bình luận của B rồi A xóa bài của A | 204 mỗi lần |

Dùng [quy trình local](local-development.md). Với 401 đồng loạt, so phiên bản cấu hình JWT giữa các Pod, thời gian hệ thống và thời điểm rollout. Chỉ đối chiếu tên tham chiếu Secret và revision. Che Authorization, cookie và payload đăng nhập trong log. Cloudflare Access bảo vệ dashboard vận hành, JWT của BlogApp dùng cho [API nghiệp vụ](api.md).
