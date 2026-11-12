CREATE TABLE `shop_items` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(80) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `description` TEXT NOT NULL,
    `imageUrl` VARCHAR(2048) NULL,
    `pricePoints` INTEGER UNSIGNED NOT NULL,
    `requiredLevel` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shop_items_code_key` (`code`),
    INDEX `shop_items_isActive_requiredLevel_idx` (`isActive`, `requiredLevel`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
