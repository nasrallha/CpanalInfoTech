-- الاشتراك السنوي لكل فرع (للمتابعة والتحصيل، فاضي = غير محدد)
ALTER TABLE `companies` ADD COLUMN `branchFee` DECIMAL(12, 2) NULL;
