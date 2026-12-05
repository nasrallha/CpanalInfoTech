-- نشاط تأجير السيارات والمعدات + وحدات الإيجار (ساعة / يوم / أسبوع / شهر)

-- مدة الإيجار لقالب الوحدة: hour | day | week | month (فاضي = مش وحدة إيجار)
ALTER TABLE `unit_templates` ADD COLUMN `rentPeriod` VARCHAR(10) NULL;

INSERT IGNORE INTO `unit_templates` (`arName`, `enName`, `allowDecimals`, `isBase`, `rentPeriod`, `sortOrder`, `updatedAt`) VALUES
  ('ساعة', 'Hour', false, false, 'hour', 30, CURRENT_TIMESTAMP(3)),
  ('يوم', 'Day', false, false, 'day', 31, CURRENT_TIMESTAMP(3)),
  ('أسبوع', 'Week', false, false, 'week', 32, CURRENT_TIMESTAMP(3)),
  ('شهر', 'Month', false, false, 'month', 33, CURRENT_TIMESTAMP(3));

-- النشاط: شاشات التجزئة + وحدة تأجير السيارات (والمعدات بالكاشير العادي)
INSERT IGNORE INTO `activities` (`arName`, `enName`, `modules`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('تأجير السيارات والمعدات', 'Car & equipment rental', JSON_ARRAY('carRental'), true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));

INSERT IGNORE INTO `unit_template_activities` (`unitTemplateId`, `activityId`)
SELECT u.id, a.id
  FROM `unit_templates` u
  JOIN `activities` a ON a.arName = 'تأجير السيارات والمعدات'
 WHERE u.arName IN ('ساعة', 'يوم', 'أسبوع', 'شهر');
