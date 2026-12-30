import { config } from "dotenv";
import { seedMuseAuthorsInDb } from "../src/lib/muse/repository";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const result = await seedMuseAuthorsInDb();
  console.log(
    `[muse-authors] Seed concluído: ${result.inserted} inserido(s), ${result.existing} já existente(s), total ${result.total} autor(es).`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[muse-authors] Erro ao rodar seed:", err);
  process.exit(1);
});
