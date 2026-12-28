import {
    Injectable,
    Inject,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import type { ConfigType } from '@nestjs/config';
import { EntityManager, Repository } from 'typeorm';

import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink, access, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { fileTypeFromBuffer } from 'file-type';

import { Asset } from '../database/entities/asset.entity.js';
import assetsConfig from './assets.config.js';
import { User } from '../database/entities/user.entity.js';
import { constants, createReadStream, ReadStream } from 'node:fs';
import { PostAsset } from '../database/entities/post-asset.entity.js';

@Injectable()
export class AssetsService {
    constructor(
        @InjectRepository(Asset)
        private readonly assetRepository: Repository<Asset>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>,

        @InjectRepository(PostAsset)
        private readonly postAssetRepository: Repository<PostAsset>,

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
                await writeFile(filePath, file.buffer, { flag: 'wx' });

                const originalName = file.originalname.split(/[\\/]/).pop() || 'upload';

                const asset = this.assetRepository.create({
                    fileName: originalName.slice(0, 255),
                    filePath: generatedName,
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

    async openFile(id: string): Promise<{ stream: ReadStream; fileType: string }>{
        const asset = await this.assetRepository.findOneBy({id});
        if(!asset){
            throw new NotFoundException("Couldn't find an asset.");
        }

        const path = join(this.config.uploadPath, asset.filePath);

        try{
            await access(path, constants.F_OK);
        }
        catch{
            throw new NotFoundException("Couldn't find a file.");
        }

        return { stream: createReadStream(path), fileType: asset.fileType };
    }

    async removeFiles(storedNames: string[]): Promise<void>{
        await Promise.allSettled(storedNames.map(n => rm(join(this.config.uploadPath, n), { force: true })));
    }

    async deleteAsset(id: string, userId: string): Promise<{deleted: boolean}>{
        const asset = await this.assetRepository.findOne({ where: { id }, relations: { createdBy: true } });

        if(!asset){
            throw new NotFoundException("Asset not found.");
        }
        if(asset.createdBy.id !== userId){
            throw new ForbiddenException();
        }
        if(await this.postAssetRepository.existsBy({ asset: { id } })){
            throw new ConflictException();
        }

        //Remove the row, call removeFiles([asset.filePath]), and return { deleted: true }
        await this.assetRepository.delete(id);
        await this.removeFiles([asset.filePath]);

        return {
            deleted: true
        }
    }
}
