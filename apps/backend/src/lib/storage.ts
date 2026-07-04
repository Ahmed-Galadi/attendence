import { Client } from 'minio';
import { config } from '../config/env';
import { logger } from './logger';

export const minioClient = new Client({
  endPoint: config.minio.endpoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey,
});

/** Ensure the bucket exists with public read (idempotent; bucket also created by minio-init). */
export async function ensureBucket(): Promise<void> {
  const bucket = config.minio.bucket;
  try {
    const exists = await minioClient.bucketExists(bucket);
    if (!exists) {
      await minioClient.makeBucket(bucket);
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${bucket}/*`],
          },
        ],
      };
      await minioClient.setBucketPolicy(bucket, JSON.stringify(policy));
    }
  } catch (err) {
    logger.error(`MinIO ensureBucket failed: ${(err as Error).message}`);
  }
}

/** Upload an object and return its public URL. */
export async function uploadObject(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  await minioClient.putObject(config.minio.bucket, key, buffer, buffer.length, {
    'Content-Type': contentType,
  });
  return `${config.minio.publicUrl}/${config.minio.bucket}/${key}`;
}

/** Remove an object by its public URL (best-effort; ignores errors). */
export async function removeObjectByUrl(url: string | null): Promise<void> {
  if (!url) return;
  const prefix = `${config.minio.publicUrl}/${config.minio.bucket}/`;
  if (!url.startsWith(prefix)) return;
  const key = url.slice(prefix.length);
  try {
    await minioClient.removeObject(config.minio.bucket, key);
  } catch {
    /* best-effort cleanup */
  }
}
