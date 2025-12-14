import { PrismaClient } from '@prisma/client';

const prismaClientSingleton = () => {
    return new PrismaClient();
};

declare global {
    var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

const db = globalThis.prismaGlobal ?? prismaClientSingleton();

if (!globalThis.prismaGlobal) {
    console.log('Initializing new Prisma Client instance');
} else {
    console.log('Using existing Prisma Client instance');
}

export { db };
export default db;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = db;

