-- قوالب الوحدات: الشركة الجديدة بتاخد الوحدات الأساسية + وحدات نشاطها بس

CREATE TABLE `unit_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `arName` VARCHAR(100) NOT NULL,
    `enName` VARCHAR(100) NOT NULL,
    `allowDecimals` BOOLEAN NOT NULL DEFAULT true,
    `isBase` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `unit_templates_arName_key`(`arName`),
    UNIQUE INDEX `unit_templates_enName_key`(`enName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `unit_template_activities` (
    `unitTemplateId` INTEGER NOT NULL,
    `activityId` INTEGER NOT NULL,

    INDEX `unit_template_activities_activityId_idx`(`activityId`),
    PRIMARY KEY (`unitTemplateId`, `activityId`),
    CONSTRAINT `unit_template_activities_unitTemplateId_fkey` FOREIGN KEY (`unitTemplateId`) REFERENCES `unit_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `unit_template_activities_activityId_fkey` FOREIGN KEY (`activityId`) REFERENCES `activities`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- نفس وحدات البرنامج الأساسي (بنفس الأسماء وإعداد الكسور)
-- الأساسية لكل شركة: حبة وشدة وكرتونة
INSERT IGNORE INTO `unit_templates` (`arName`, `enName`, `allowDecimals`, `isBase`, `sortOrder`, `updatedAt`) VALUES
  ('حبة', 'Piece', false, true, 1, CURRENT_TIMESTAMP(3)),
  ('شدة', 'Pack', false, true, 2, CURRENT_TIMESTAMP(3)),
  ('كرتونة', 'Carton', true, true, 3, CURRENT_TIMESTAMP(3)),
  ('كيلو', 'Kilogram', true, false, 10, CURRENT_TIMESTAMP(3)),
  ('جرام', 'Gram', true, false, 11, CURRENT_TIMESTAMP(3)),
  ('لتر', 'Liter', true, false, 12, CURRENT_TIMESTAMP(3)),
  ('مللي', 'Milliliter', true, false, 13, CURRENT_TIMESTAMP(3)),
  ('متر', 'Meter', true, false, 14, CURRENT_TIMESTAMP(3)),
  ('متر مربع', 'Square meter', true, false, 15, CURRENT_TIMESTAMP(3)),
  ('قطعة', 'Item', false, false, 20, CURRENT_TIMESTAMP(3)),
  ('علبة', 'Box', false, false, 21, CURRENT_TIMESTAMP(3)),
  ('ربطة', 'Bunch', false, false, 22, CURRENT_TIMESTAMP(3)),
  ('دستة', 'Dozen', true, false, 23, CURRENT_TIMESTAMP(3));

-- وحدات الأنشطة الموجودة (بالاسم العربي للنشاط والوحدة)
INSERT IGNORE INTO `unit_template_activities` (`unitTemplateId`, `activityId`)
SELECT u.id, a.id
  FROM `unit_templates` u
  JOIN `activities` a ON (
       (a.arName = 'الخضار والفاكهة واللحوم والدواجن' AND u.arName IN ('كيلو', 'جرام', 'ربطة'))
    OR (a.arName = 'المخابز والحلويات' AND u.arName IN ('كيلو', 'جرام'))
    OR (a.arName = 'العطور والبخور والعطارة' AND u.arName IN ('كيلو', 'جرام', 'لتر', 'مللي'))
    OR (a.arName = 'الملابس والأحذية والأقمشة' AND u.arName IN ('متر'))
    OR (a.arName = 'السيراميك والرخام' AND u.arName IN ('متر مربع'))
    OR (a.arName = 'المقاولات' AND u.arName IN ('متر', 'متر مربع'))
  );
