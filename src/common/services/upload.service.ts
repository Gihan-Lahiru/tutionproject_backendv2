import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { v4 as uuid } from 'uuid';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class UploadService {
  private logger = new Logger(UploadService.name);
  private s3Client: S3Client | null = null;
  private useS3 = false;
  private bucketName = '';
  private useSupabase = false;
  private supabaseUrl = '';
  private supabaseKey = '';
  private supabaseBucket = '';

  constructor() {
    // Check for Supabase Storage first (preferred)
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
    const supabaseBucket = process.env.SUPABASE_STORAGE_BUCKET || 'tuition-uploads';

    if (supabaseUrl && supabaseKey) {
      this.useSupabase = true;
      this.supabaseUrl = supabaseUrl;
      this.supabaseKey = supabaseKey;
      this.supabaseBucket = supabaseBucket;
      this.logger.log(`Supabase Storage initialized. Bucket: ${supabaseBucket}, URL: ${supabaseUrl}`);
      return;
    }

    // Fall back to DigitalOcean Spaces
    const endpoint = process.env.DO_SPACES_ENDPOINT;
    const key = process.env.DO_SPACES_KEY;
    const secret = process.env.DO_SPACES_SECRET;
    const bucket = process.env.DO_SPACES_BUCKET;
    const region = process.env.DO_SPACES_REGION || 'us-east-1';

    if (endpoint && key && secret && bucket) {
      try {
        this.s3Client = new S3Client({
          endpoint,
          region,
          credentials: {
            accessKeyId: key,
            secretAccessKey: secret,
          },
        });
        this.useS3 = true;
        this.bucketName = bucket;
        this.logger.log(`DigitalOcean Spaces storage initialized. Bucket: ${bucket}, Endpoint: ${endpoint}`);
      } catch (err) {
        this.logger.error(`Failed to initialize DigitalOcean Spaces client: ${err.message}. Falling back to local storage.`);
      }
    } else {
      this.logger.log('No cloud storage configured. Using local disk storage.');
    }
  }

  async uploadFile(file: any, folder: string) {
    // file: { originalname, buffer, mimetype }
    const extMatch = (file.originalname || '').match(/\.([a-z0-9]+)$/i);
    const ext = extMatch ? `.${extMatch[1]}` : '';
    const filename = `${uuid()}${ext}`;
    const originalName = String(file.originalname || filename).trim();
    const relativePath = `${folder}/${filename}`.replace(/\/+/g, '/');

    // Try Supabase Storage first
    if (this.useSupabase) {
      try {
        const uploadUrl = `${this.supabaseUrl}/storage/v1/object/${this.supabaseBucket}/${relativePath}`;
        
        const response = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.supabaseKey}`,
            'Content-Type': file.mimetype || 'application/octet-stream',
          },
          body: file.buffer,
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Supabase upload failed: ${response.status} ${errorText}`);
        }

        const publicUrl = `${this.supabaseUrl}/storage/v1/object/public/${this.supabaseBucket}/${relativePath}`;
        
        this.logger.log(`File uploaded successfully to Supabase Storage: ${publicUrl}`);
        return { secure_url: publicUrl, public_id: relativePath, original_name: originalName };
      } catch (err) {
        this.logger.error(`Supabase Storage upload failed: ${err.message}. Trying fallback...`);
      }
    }

    // Try DigitalOcean Spaces
    if (this.useS3 && this.s3Client) {
      try {
        const command = new PutObjectCommand({
          Bucket: this.bucketName,
          Key: relativePath,
          Body: file.buffer,
          ContentType: file.mimetype || 'application/octet-stream',
          ACL: 'public-read',
        });

        await this.s3Client.send(command);

        const endpointUrl = new URL(process.env.DO_SPACES_ENDPOINT);
        const secure_url = `https://${this.bucketName}.${endpointUrl.hostname}/${relativePath}`;

        this.logger.log(`File uploaded successfully to DigitalOcean Spaces: ${secure_url}`);
        return { secure_url, public_id: relativePath, original_name: originalName };
      } catch (err) {
        this.logger.error(`DigitalOcean Spaces upload failed: ${err.message}. Trying local storage fallback...`);
      }
    }

    // Local storage fallback
    const uploadsRoot = join(process.cwd(), 'uploads');
    const targetFolder = join(uploadsRoot, folder);
    await fs.mkdir(targetFolder, { recursive: true });

    const absolutePath = join(uploadsRoot, relativePath);
    await fs.writeFile(absolutePath, file.buffer);

    const host = process.env.APP_HOST || `http://localhost:5000`;
    const secure_url = `${host}/uploads/${relativePath}`;

    this.logger.log(`File uploaded locally: ${secure_url}`);
    return { secure_url, public_id: relativePath, original_name: originalName };
  }

  async deleteFile(publicId: string) {
    // Try Supabase Storage first
    if (this.useSupabase && !publicId.startsWith('local:')) {
      try {
        const deleteUrl = `${this.supabaseUrl}/storage/v1/object/${this.supabaseBucket}/${publicId}`;
        
        const response = await fetch(deleteUrl, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${this.supabaseKey}`,
          },
        });

        if (response.ok) {
          this.logger.log(`Deleted file from Supabase Storage: ${publicId}`);
          return { result: 'deleted' };
        }
      } catch (err) {
        this.logger.warn(`Failed to delete from Supabase Storage: ${publicId}: ${err.message}`);
      }
    }

    // Try DigitalOcean Spaces
    if (this.useS3 && this.s3Client && !publicId.startsWith('local:')) {
      try {
        const command = new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: publicId,
        });
        await this.s3Client.send(command);
        this.logger.log(`Deleted file from DigitalOcean Spaces: ${publicId}`);
        return { result: 'deleted' };
      } catch (err) {
        this.logger.warn(`Failed to delete from DigitalOcean Spaces: ${publicId}: ${err.message}`);
        // Fall through to try deleting locally if needed
      }
    }

    // Try local storage
    try {
      const uploadsRoot = join(process.cwd(), 'uploads');
      const absolutePath = join(uploadsRoot, publicId.replace(/^local:/, ''));
      await fs.unlink(absolutePath);
      this.logger.log(`Deleted local file: ${publicId}`);
      return { result: 'deleted' };
    } catch (err) {
      this.logger.warn(`deleteFile failed for ${publicId}: ${err?.message || err}`);
      return { result: 'not_found' };
    }
  }
}

