SELECT (SELECT COUNT(*) FROM Products) AS products,
       (SELECT COUNT(*) FROM Customers) AS customers,
       (SELECT COUNT(*) FROM Orders) AS orders,
       (SELECT COUNT(*) FROM Employees) AS employees;
SELECT c.cateName, COUNT(*) AS products, SUM(p.stock=0) AS soldOut
FROM Products p JOIN Categories c USING (cateID) GROUP BY c.cateID;
SELECT status, COUNT(*) AS orders FROM Orders GROUP BY status;
SELECT role, COUNT(*) AS employees FROM Employees GROUP BY role;
SELECT COUNT(*) AS wrongTotals FROM Orders o
WHERE totalAmount <> (SELECT COALESCE(SUM(qty*price),0) FROM OrderDetails d WHERE d.orderID=o.orderID);
SELECT COUNT(*) AS nonBcrypt12 FROM (
 SELECT custPwdHash AS h FROM Customers UNION ALL SELECT empPwdHash FROM Employees
) WHERE h NOT LIKE '$2b$12$%' OR LENGTH(h)<>60;
PRAGMA foreign_key_check;
