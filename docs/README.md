# Tài liệu source BlogApp

[Nghiệp vụ](business-flow.md) · [API](api.md) · [ERD](database.md) · [JWT và quyền sở hữu](authentication.md) · [Chạy và debug local](local-development.md)

[CI phát hành](https://github.com/Vinh5905/blog_app_microservices/actions/runs/50770990759) → [PR ghim tám digest](https://github.com/Vinh5905/blog-gitops/pull/85) → [Kiểm tra preview và chuyển traffic](https://github.com/Vinh5905/blog-gitops/blob/main/docs/release-dev.md). Xem [nhật ký thay đổi](CHANGELOG.md) để đối chiếu kiểm thử Compose với bản dev.

| Nhu cầu | Tài liệu |
|---|---|
| Chạy local và kiểm tra giao diện | [Compose](../README.md) · [Vite và Nginx](../blog-client/README.md) |
| Kiểm tra phát hành và smoke dev | [Bàn giao](NEXT-STEPS.md) · [Lịch sử](CHANGELOG.md) |
| Đối chiếu pipeline | [Backend tests](BACKEND-TESTING-PLAN.md) · [Gitleaks](GITLEAKS-PRODUCTION-CI.md) · [Sonar](SONARQUBE-CLOUD-CI-DESIGN.md) · [Trivy](TRIVY-PRODUCTION-CI.md) · [Workflow](../.github/workflows/backend-ci.yml) |
| Phân biệt mục tiêu thiết kế với phần đã làm | [Kiến trúc ban đầu](Kien-truc-DevOps-BlogApp%20copy.md) · [Nghiệm thu dev](https://github.com/Vinh5905/blog-infra/blob/main/docs/final-acceptance-dev.md) |

Đối chiếu workflow và kết quả của đúng SHA khi báo cáo. Tên tài liệu có chữ production không xác nhận ứng dụng đã được triển khai production.
