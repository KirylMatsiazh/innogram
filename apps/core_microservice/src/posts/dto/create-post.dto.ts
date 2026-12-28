import { IsString, IsNotEmpty, MaxLength, IsOptional, IsArray, ArrayMaxSize, ArrayUnique, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

const normalizeContent = ({ value }: { value: unknown }) => 
    typeof value === 'string' ? value.trim() : value;



export class CreatePostDto {
     @ApiProperty({
        description: 'Post content',
        example: 'My first post!',
    })
    @IsString()
    @Transform(normalizeContent)
    @IsNotEmpty()
    @MaxLength(2000)
    content: string;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @ArrayUnique()
    @IsUUID('4', { each: true })
    assetIds?: string[];

}