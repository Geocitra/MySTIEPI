import fs from 'node:fs/promises';
import path from 'node:path';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { ERROR_CODES } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';

export interface StoredObjectInfo {
  key: string;
  lastModifiedMs: number;
}

export interface StorageProvider {
  readonly kind: 'local' | 's3';
  putObject(key: string, buffer: Buffer, mimeType: string): Promise<void>;
  getObjectBuffer(key: string): Promise<{ buffer: Buffer; contentType?: string } | null>;
  deleteObject(key: string): Promise<void>;
  listObjects(prefix?: string): Promise<StoredObjectInfo[]>;
}

function normalizeObjectKey(key: string): string {
  const cleaned = key.replace(/^\/+/, '').replace(/\\/g, '/');
  if (!cleaned || cleaned.includes('..')) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Key objek storage tidak valid');
  }
  return cleaned;
}

export class LocalStorageProvider implements StorageProvider {
  readonly kind = 'local' as const;
  private readonly rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = path.resolve(rootDir ?? path.resolve(process.cwd(), 'storage'));
  }

  private resolveSafePath(key: string): string {
    const safeKey = normalizeObjectKey(key);
    const resolved = path.resolve(this.rootDir, safeKey);
    if (!resolved.startsWith(this.rootDir + path.sep) && resolved !== this.rootDir) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Path storage tidak diizinkan');
    }
    return resolved;
  }

  async putObject(key: string, buffer: Buffer): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
  }

  async getObjectBuffer(key: string): Promise<{ buffer: Buffer } | null> {
    const targetPath = this.resolveSafePath(key);
    try {
      const buffer = await fs.readFile(targetPath);
      return { buffer };
    } catch {
      return null;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    await fs.rm(targetPath, { force: true });
  }

  async listObjects(prefix = ''): Promise<StoredObjectInfo[]> {
    const safePrefix = prefix ? normalizeObjectKey(prefix) : '';
    const startDir = safePrefix ? this.resolveSafePath(safePrefix) : this.rootDir;
    const items: StoredObjectInfo[] = [];

    async function walk(dir: string, relBase: string): Promise<void> {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        const nextRel = relBase ? `${relBase}/${entry.name}` : entry.name;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(full, nextRel);
        } else if (entry.isFile()) {
          const stat = await fs.stat(full);
          items.push({ key: nextRel.replace(/\\/g, '/'), lastModifiedMs: stat.mtimeMs });
        }
      }
    }

    await walk(startDir, safePrefix);
    return items;
  }
}

export interface S3ProviderConfig {
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
}

export class S3StorageProvider implements StorageProvider {
  readonly kind = 's3' as const;
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(config: S3ProviderConfig, clientOverride?: S3Client) {
    this.bucket = config.bucket;
    this.client =
      clientOverride ??
      new S3Client({
        region: config.region,
        ...(config.endpoint ? { endpoint: config.endpoint } : {}),
        forcePathStyle: config.forcePathStyle,
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
      });
  }

  async putObject(key: string, buffer: Buffer, mimeType: string): Promise<void> {
    const safeKey = normalizeObjectKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
  }

  async getObjectBuffer(key: string): Promise<{ buffer: Buffer; contentType?: string } | null> {
    const safeKey = normalizeObjectKey(key);
    try {
      const output = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        })
      );
      if (!output.Body) return null;
      const bytes = await output.Body.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        contentType: output.ContentType ?? undefined,
      };
    } catch {
      return null;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const safeKey = normalizeObjectKey(key);
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      })
    );
  }

  async listObjects(prefix = ''): Promise<StoredObjectInfo[]> {
    const safePrefix = prefix ? normalizeObjectKey(prefix) : undefined;
    const results: StoredObjectInfo[] = [];
    let continuationToken: string | undefined;

    do {
      const output = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          ...(safePrefix ? { Prefix: safePrefix } : {}),
          ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
        })
      );
      for (const item of output.Contents ?? []) {
        if (item.Key) {
          results.push({
            key: item.Key,
            lastModifiedMs: item.LastModified ? item.LastModified.getTime() : 0,
          });
        }
      }
      continuationToken = output.IsTruncated ? output.NextContinuationToken : undefined;
    } while (continuationToken);

    return results;
  }
}

let cachedS3Provider: S3StorageProvider | null = null;

export function getStorageProvider(baseDir?: string): StorageProvider {
  if (!baseDir && env.STORAGE_PROVIDER === 's3') {
    if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
      throw new AppError(
        500,
        ERROR_CODES.INTERNAL_ERROR,
        'Konfigurasi S3 tidak lengkap (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY wajib diisi saat STORAGE_PROVIDER=s3)'
      );
    }
    if (!cachedS3Provider) {
      cachedS3Provider = new S3StorageProvider({
        bucket: env.S3_BUCKET,
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT,
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        forcePathStyle: env.S3_FORCE_PATH_STYLE,
      });
    }
    return cachedS3Provider;
  }

  return new LocalStorageProvider(baseDir);
}
