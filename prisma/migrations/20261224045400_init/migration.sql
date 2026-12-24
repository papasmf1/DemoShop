-- CreateTable
CREATE TABLE "Categories" (
    "cateID" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cateName" TEXT NOT NULL,
    "cateDesc" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Products" (
    "prodID" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cateID" INTEGER NOT NULL,
    "prodName" TEXT NOT NULL,
    "prodDesc" TEXT NOT NULL DEFAULT '',
    "prodPrice" INTEGER NOT NULL CHECK ("prodPrice" BETWEEN 0 AND 100000000),
    "stock" INTEGER NOT NULL CHECK ("stock" BETWEEN 0 AND 99999) DEFAULT 0,
    "prodImage" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Products_cateID_fkey" FOREIGN KEY ("cateID") REFERENCES "Categories" ("cateID") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Customers" (
    "custID" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "custLoginId" TEXT NOT NULL,
    "custPwdHash" TEXT NOT NULL,
    "custName" TEXT NOT NULL,
    "custAddr" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Orders" (
    "orderID" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "custID" INTEGER NOT NULL,
    "orderDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalAmount" BIGINT NOT NULL CHECK ("totalAmount" >= 0),
    "shipAddr" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Orders_custID_fkey" FOREIGN KEY ("custID") REFERENCES "Customers" ("custID") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OrderDetails" (
    "orderID" INTEGER NOT NULL,
    "prodID" INTEGER NOT NULL,
    "prodName" TEXT NOT NULL,
    "qty" INTEGER NOT NULL CHECK ("qty" BETWEEN 1 AND 99),
    "price" INTEGER NOT NULL CHECK ("price" BETWEEN 0 AND 100000000),

    PRIMARY KEY ("orderID", "prodID"),
    CONSTRAINT "OrderDetails_orderID_fkey" FOREIGN KEY ("orderID") REFERENCES "Orders" ("orderID") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderDetails_prodID_fkey" FOREIGN KEY ("prodID") REFERENCES "Products" ("prodID") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CartItems" (
    "custID" INTEGER NOT NULL,
    "prodID" INTEGER NOT NULL,
    "qty" INTEGER NOT NULL CHECK ("qty" BETWEEN 1 AND 99) DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("custID", "prodID"),
    CONSTRAINT "CartItems_custID_fkey" FOREIGN KEY ("custID") REFERENCES "Customers" ("custID") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CartItems_prodID_fkey" FOREIGN KEY ("prodID") REFERENCES "Products" ("prodID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Employees" (
    "empId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "empLoginId" TEXT NOT NULL,
    "empPwdHash" TEXT NOT NULL,
    "empName" TEXT NOT NULL,
    "empTitle" TEXT,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Categories_cateName_key" ON "Categories"("cateName");

-- CreateIndex
CREATE INDEX "Products_cateID_isActive_idx" ON "Products"("cateID", "isActive");

-- CreateIndex
CREATE INDEX "Products_isActive_createdAt_idx" ON "Products"("isActive", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Customers_custLoginId_key" ON "Customers"("custLoginId");

-- CreateIndex
CREATE INDEX "Orders_custID_orderDate_idx" ON "Orders"("custID", "orderDate");

-- CreateIndex
CREATE INDEX "Orders_status_orderDate_idx" ON "Orders"("status", "orderDate");

-- CreateIndex
CREATE INDEX "OrderDetails_prodID_idx" ON "OrderDetails"("prodID");

-- CreateIndex
CREATE INDEX "CartItems_prodID_idx" ON "CartItems"("prodID");

-- CreateIndex
CREATE UNIQUE INDEX "Employees_empLoginId_key" ON "Employees"("empLoginId");
