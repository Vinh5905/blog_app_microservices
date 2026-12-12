# BlogApp — Bàn giao dev ngày 12/12/2026

**Mốc đã đối chiếu:** source [PR #21](https://github.com/Vinh5905/blog_app_microservices/pull/21) `e947c8b`, infra [PR #16](https://github.com/Vinh5905/blog-infra/pull/16) `a4fdff3`, GitOps [PR #51](https://github.com/Vinh5905/blog-gitops/pull/51) `bbad434`. Đây là ba lịch sử Git độc lập. Dùng [CHANGELOG](CHANGELOG.md) để tra từng lần kiểm chứng.

## 1. Từ source tới dev

| Mốc | Đã xác nhận | Cách kiểm tra lại |
|---|---|---|
| Local | Năm module runtime, MySQL, frontend cùng origin /api. Frontend dùng Vite. Đợt verify ghi nhận 44 Java test, 2 frontend test và 52 policy test. | [Backend](BACKEND-TESTING-PLAN.md), [frontend](../blog-client/README.md) và scripts/verify.sh |
| CI | [Run 48857934698](https://github.com/Vinh5905/blog_app_microservices/actions/runs/48857934698) thành công 18/18 job, gồm Gitleaks, Sonar bốn Java service, Trivy source/image, publish app, migration và tạo PR dev. | [Workflow](../.github/workflows/backend-ci.yml) và [Trivy](TRIVY-PRODUCTION-CI.md) |
| Phát hành | Năm image app và ba Flyway được ghim digest. Job migration chạy trước workload dev. | [Release values](https://github.com/Vinh5905/blog-gitops/blob/main/environments/dev/release-values.yaml) |
| Chuyển traffic | Green của bốn Java service đạt Analysis và smoke. Lỗi thử trên PostService đã chặn promote, sau đó revert qua Git. | [Analysis](https://github.com/Vinh5905/blog-gitops/blob/main/docs/bluegreen-analysis.md) |
| Observability | JVM và HTTP metrics, Java Agent, Alloy, Loki, Tempo. Đã kiểm log ↔ trace và Slack FIRING/RESOLVED khi mất scrape. | [Monitoring](https://github.com/Vinh5905/blog-gitops/blob/main/docs/monitoring-dev.md) |
| Tải và capacity | Gateway 1–2 replica, CPU 60% theo request. k6 ghi 0 HTTP lỗi trong 24.257 request khi promote. Bài worker riêng tăng 2 → 3 rồi giảm về 2. | [Gateway](https://github.com/Vinh5905/blog-gitops/blob/main/docs/gateway-hpa-bluegreen.md) · [Worker](https://github.com/Vinh5905/blog-gitops/blob/main/docs/cluster-autoscaler.md) |

### Quy ước runtime cần giữ

- Trình duyệt dùng cùng origin qua /api. Gateway định tuyến tới ba backend bằng DNS và biến môi trường. Eureka và Spring Cloud Config đã được gỡ.
- Không nhận danh tính tác giả từ payload. Backend dùng JWT đã xác thực và kiểm quyền sở hữu khi xóa.
- Ba database logic dùng chung RDS MySQL trên dev. Pool tối đa 5, minimum idle 1 mỗi pod backend. Tính cả hai màu khi thay đổi replica. Xem [sự cố ngân sách kết nối](https://github.com/Vinh5905/blog-gitops/blob/main/docs/troubleshooting/43-mysql-connection-budget-bluegreen.md).
- Chạy scripts/verify.sh khi thay đổi source hoặc cấu hình. Khi thay runtime, kiểm Docker Compose, health và smoke local theo [hướng dẫn](../AGENTS.md).

## 2. Kiểm tra sau release

Từ repo nguồn trên Git Bash, chạy khi dev đang bật. Script tạo hai tài khoản thử và dọn bài viết, bình luận. Chỉ dùng endpoint dev được phép.

~~~bash
(
  unset MSYS_NO_PATHCONV MSYS2_ARG_CONV_EXCL
  BLOG_URL=https://dev.blogapp.todicode.tech bash scripts/smoke-test.sh
)
~~~

Lần sau scale-in đạt exit 0, gồm JWT sai trả 401 và kiểm tra chủ sở hữu trả 403. Đây là smoke của active. Muốn xác nhận Green phải kiểm tra selector và endpoint của preview. Xem [troubleshooting](https://github.com/Vinh5905/blog-gitops/blob/main/docs/troubleshooting/README.md).

## 3. Ưu tiên tiếp theo

1. **Khôi phục dev.** Theo [kế hoạch infra](https://github.com/Vinh5905/blog-infra/blob/main/docs/04-nghiem-thu-va-van-hanh.md), kiểm tra RDS ở đích riêng, đối chiếu lịch sử Flyway, dữ liệu và luồng nghiệp vụ trên bản thử. Không dùng URL dev đang hoạt động làm bằng chứng cho bản restore. Kiểm riêng etcd, state và khóa giải mã. Ghi RPO/RTO thực đo.
2. **Chất lượng release.** Rà lại hai finding npm mức moderate đã ghi nhận trong lần verify gần nhất. Xem xét quét sớm cả ba image migration trên PR. Run thành công chưa chứng minh retry Cosign đã phải chạy trên GitHub.
3. **GitOps Automation.** Đối chiếu PR cập nhật digest với webhook, refresh và sync. Kiểm tra polling và self-heal. Giữ bước promote Green thủ công.
4. **Dashboard và Zero Trust.** Argo CD, Grafana và Rollouts dự kiến truy cập qua Access/Tunnel. Quyền quản trị tách khỏi JWT của người dùng BlogApp.
5. **Cloudflare Security.** Kiểm thử HTTPS cùng origin, JWT, ownership, đăng nhập và webhook sau khi bật proxy, WAF và rate limit. Nếu cần Turnstile, lập thay đổi riêng cho frontend và xác minh phía server.
6. **Nghiệm thu tổng hợp.** Đối chiếu tải, HPA, Pending, cấp worker và giảm tải với kết quả DR và kiểm tra bảo mật. Chưa nghiệm thu staging hoặc prod.

Thứ tự chính thức và trách nhiệm từng repo nằm trong [kế hoạch dev](https://github.com/Vinh5905/blog-infra/blob/main/docs/ke-hoach-hoan-thien-dev.md). Đây là công việc dự kiến, chưa có bằng chứng triển khai Cloudflare.

## 4. Bằng chứng cần lưu cho mỗi phase

Tùy phase, lưu các artifact sau:

- Source commit SHA.
- Tool/platform versions đã pin.
- Exact verification commands và kết quả.
- Test, coverage, lint và scan reports.
- Terraform plan đã review.
- Image digests, SBOM, provenance và signatures.
- GitOps promotion pull requests.
- Migration, load, rollback và restore reports.
- Dashboard và alert-rule exports.
- Bằng chứng alert firing/resolved.
- Số liệu deployment frequency, lead time, failure rate và recovery time.

Mỗi batch có ý nghĩa phải thêm một entry factual vào `docs/CHANGELOG.md`. Không đánh dấu test, deployment, môi trường hoặc acceptance criterion là hoàn thành nếu chưa có bằng chứng từ lần chạy thật.

## Phụ lục lịch sử ngày 20/09/2026

Các phase dưới đây giữ tiêu chí thiết kế và bài lab cũ để tra cứu. Dùng mục 1–3 ở trên khi lựa chọn việc tiếp theo.

### A. Nhánh học Kubernetes

Nhánh `feature/kubernetes-labs`, commit `fd9c0b5`, hiện chứa:

- Tài liệu Kubernetes Lab A đến Lab G.
- Bài Deployment và self-healing.
- ClusterIP Service và port-forward.
- Scale Deployment.
- Rollout lỗi và rollback.
- ConfigMap và Secret.
- PVC và persistent storage.

Các manifest này chủ yếu dùng Nginx để học Kubernetes, chưa phải deployment Kubernetes của BlogApp.

Trước khi merge nhánh:

1. Chạy và xác nhận Lab C đến Lab G trên cluster local đang dùng.
2. Ghi kết quả thật và các chỉnh sửa cần thiết vào tài liệu lab.
3. Chạy client-side validation cho mọi manifest được commit.
4. Ghi bằng chứng kiểm chứng vào `CHANGELOG.md`.
5. Chỉ merge vào `main` khi lệnh trong tài liệu khớp với hành vi quan sát được.

### B. Kế hoạch triển khai ban đầu

#### Phase 1 — Hoàn thiện application quality baseline

Đây là ưu tiên tại thời điểm lập kế hoạch. Không coi context-load tests hiện tại là đủ bằng chứng nghiệm thu.

#### Backend tests — hoàn thành 2026-09-20

- [x] Thêm unit test cho tạo post, tạo comment và kiểm tra ownership.
- [x] Test JWT hợp lệ, malformed và hết hạn.
- [x] Xác nhận lỗi xác thực trả 401 thay vì 500.
- [x] Xác nhận user không phải chủ sở hữu nhận 403 khi xóa post/comment của người khác.
- [x] Xác nhận trường tác giả do client gửi không thể ghi đè authenticated identity.
- [x] Test signup trùng username và trùng email.
- [x] Thêm integration test bằng Testcontainers với MySQL 8.4.
- [x] Test Flyway từ database trống.
- [x] Test nâng Flyway từ V1 lên latest và giữ dữ liệu.
- [x] Khóa HTTP contract cho ba business service và gateway route contract bằng WireMock.
- [x] Cấu hình Maven Failsafe cho `*IT`, Surefire cho `*Test` và JaCoCo gate.

#### Frontend tests và bảo trì

- Thêm component tests cho signup, login, tạo post, tạo comment và các control phụ thuộc quyền.
- Test việc frontend luôn gọi API qua same-origin `/api`.
- Bỏ `--passWithNoTests` sau khi đã có test thật.
- Sửa các ESLint warnings và tách lint thành lệnh có thể làm CI fail.
- Lập PR riêng để chuyển khỏi Create React App đã ngừng duy trì.
- Rà soát từng audit finding; không chạy mù quáng `npm audit fix --force`.

#### Runtime và observability cleanup

- Chuyển Spring Security sang DSL không deprecated.
- Thêm `micrometer-registry-prometheus` cho gateway.
- Chỉ expose `health`, `info` và `prometheus` trên management port nội bộ.
- Không đưa Actuator management endpoints ra public ingress.
- Pin JDK 17 trong CI dù máy phát triển có Java mới hơn.

#### Lệnh nghiệm thu Phase 1

```bash
./scripts/verify.sh
docker compose up --build -d
docker compose ps
./scripts/smoke-test.sh
```

Chạy thêm negative-path tests cho malformed JWT và hành vi xóa chéo giữa hai user. Ghi exact commands và kết quả vào `CHANGELOG.md`.

#### Phase 2 — Hoàn tất Kubernetes labs và làm BlogApp local capstone

Sau khi xác minh và merge các lab hiện tại, triển khai chính BlogApp lên Kubernetes local.

Capstone tối thiểu phải có:

- Deployment cho năm runtime module.
- ClusterIP Service cho các ứng dụng nội bộ.
- Một public entry point duy nhất, vẫn giữ `/api` đi qua gateway.
- ConfigMap cho cấu hình thường.
- Secret cho JWT và database credentials; chỉ commit ví dụ an toàn.
- Startup, readiness và liveness probes.
- CPU/memory requests và limits.
- Non-root security context, tắt privilege escalation.
- MySQL có PVC chỉ dành cho môi trường học local.
- Chiến lược migration không giả định MySQL production chạy trong Kubernetes.
- Smoke test qua public origin duy nhất.
- Test restart pod để chứng minh Service DNS vẫn ổn định.
- Test thay ConfigMap để chứng minh rollout có kiểm soát.

Phase này phải chứng minh migration gate của kiến trúc mục 4.3: Eureka và Config Server vẫn tắt, restart backend không làm hỏng routing, và thay đổi cấu hình tạo rollout đúng dự kiến.

#### Phase 3 — Xây CI đầy đủ và trusted release artifacts

Tạo pull-request workflow với JDK 17 và Node version được pin.

Required PR checks:

- Maven `clean verify` độc lập cho bốn Java module.
- Frontend install, test, lint và production build.
- Testcontainers integration tests.
- JaCoCo coverage report.
- Gitleaks secret scanning.
- Trivy filesystem, dependency và config scanning.
- Manifest/Helm validation sau khi có chart.
- Một aggregate required check fail nếu job bắt buộc fail hoặc bị skip ngoài dự kiến.

Phải lưu bằng chứng:

- PR hợp lệ pass.
- Test cố tình làm lỗi chặn PR.
- Secret test bị phát hiện và chặn PR.
- CVE vượt policy chặn PR hoặc có exception ghi rõ owner, lý do và ngày hết hạn.

Trusted post-merge workflow phải:

1. Test lại merged commit.
2. Build năm image.
3. Scan image đã build.
4. Push GHCR với commit-SHA tag.
5. Lấy digest thật từ registry.
6. Tạo CycloneDX SBOM và provenance.
7. Ký digest bằng Cosign theo identity policy đã duyệt.
8. Sinh và validate release manifest.

Không promote `latest`, không rebuild giữa các môi trường, và không dùng tag ở nơi yêu cầu digest.

#### Phase 4 — Helm và GitOps dev

- Tạo một BlogApp chart dùng chung hoặc shared service subchart.
- Tạo values riêng cho dev, staging và prod.
- Pin image bằng digest.
- Thêm Services, probes, resources, security contexts, PDB và topology spread.
- Thêm default-deny NetworkPolicy cùng các rule allow cần thiết.
- Tách database migration thành Job có kiểm soát; tắt auto-migration ở runtime Kubernetes đích.
- Cấu hình SOPS với key riêng cho từng môi trường.
- Cài Argo CD và Argo Rollouts ở dev.
- Chứng minh commit đổi digest tạo đúng rollout.
- Chứng minh preview fail-closed khi thiếu metrics hoặc smoke test thất bại.

Trước khi tạo repository hạ tầng/GitOps, xác nhận ranh giới ba repository ở kiến trúc mục 5:

- Source repo: ứng dụng, tests và CI.
- Infrastructure repo: Terraform, Ansible, versions và runbooks.
- GitOps repo: platform, chart, environment config, releases, policies, dashboards và alerts.

#### Phase 5 — Provision AWS dev

Triển khai Terraform theo thứ tự:

1. Bootstrap S3 state, locking, encryption và CI trust.
2. VPC, subnets, routes, endpoints và security groups.
3. Control-plane EC2 cố định và worker ASG.
4. Internal Kubernetes API NLB.
5. Public ALB cùng DNS/TLS edge.
6. RDS MySQL và database networking.
7. Storage/backup buckets, KMS và workload identity foundations.
8. Worker lifecycle hooks và đường automation qua SSM.

Bằng chứng nghiệm thu gồm reviewed plan, apply output, state location, inventory và security-group checks. Không mở SSH hoặc Kubernetes API trực tiếp ra Internet.

#### Phase 6 — Bootstrap kubeadm và dev platform

Dùng Ansible cho:

- OS baseline và time synchronization.
- Kernel modules và sysctl.
- containerd với cgroup driver đúng.
- Pin version kubeadm, kubelet và kubectl.
- Bootstrap control plane và worker có tính idempotent.
- Calico, CoreDNS, metrics-server, AWS cloud-controller-manager và EBS CSI.
- Đường quản trị và phục hồi qua SSM.

Acceptance tests:

- Tất cả node dự kiến trở thành Ready.
- Cross-node networking và DNS hoạt động.
- NetworkPolicy deny/allow được chứng minh.
- PVC provisioning hoạt động.
- Chạy Ansible lần hai không gây thay đổi phá hủy cluster.
- Worker do ASG tạo tự join và trở thành Ready.
- Scale-in drain node trước termination và tôn trọng PDB.

#### Phase 7 — Observability dev

- Cài kube-prometheus-stack, Grafana, Loki, Tempo, Alloy, OTel Collector và external synthetic checks.
- Thêm ServiceMonitor cùng management Service riêng.
- Thêm OTel Java agent cho tracing, không tạo đường metrics trùng Micrometer.
- Xuất structured logs có service, environment, release, trace ID và span ID.
- Tạo dashboard cho service, ingress, JVM, database, Kubernetes, control plane, GitOps, release và telemetry.
- Tạo actionable alerts có owner, runbook và dashboard link.

Bằng chứng nghiệm thu:

- Theo một request từ gateway tới backend/JDBC trace.
- Từ trace mở được structured logs tương ứng.
- Hiển thị RPS, error rate, latency, JVM, DB pool và release marker.
- Lost scrape target và failed synthetic journey tạo alert.

#### Phase 8 — Staging tương đương prod

- Dùng ba Availability Zones và ba control-plane nodes.
- Promote đúng digest đã qua dev.
- Test expand/migrate/contract migration với dữ liệu đại diện.
- Chạy load profile ban đầu 10 → 30 → 50 RPS và lưu đầy đủ test context.
- Test blue-green preview, promotion, abort và Git revert.
- Test HPA → pending pod → Cluster Autoscaler → ASG → node join → pod Ready.
- Test max-capacity và bootstrap-failure paths.
- Dừng một worker và đo phục hồi bằng external synthetic check.
- Restore RDS snapshot/PITR vào database mới và kiểm tra dữ liệu ứng dụng.

Không gọi staging là production-like nếu topology và bằng chứng lỗi thực tế chưa đạt.

#### Phase 9 — Prod promotion và game day

- Chỉ promote digest đã vượt staging.
- Yêu cầu production GitOps review có audit.
- Chạy preview smoke và metric analysis trước promotion.
- Giữ ReplicaSet trước đủ lâu cho rollback đã đo.
- Revert desired state trong Git sau abort để Argo CD không đưa bản lỗi trở lại.
- Chứng minh credential dev không deploy được prod.
- Chạy controlled failure exercises cho bad release, lost worker, backup restore và alert delivery.
- Ghi RTO/RPO và SLO đo được; không báo mục tiêu thiết kế như kết quả đã đạt.
