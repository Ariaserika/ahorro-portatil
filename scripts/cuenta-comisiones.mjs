// Crea la cuenta de testnet que paga las comisiones y la guarda en .env.local.
import { appendFileSync, readFileSync } from "node:fs";
import { Keypair } from "@stellar/stellar-sdk";

if (readFileSync(".env.local", "utf8").includes("STELLAR_FEE_SECRET=")) {
  console.log("Ya existe STELLAR_FEE_SECRET en .env.local.");
  process.exit(0);
}
const llave = Keypair.random();
const respuesta = await fetch(
  `https://friendbot.stellar.org?addr=${llave.publicKey()}`,
);
if (!respuesta.ok) throw new Error(`Friendbot respondió ${respuesta.status}`);
appendFileSync(".env.local", `\nSTELLAR_FEE_SECRET=${llave.secret()}\n`);
console.log(`Cuenta creada y fondeada: ${llave.publicKey()}`);
