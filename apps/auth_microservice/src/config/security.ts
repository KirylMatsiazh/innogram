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

export const clientUrl = {
    clientUrl: requireEnv("CLIENT_URL"),
    windowLimit: 15 * 60 * 1000,
    strictLimit: 10,
    generalLimit: 300
}
