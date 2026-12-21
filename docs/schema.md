# Database schema

```mermaid
erDiagram
  USERS ||--o{ FAVORITES : saves
  PROPERTIES ||--o{ FAVORITES : "is saved in"

  USERS {
    uuid id PK
    string email UK
    string password
    timestamp createdAt
    timestamp updatedAt
  }
  PROPERTIES {
    uuid id PK
    string title
    string location
    float price
    timestamp createdAt
    timestamp updatedAt
  }
  FAVORITES {
    uuid id PK
    uuid userId FK
    uuid propertyId FK
    string tag
    timestamp savedAt
  }
```

- One user has many favorites (1:N).
- One property appears in many favorites (1:N).
- `favorites` is the join table between users and properties (many-to-many), and `(userId, propertyId)` is unique, so a user cannot save the same property twice.
- Deleting a user or a property deletes its favorites (`ON DELETE CASCADE`).