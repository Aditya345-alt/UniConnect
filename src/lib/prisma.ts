import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prismaWeb: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prismaWeb ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaWeb = prisma;
}
