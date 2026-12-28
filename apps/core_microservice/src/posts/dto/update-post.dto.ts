import { IsString, IsNotEmpty, MaxLength, IsOptional, IsArray, ArrayMaxSize, ArrayUnique, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

const normalizeContent = ({ value }: { value: unknown }) => 
    typeof value === 'string' ? value.trim() : value;


export class UpdatePostDto {
    @ApiPropertyOptional({
        description: 'Updated post content',
        example: 'Updated post content',
    })
    @IsString()
    @Transform(normalizeContent)
    @IsNotEmpty()
    @MaxLength(2000)
    @IsOptional()
    content: string;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @ArrayUnique()
    @IsUUID('4', { each: true })
    assetIds?: string[];
}