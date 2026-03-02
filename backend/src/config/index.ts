import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "4000", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  databaseUrl: process.env.DATABASE_URL!,
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",

  // DecentralChain
  dccNodeUrl: process.env.DCC_NODE_URL || "http://localhost:6869",
  dccChainId: process.env.DCC_CHAIN_ID || "D",

  // Contract addresses
  tokenFactoryAddress: process.env.TOKEN_FACTORY_ADDRESS || "",
  bondingCurveAddress: process.env.BONDING_CURVE_ADDRESS || "",
  liquidityLockerAddress: process.env.LIQUIDITY_LOCKER_ADDRESS || "",

  // Admin
  adminSeed: process.env.ADMIN_SEED || "",

  // Uploads
  uploadDir: process.env.UPLOAD_DIR || "./uploads",
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880", 10),
} as const;
