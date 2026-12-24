# DemoShop ERD

Prisma 스키마(`prisma/schema.prisma`)와 일치하는 ERD입니다. 원본은 `PRD.md` 3장입니다.

```mermaid
erDiagram
    Categories ||--o{ Products : "분류"
    Customers ||--o{ Orders : "주문"
    Orders ||--|{ OrderDetails : "포함"
    Products ||--o{ OrderDetails : "판매"
    Customers ||--o{ CartItems : "담기"
    Products ||--o{ CartItems : "담김"

    Categories {
        int cateID PK
        string cateName UK
        string cateDesc
        int sortOrder
        datetime createdAt
        datetime updatedAt
    }
    Products {
        int prodID PK
        int cateID FK
        string prodName
        string prodDesc
        int prodPrice
        int stock
        string prodImage
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    Customers {
        int custID PK
        string custLoginId UK
        string custPwdHash
        string custName
        string custAddr
        datetime createdAt
        datetime updatedAt
    }
    Orders {
        int orderID PK
        int custID FK
        datetime orderDate
        int totalAmount
        string shipAddr
        string status
        datetime updatedAt
    }
    OrderDetails {
        int orderID PK, FK
        int prodID PK, FK
        string prodName
        int qty
        int price
    }
    CartItems {
        int custID PK, FK
        int prodID PK, FK
        int qty
        datetime createdAt
        datetime updatedAt
    }
    Employees {
        int empId PK
        string empLoginId UK
        string empPwdHash
        string empName
        string empTitle
        string role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
```
