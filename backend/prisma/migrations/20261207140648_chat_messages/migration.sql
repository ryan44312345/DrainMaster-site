-- CreateTable
CREATE TABLE `chat_messages` (
    `seq` INTEGER NOT NULL AUTO_INCREMENT,
    `groupId` CHAR(36) NULL,
    `authorId` CHAR(36) NOT NULL,
    `body` VARCHAR(2000) NOT NULL,
    `imageId` CHAR(36) NULL,
    `deleted` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `chat_messages_groupId_seq_idx`(`groupId`, `seq`),
    PRIMARY KEY (`seq`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_groupId_fkey` FOREIGN KEY (`groupId`) REFERENCES `community_groups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_imageId_fkey` FOREIGN KEY (`imageId`) REFERENCES `community_images`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
