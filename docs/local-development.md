# Chạy và debug trên máy phát triển

Chạy Bash ở gốc repo với Docker Compose v2. Kiểm thử ngoài container cần JDK 17, Node 22.12+ dòng 22, npm, Python 3 và Docker cho Testcontainers.

~~~bash
docker compose version
test -e .env || cp .env.example .env
git check-ignore .env
~~~

Trước khi chạy tiếp, thay giá trị mẫu trong `.env` bằng dữ liệu riêng cho local. Cần MYSQL_ROOT_PASSWORD, USER_DB_PASSWORD, POST_DB_PASSWORD, COMMENT_DB_PASSWORD và JWT_SECRET. Giữ cùng secret JWT giữa các service. Nếu .env đã có, giữ nguyên và kiểm tra đủ tên biến. Không dùng thông tin dev.

~~~bash
docker compose config --quiet &&
docker compose up --build -d
docker compose ps
~~~

Chờ MySQL và năm module healthy. Mở [trang local](http://localhost:3000), kiểm Network của trình duyệt cho request `/api`. Smoke tạo hai tài khoản thử và dọn bài cùng bình luận. Chỉ chạy khi chấp nhận giữ các tài khoản này.

~~~bash
BLOG_URL=http://localhost:3000 bash scripts/smoke-test.sh
PYTHON=python3 bash scripts/verify.sh
~~~

## Khoanh vùng lỗi

| Triệu chứng | Kiểm tra |
|---|---|
| Trang trắng hoặc request nhầm host | Đọc Console và URL trong Network, so [frontend](../blog-client/README.md), build lại blog-client sau thay đổi |
| Gateway lỗi 5xx | So `docker compose ps` với tên service, xem `docker compose logs --tail=60 api-gateway-server postservice` cho request bài viết |
| Lỗi MySQL sau đổi .env | Volume cũ có thể giữ user ban đầu. Khôi phục cấu hình local phù hợp và kiểm migration, giữ volume để điều tra |
| 401 hoặc 403 | Theo [ma trận xác thực](authentication.md), đối chiếu người tạo và tài khoản hiện tại |
| Testcontainers không khởi động | Kiểm `docker info` và Docker context rồi chạy lại `(cd postservice && ./mvnw clean verify)` |

Để debug bằng IDE, chạy một test của module ở chế độ Debug, đặt breakpoint tại controller và phương thức service liên quan. Dùng dữ liệu giả. Xem trạng thái HTTP, ID và principal, tránh chụp secret. Dừng bằng `docker compose down` để giữ volume.
