import { registerAs } from '@nestjs/config';

function getMaxFileSize(){
    const maxFileSize = Number(process.env.MAX_FILE_SIZE);
    if(!Number.isFinite(maxFileSize) || maxFileSize <= 0){
        throw new Error("Max file size is not defined or is invalid");
    }

    return maxFileSize;
}

function getUploadPath(){
    const uploadPath = process.env.UPLOAD_PATH;
    if(!uploadPath || uploadPath.length === 0){
        throw new Error("Upload path is invalid or is empty");
    }

    return uploadPath;
}

export default registerAs('assets', () => ({
    maxFileSize: getMaxFileSize(),
    uploadPath: getUploadPath()
}));