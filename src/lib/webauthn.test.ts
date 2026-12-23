import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { test } from "node:test";
import { b64u, verificarAsercion } from "./webauthn.ts";

const ORIGEN = "https://qolqe.example";
const RP_ID = "qolqe.example";
const RETO = b64u.encode(Buffer.from("reto-de-prueba-de-32-bytes-aaaaaaa"));

function claves() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const raw = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, "base64url"), Buffer.from(jwk.y!, "base64url")]);
  return { privateKey, raw };
}

function aserción(
  privateKey: KeyObject,
  o: { reto?: string; origen?: string; rpId?: string; banderas?: number; tipo?: string } = {},
) {
  const datos = Buffer.concat([
    createHash("sha256").update(o.rpId ?? RP_ID).digest(),
    Buffer.from([o.banderas ?? 0x05]), // UP + UV
    Buffer.from([0, 0, 0, 1]),
  ]);
  const cliente = Buffer.from(
    JSON.stringify({ type: o.tipo ?? "webauthn.get", challenge: o.reto ?? RETO, origin: o.origen ?? ORIGEN }),
  );
  const firma = sign("sha256", Buffer.concat([datos, createHash("sha256").update(cliente).digest()]), privateKey);
  return {
    authenticatorData: b64u.encode(datos),
    clientDataJSON: b64u.encode(cliente),
    signature: b64u.encode(firma),
  };
}

const verificar = (a: ReturnType<typeof aserción>, publicKey: Buffer) =>
  verificarAsercion({ asercion: a, publicKey, reto: RETO, origen: ORIGEN, rpId: RP_ID });

test("acepta una aserción válida", () => {
  const { privateKey, raw } = claves();
  assert.equal(verificar(aserción(privateKey), raw), true);
});

test("rechaza la firma de otra clave", () => {
  const a = claves();
  const b = claves();
  assert.equal(verificar(aserción(a.privateKey), b.raw), false);
});

test("rechaza un reto distinto (repetición de otra sesión)", () => {
  const { privateKey, raw } = claves();
  const otro = b64u.encode(Buffer.from("otro-reto-otro-reto-otro-reto-123"));
  assert.equal(verificar(aserción(privateKey, { reto: otro }), raw), false);
});

test("rechaza otro origen o dominio (phishing)", () => {
  const { privateKey, raw } = claves();
  assert.equal(verificar(aserción(privateKey, { origen: "https://qolqe.evil" }), raw), false);
  assert.equal(verificar(aserción(privateKey, { rpId: "qolqe.evil" }), raw), false);
});

test("exige presencia y verificación del usuario", () => {
  const { privateKey, raw } = claves();
  assert.equal(verificar(aserción(privateKey, { banderas: 0x01 }), raw), false); // sin UV
  assert.equal(verificar(aserción(privateKey, { banderas: 0x04 }), raw), false); // sin UP
});

test("rechaza un tipo de operación que no es de inicio de sesión", () => {
  const { privateKey, raw } = claves();
  assert.equal(verificar(aserción(privateKey, { tipo: "webauthn.create" }), raw), false);
});

test("rechaza datos alterados y claves mal formadas", () => {
  const { privateKey, raw } = claves();
  const a = aserción(privateKey);
  const datos = b64u.decode(a.authenticatorData);
  datos[36] ^= 1;
  assert.equal(verificar({ ...a, authenticatorData: b64u.encode(datos) }, raw), false);
  assert.equal(verificar(a, raw.subarray(0, 64)), false);
  assert.equal(verificar({ ...a, signature: "AAAA" }, raw), false);
});
