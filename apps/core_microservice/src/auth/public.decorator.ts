import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'Public';

export const Public = () => SetMetadata('Public', true);