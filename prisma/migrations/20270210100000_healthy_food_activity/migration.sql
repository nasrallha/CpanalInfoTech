-- نشاط الأكل الصحي والرجيم: شاشات المطعم (المنيو والتوصيل) + وحدة الباقات والاشتراكات والملف الصحي
INSERT IGNORE INTO `activities` (`arName`, `enName`, `modules`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('الأكل الصحي والرجيم', 'Healthy food & diet', JSON_ARRAY('restaurant', 'mealPlans'), true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));

-- الوحدات: نفس وحدات أنشطة المطعم
INSERT IGNORE INTO `unit_template_activities` (`unitTemplateId`, `activityId`)
SELECT uta.unitTemplateId, hf.id
  FROM `unit_template_activities` uta
  JOIN `activities` r ON r.id = uta.activityId
  JOIN `activities` hf ON hf.arName = 'الأكل الصحي والرجيم'
 WHERE r.id <> hf.id
   AND JSON_CONTAINS(r.modules, '"restaurant"');
