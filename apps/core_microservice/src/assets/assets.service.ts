import {
    Injectable,
    Inject,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import type { ConfigType } from '@nestjs/config';
import { Repository } from 'typeorm';

import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import { fileTypeFromBuffer } from 'file-type';

import { Asset } from '../database/entities/asset.entity.js';
import assetsConfig from './assets.config.js';
import { User } from '../database/entities/user.entity.js';

@Injectable()
export class AssetsService {
    constructor(
        @InjectRepository(Asset)
        private readonly assetRepository: Repository<Asset>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>,

        @Inject(assetsConfig.KEY)
        private readonly config: ConfigType<typeof assetsConfig>,
    ) {}

    async postAsset(
        files: Express.Multer.File[],
        userId: string,
    ) {
        const uploadPath = this.config.uploadPath;

        await mkdir(uploadPath, { recursive: true });

        const writtenFiles: string[] = [];

        try {
            const assetsToSave: Asset[] = [];

            const user = await this.userRepository.findOneBy({ id: userId });
            if(!user){
                throw new NotFoundException('Current user not found.');
            }

            for (const file of files) {
                const detectedType = await fileTypeFromBuffer(file.buffer);

                if (!detectedType) {
                    throw new BadRequestException('Unable to identify uploaded file type');
                }


                const generatedName = `${randomUUID()}.${detectedType.ext}`;

                const filePath = join(uploadPath, generatedName);

                writtenFiles.push(filePath);

                await writeFile(filePath, file.buffer, {
                    flag: 'wx',
                });

                const originalName = file.originalname.split(/[\\/]/).pop() || 'upload';

                const asset = this.assetRepository.create({
                    fileName: originalName.slice(0, 255),
                    filePath,
                    fileType: detectedType.mime,
                    fileSize: file.size,
                    createdBy: { id: userId } as User,
                    updatedBy: { id: userId } as User,
                    updatedAt: new Date(),
                });

                assetsToSave.push(asset);
            }

            const savedAssets = await this.assetRepository.save(
                assetsToSave,
            );

            return savedAssets.map(({ id, fileName, fileType, fileSize }) => ({
                id,
                fileName,
                fileType,
                fileSize,
            }));

        } catch (error) {
            await Promise.allSettled(
                writtenFiles.map((path) => unlink(path)),
            );

            throw error;
        }
    }
}
