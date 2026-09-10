import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(private readonly firebaseService: FirebaseService) {}

  async uploadFile(file: any, userId: string): Promise<{ url: string; filename: string }> {
    if (!file || !file.buffer) {
      throw new BadRequestException('No se proporcionó ningún archivo válido');
    }

    const storage = this.firebaseService.getStorage();
    if (storage) {
      try {
        const bucket = storage.bucket();
        const filename = `uploads/${userId}/${Date.now()}-${file.originalname || 'file.png'}`;
        const fileRef = bucket.file(filename);

        await fileRef.save(file.buffer, {
          contentType: file.mimetype || 'image/png',
          metadata: {
            metadata: {
              uploadedBy: userId,
            },
          },
        });

        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filename}`;
        return { url: publicUrl, filename };
      } catch (err) {
        this.logger.error(`Error al subir archivo a Firebase Storage: ${err.message}`);
      }
    }

    // Fallback local en Data URL (base64) para entornos de desarrollo sin credenciales de bucket
    const base64Url = `data:${file.mimetype || 'image/png'};base64,${file.buffer.toString('base64')}`;
    return { url: base64Url, filename: `${Date.now()}-${file.originalname || 'file.png'}` };
  }
}
