import prisma from "@/libs/prisma";
import { initSocket } from "@/libs/whatsapp";

async function seed() {
  await initSocket();
}

seed()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async () => {
    await prisma.$disconnect();
    process.exit(1);
  });
