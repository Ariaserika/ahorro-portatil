// Configuración pública de Stellar testnet. Aquí no va ningún secreto.
export const STELLAR = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  contratoAhorro: "CC2DLAQV2JYH44TC2M6GHVPWK6JHLKTEREW2ND3UEKOO6D67UXB6IWGZ",
  tokenXlm: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  // Contratos publicados por smart-account-kit (OpenZeppelin, sin auditoría del SDK).
  cuentaWasmHash:
    "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1",
  verificadorWebauthn: "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F",
} as const;

// Tipo de cambio de demostración: 1 XLM de prueba equivale a S/ 1.
export const STROOPS_POR_CENTIMO = BigInt(100_000);
export const BLEND_POOL = "CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF";

// Parte de cada aporte que el contrato manda a Emergencia; el resto va a Futuro.
export const PORCENTAJE_EMERGENCIA = 30;
