import { BadRequestException, Controller, Delete, FileTypeValidator, Get, Param, ParseFilePipe, ParseUUIDPipe, Post, StreamableFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AssetsService } from './assets.service.js';
import { FilesInterceptor } from '@nestjs/platform-express';
import { assetsConstants } from './assets.constants.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/AuthUser.js';
import { Public } from '../auth/public.decorator.js';

@ApiTags('Assets')
@Controller('assets')
export class AssetsController {

    constructor(
        private readonly assetsService: AssetsService,
    ){}


    @Post()
    @UseInterceptors(FilesInterceptor('files', 10))
    postAsset(
        @UploadedFiles(
            new ParseFilePipe({
                validators: [
                    new FileTypeValidator({
                        fileType: assetsConstants.allowedFileTypes,
                        overrideMimeType: true,
                    }),
                ],
            }),
        )
        files: Express.Multer.File[],

        @CurrentUser() user: AuthUser,
    ){
        if (!files || files.length === 0) {
            throw new BadRequestException('At least one file must be uploaded');
        }

        return this.assetsService.postAsset(files, user.userId);
    }

    @Public()
    @Get(':id/file')
    async getFile(@Param('id', ParseUUIDPipe) id: string): Promise<StreamableFile> {

        const { stream, fileType } = await this.assetsService.openFile(id);

        return new StreamableFile(stream, { type: fileType });
    }

    @Delete(':id')
    async deleteFile(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthUser
    ): Promise<{deleted: boolean}>{
        return this.assetsService.deleteAsset(id, user.userId);
    }

}
