-- «فتح الدرج يدوياً» (sales.openDrawer في البرنامج الأساسي) بالصلاحية بس:
-- تتشال من قوالب الأدوار (المالك يديها للي يحتاجها)
UPDATE `role_templates`
   SET `permissions` = JSON_REMOVE(`permissions`, JSON_UNQUOTE(JSON_SEARCH(`permissions`, 'one', 'sales.openDrawer'))),
       `updatedAt` = CURRENT_TIMESTAMP(3)
 WHERE JSON_TYPE(`permissions`) = 'ARRAY'
   AND JSON_SEARCH(`permissions`, 'one', 'sales.openDrawer') IS NOT NULL;
