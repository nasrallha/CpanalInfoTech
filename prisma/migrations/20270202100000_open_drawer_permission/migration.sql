-- صلاحية «فتح الدرج» يدوي (sales.openDrawer في البرنامج الأساسي):
-- قوالب الأدوار اللي فيها الكاشير بتاخدها (عشان تطبيق القوالب مايشيلهاش من الشركات)
UPDATE `role_templates`
   SET `permissions` = JSON_ARRAY_APPEND(`permissions`, '$', 'sales.openDrawer'),
       `updatedAt` = CURRENT_TIMESTAMP(3)
 WHERE JSON_TYPE(`permissions`) = 'ARRAY'
   AND JSON_CONTAINS(`permissions`, '"sales.pos"')
   AND NOT JSON_CONTAINS(`permissions`, '"sales.openDrawer"');
