import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import streamifier from "streamifier";

export interface CloudinaryAssetMetadata {
  publicId?: string;
  secureUrl?: string;
  resourceType?: string;
  format?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
  raw?: Record<string, unknown>;
}

@Injectable()
export class CloudinaryService {
  constructor(private readonly configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get("CLOUDINARY_NAME"),
      api_key: this.configService.get("CLOUDINARY_API_KEY"),
      api_secret: this.configService.get("CLOUDINARY_API_SECRET"),
    });
  }

  isConfigured() {
    return Boolean(
      this.configService.get("CLOUDINARY_NAME") &&
      this.configService.get("CLOUDINARY_API_KEY") &&
      this.configService.get("CLOUDINARY_API_SECRET"),
    );
  }

  async uploadBuffer(
    buffer: Buffer,
    options: { folder: string; resourceType: "image" | "video" | "auto" },
  ): Promise<CloudinaryAssetMetadata> {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: options.folder,
          resource_type: options.resourceType,
        },
        (error, uploadResult) => {
          if (error) return reject(error);
          if (!uploadResult)
            return reject(new Error("Cloudinary result empty"));
          resolve(uploadResult);
        },
      );

      streamifier.createReadStream(buffer).pipe(uploadStream);
    });

    return this.mapResult(result);
  }

  async uploadRemoteUrl(
    url: string,
    options: { folder: string; resourceType: "image" | "video" | "auto" },
  ): Promise<CloudinaryAssetMetadata> {
    const result = await cloudinary.uploader.upload(url, {
      folder: options.folder,
      resource_type: options.resourceType,
    });

    return this.mapResult(result);
  }

  private mapResult(result: UploadApiResponse): CloudinaryAssetMetadata {
    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
      duration:
        typeof result.duration === "number"
          ? Math.round(result.duration)
          : undefined,
      width: result.width,
      height: result.height,
      raw: result as unknown as Record<string, unknown>,
    };
  }
}
