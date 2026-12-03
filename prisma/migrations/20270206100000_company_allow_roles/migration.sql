-- شاشة الأدوار عند مدير النظام: الشركة الجديدة من غيرها، والمالك يفتحها
ALTER TABLE `companies` ADD COLUMN `allowRoles` BOOLEAN NOT NULL DEFAULT false;

-- الشركات الموجودة: تفضل زي ما هي (الشاشة مفتوحة)
UPDATE `companies` SET `allowRoles` = true;
