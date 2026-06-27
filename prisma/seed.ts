import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@kocabeyoglu.com";
  const password = process.env.ADMIN_PASSWORD ?? "kocabeyoglu123";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const hashed = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: { email, password: hashed, name: "Yönetici", role: "ADMIN" },
    });
    console.log(`Admin oluşturuldu: ${email}`);
  } else {
    console.log(`Admin zaten mevcut: ${email}`);
  }

  const cashAccounts = ["Nakit Kasa", "Banka"];
  for (const [index, name] of cashAccounts.entries()) {
    const found = await prisma.cashAccount.findFirst({ where: { name } });
    if (!found) {
      await prisma.cashAccount.create({
        data: { name, isDefault: index === 0, balance: 0 },
      });
    }
  }

  const walkIn = await prisma.contact.findFirst({ where: { name: "Perakende Müşteri" } });
  if (!walkIn) {
    await prisma.contact.create({
      data: { name: "Perakende Müşteri", type: "MUSTERI" },
    });
    console.log("Perakende Müşteri carisi oluşturuldu");
  }

  console.log("Seed tamamlandı.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
