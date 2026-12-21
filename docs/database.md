# Schema MySQL và quan hệ dữ liệu

Ba database logic dùng chung máy chủ MySQL trên dev. Tên dưới đây theo [Compose](../compose.yaml). Mỗi service sở hữu migration và lịch sử Flyway của mình.

~~~mermaid
erDiagram
    USER ||--o{ USER_ROLE : user_id
    ROLE ||--o{ USER_ROLE : role_id
    USER ||..o{ POST : username
    USER ||..o{ COMMENT : username
    POST ||..o{ COMMENT : post_id
    USER {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password
        boolean enabled
    }
    ROLE {
        bigint id PK
        varchar rolename UK
    }
    USER_ROLE {
        bigint user_id PK,FK
        bigint role_id PK,FK
    }
    POST {
        bigint id PK
        varchar title
        text content
        varchar username
        timestamp created_at
    }
    COMMENT {
        bigint id PK
        bigint post_id
        text content
        varchar username
        timestamp created_at
    }
~~~

| Database | Nguồn schema | Ràng buộc đáng chú ý |
|---|---|---|
| userdb | [User V1 và V2](../userauthservice/src/main/resources/db/migration/user) | V1 tạo ADMIN và USER, cặp user_id và role_id là khóa chính. V2 thêm unique cho email |
| postdb | [Post V1](../postservice/src/main/resources/db/migration/post) | title tối đa 255, content là TEXT |
| commentdb | [Comment V1](../commentservice/src/main/resources/db/migration/comment) | post_id bắt buộc, không có FK sang postdb |

Nét đứt biểu diễn liên kết nghiệp vụ. Xóa user hoặc role có cascade tới user_role. Không suy ra cascade khi xóa bài. Đổi username hoặc phục hồi riêng một database có thể làm lệch liên kết.

## Kiểm tra migration và phục hồi

1. Soát dữ liệu trùng trước khi thêm unique. Tạo migration phiên bản mới, giữ checksum của phiên bản đã chạy.
2. Chạy trên DB trống và bản sao schema trước đó. Đối chiếu `version`, `success`, `checksum` của `flyway_schema_history` ở từng database, kiểm Job PreSync trước cutover.
3. Thêm cột tương thích trước, chuyển code và dữ liệu rồi mới bỏ cột cũ khi Blue hết cần. Git revert không đảo DDL.
4. Sau phục hồi, kiểm tra số bản ghi liên kết bị thiếu trên bản sao cô lập bằng tài khoản đọc được hai schema. Ghi số lượng trước và sau, tránh xuất nội dung người dùng.

~~~sql
SELECT COUNT(*) AS missing_posts
FROM commentdb.comment AS c
LEFT JOIN postdb.post AS p ON p.id = c.post_id
WHERE p.id IS NULL;
~~~

Kết quả dương cần điều tra lịch sử xóa và mốc phục hồi trước khi sửa dữ liệu.

## Truy vấn trang đọc

Trang chi tiết tra cứu khóa chính `post.id`. Danh sách dùng `ORDER BY created_at DESC, id DESC` để ổn định thứ tự khi nhiều bài cùng giây. Client lấy tóm tắt từ `content`, lọc theo `username` và tải bình luận theo ID khi mở bài. ERD và phiên bản Flyway giữ nguyên.
