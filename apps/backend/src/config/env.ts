const required = (key: string): string => {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env variable: ${key}`);
  return val;
};

const integer = (key: string, fallback: number, minimum = 1): number => {
  const value = Number.parseInt(process.env[key] ?? String(fallback), 10);
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${key} must be an integer greater than or equal to ${minimum}`);
  }
  return value;
};

export const config = {
  port: integer('PORT', 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isDev: process.env.NODE_ENV !== 'production',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',

  db: {
    url: required('DATABASE_URL'),
  },

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },

  bcrypt: {
    rounds: integer('BCRYPT_ROUNDS', 12, 10),
  },

  minio: {
    endpoint: process.env.MINIO_ENDPOINT ?? 'minio',
    port: integer('MINIO_PORT', 9000),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
    bucket: process.env.MINIO_BUCKET ?? 'avatars',
    publicUrl: (process.env.MINIO_PUBLIC_URL ?? 'http://localhost:9000').replace(/\/$/, ''),
  },
};
