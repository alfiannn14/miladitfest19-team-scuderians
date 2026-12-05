import { Injectable } from '@nestjs/common';
import { UTApi, UTFile } from 'uploadthing/server';

@Injectable()
export class UploadthingService {
  private readonly utapi = new UTApi();

  /**
   * Mengunggah satu file buffer ke UploadThing (private).
   * Mengembalikan { key, url, name, size }.
   */
  async uploadFile(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<{ key: string; url: string; name: string; size: number }> {
    const file = new UTFile([buffer as unknown as Blob], fileName, {
      type: mimeType,
    });
    const result = await this.utapi.uploadFiles(file);

    // uploadFiles dengan satu file mengembalikan UploadFileResult tunggal
    const uploaded = Array.isArray(result) ? result[0] : result;

    return {
      key: uploaded.key,
      url: uploaded.url,
      name: uploaded.name,
      size: uploaded.size,
    };
  }

  /**
   * Menghapus sejumlah file dari UploadThing berdasarkan file key.
   * Digunakan untuk rollback jika pendaftaran gagal setelah file terunggah.
   */
  async deleteFiles(keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await this.utapi.deleteFiles(keys);
  }
}
