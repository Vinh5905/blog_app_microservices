# AGENTS.md — blog_app_microservices

**Mốc đối chiếu 19/12/2026** · Source `1d2a953`, GitOps `ee24e97`, infra `de1460f`. Kiểm lại HEAD, môi trường và quyền trước thao tác. Giữ nguyên thay đổi chưa bàn giao. Dùng nhánh theo mục đích như `docs/...`, `feat/...`, `fix/...` hoặc `test/...`. Không đưa bí mật vào log, tài liệu hay ảnh demo.

[Nghiệp vụ](docs/business-flow.md) · [API](docs/api.md) · [ERD](docs/database.md) · [JWT và quyền sở hữu](docs/authentication.md) · [Chạy và debug local](docs/local-development.md)

Hướng dẫn bàn giao cho teammate và coding agent. Repo này sở hữu code ứng dụng, migration, kiểm thử, build và phát hành image. Chạy lệnh từ repo root, trừ khi ghi rõ module.

## Đọc trước

1. Đọc [bàn giao dev](docs/NEXT-STEPS.md) và [nhật ký](docs/CHANGELOG.md) để phân biệt kết quả đã xác minh với việc còn mở.
2. Luôn đọc lại mục 4, 6 và 17 trong [thiết kế DevOps](docs/Kien-truc-DevOps-BlogApp%20copy.md). Đọc toàn bộ thiết kế trước khi đổi kiến trúc. Mục 4 là audit ban đầu, cần đối chiếu code hiện tại.
3. Kiểm `git status --short --branch`, `git diff --stat` và `git diff --cached --stat`. Không ghi đè thay đổi của người khác. Khi checkout sạch, fetch origin rồi tạo nhánh theo mục đích từ origin/main.

## Giữ hợp đồng runtime

- Năm module gồm blog-client, api-gateway-server, userauthservice, postservice và commentservice. Dùng DNS và biến môi trường. Không đưa Eureka hay Spring Cloud Config trở lại nếu chưa ghi quyết định kiến trúc.
- [Compose](compose.yaml) công bố frontend ở http://localhost:3000. Trình duyệt gọi cùng origin qua /api. Không đưa endpoint nội bộ hoặc bí mật backend vào bundle React. Xem [frontend](blog-client/README.md).
- Xác định tác giả từ JWT đã xác thực. Khi chạm security hoặc controller, kiểm JWT sai trả 401 và xóa dữ liệu của người khác trả 403. Kiểm cả luồng hợp lệ.
- Dev có ba database logic trên cùng RDS MySQL. Flyway chạy qua ba migration image riêng. Khi đổi schema, kiểm upgrade từ bản hiện có, DB trống và khả năng cả Blue lẫn Green cùng chạy. Tính lại tổng pool nếu tăng replica backend.
- Image Java có OpenTelemetry Java Agent. GitOps cấu hình lúc chạy. Khi sửa logger, kiểm trace ID xuyên gateway và backend, tránh log token, mật khẩu hoặc nội dung nhạy cảm.
- Giữ secrets trong biến môi trường hoặc secret store. Chỉ commit tên biến và ví dụ an toàn. Không commit .env, credentials, target, node_modules, build, dist hoặc cache sinh ra.

## Kiểm thử bắt buộc khi thay source hoặc cấu hình

Cần JDK 17, Maven Wrapper của từng module, Node 22.12+ trong dòng 22, npm, Python 3 và Docker đang chạy cho Testcontainers. Kiểm [kế hoạch backend](docs/BACKEND-TESTING-PLAN.md). Mỗi service Java phải tự chạy được `./mvnw clean verify` trên máy sạch.

~~~bash
(
  set -eu
  unset MSYS_NO_PATHCONV MSYS2_ARG_CONV_EXCL
  java -version
  node --version
  docker info >/dev/null
  PYTHON=python3 bash scripts/verify.sh
)
~~~

Trong Git Bash Windows nếu Python 3 có tên python, dùng PYTHON=python sau khi kiểm version. Script kiểm policy, chạy clean verify độc lập cho bốn Java module và test/build frontend. Không bỏ gate để vượt lỗi môi trường.

Khi thay đổi runtime, chuẩn bị biến local theo Compose, build lại và chờ MySQL cùng năm module healthy trước khi smoke.

~~~bash
docker compose up --build -d
docker compose ps
~~~

~~~bash
BLOG_URL=http://localhost:3000 bash scripts/smoke-test.sh
~~~

Nếu chưa healthy, xem log service liên quan, che thông tin nhạy cảm. Không xóa volume để sửa lỗi khởi động. Smoke tạo hai tài khoản thử và dọn bài viết, bình luận. Chỉ đổi BLOG_URL sang dev khi đang thực hiện bài nghiệm thu được giao. Không dùng URL active để xác nhận preview.

## CI, phát hành và repo liên quan

- [Backend CI](.github/workflows/backend-ci.yml) phân loại thay đổi, kiểm frontend, backend, Gitleaks, Sonar và Trivy. Xem log của đúng commit để phân biệt chạy thật với skip tài liệu. Tra [Gitleaks](docs/GITLEAKS-PRODUCTION-CI.md), [Sonar](docs/SONARQUBE-CLOUD-CI-DESIGN.md) và [Trivy](docs/TRIVY-PRODUCTION-CI.md).
- Với thay đổi release trên main, kiểm cả Publish verified images, Publish Flyway migration images và Open dev GitOps PR. Khi gặp lỗi ký, phân biệt sự cố dịch vụ tạm thời với lỗi xác minh. Không vô hiệu hóa ký hoặc quét để phát hành.
- [blog-gitops](https://github.com/Vinh5905/blog-gitops) nhận digest, quản lý Helm, PreSync, Analysis, Rollouts, dashboard và HPA. Kiểm PR release khớp source SHA và đủ tám image trước khi kết luận. Main xanh chưa chứng minh Green đã nhận traffic.
- [blog-infra](https://github.com/Vinh5905/blog-infra) quản lý Terraform, Ansible, AWS, worker và bootstrap Argo CD. Nếu chỉ sửa app, không thay đổi hạ tầng để làm test xanh.

## Bàn giao phát hành

Frontend tại #23 dùng nguồn `1d2a953`. Bốn service Java và ba image Flyway tại mốc này giữ `e947c8b`. Đối chiếu từng digest với [release values](https://github.com/Vinh5905/blog-gitops/blob/main/environments/dev/release-values.yaml). Khi đổi controller, cập nhật docs/api.md và ca smoke tương ứng. Khi đổi migration, cập nhật ERD và kiểm tương thích hai revision.

Dùng [bước 11](https://github.com/Vinh5905/blog-infra/blob/main/docs/final-acceptance-dev.md) để ghi kết quả thực đo. Phân biệt chạy Compose local với demo dev tại `https://blogapp-dev.todicode.tech`. Không dùng user thật để tạo dữ liệu thử.

## Ghi nhật ký bàn giao

Với mỗi đợt thay đổi có ý nghĩa, bổ sung một mục ngắn vào docs/CHANGELOG.md theo mẫu dưới đây. Ghi chính xác lệnh đã chạy, kết quả và phần chưa kiểm. Không đánh dấu deployment, test hoặc tiêu chí nghiệm thu hoàn tất nếu chưa có bằng chứng.

~~~text
## YYYY-MM-DD — short title
- Changed: files/components and behavior.
- Verified: exact commands and outcome.
- Pending: only unfinished work or `none`.
~~~
