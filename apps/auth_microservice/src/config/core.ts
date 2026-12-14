import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load the root .env file
const currentDir = dirname(fileURLToPath(import.meta.url));

config({
    path: resolve(currentDir, '../../../../.env')
});

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is not set`);
    }
    return value;
}

export const coreServiceConfig = {
    coreServiceUrl: requireEnv('CORE_SERVICE_URL').replace(/\/+$/, ''),
    internalKey: requireEnv('INTERNAL_API_KEY')
};