# File Upload Module

## Overview

A reusable, production-ready file upload module that integrates with Cloudinary CDN for secure, scalable image storage.

## Setup

### 1. Environment Variables

Add the following to your `.env` file:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

To get these credentials:
1. Sign up for a free Cloudinary account at https://cloudinary.com
2. Go to Dashboard → Settings → API Keys
3. Copy your Cloud Name, API Key, and API Secret

### 2. Module Configuration

The module is already configured in the app validation schema in `app.module.ts`. If you need to add it to a new module:

```typescript
import { FileUploadModule } from '../common/services/file-upload.module';

@Module({
  imports: [FileUploadModule],
  // ...
})
export class MyModule {}
```

## Usage

### Inject FileUploadService

```typescript
import { FileUploadService } from '../common/services/file-upload.service';

@Injectable()
export class MyService {
  constructor(private fileUploadService: FileUploadService) {}

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const result = await this.fileUploadService.uploadFile(file, {
      folder: 'my-app/documents',
      resource_type: 'image',
      tags: ['document', 'important'],
    });
    return result.url;
  }
}
```

### Add File Upload Endpoint

```typescript
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

@Post('upload')
@UseInterceptors(FileInterceptor('file'))
@ApiOperation({ summary: 'Upload a file' })
async uploadFile(@UploadedFile() file: any): Promise<any> {
  return this.myService.uploadFile(file);
}
```

## API Reference

### `uploadFile(file, options): Promise<UploadResult>`

Uploads a file to Cloudinary.

**Parameters:**
- `file` (Express.Multer.File): The file to upload
- `options` (UploadOptions):
  - `folder` (string, required): Cloudinary folder path (e.g., 'my-app/avatars')
  - `resource_type` (string, optional): 'auto' | 'image' | 'video' | 'raw'. Default: 'auto'
  - `public_id` (string, optional): Custom public ID for the file
  - `tags` (string[], optional): Array of tags for organization

**Returns:**
```typescript
{
  url: string;           // Full CDN URL of the uploaded file
  publicId: string;      // Cloudinary public ID for the file
  folder: string;        // Folder path where the file was stored
}
```

### `deleteFile(publicId): Promise<void>`

Deletes a file from Cloudinary.

**Parameters:**
- `publicId` (string): The public ID of the file to delete

### `getFileInfo(publicId): Promise<any>`

Retrieves metadata about a file in Cloudinary.

**Parameters:**
- `publicId` (string): The public ID of the file

## Examples

### Example 1: User Avatar Upload

```typescript
@Post('avatar')
@UseInterceptors(FileInterceptor('file'))
async uploadAvatar(
  @UploadedFile() file: any,
  @Request() req: any,
): Promise<User> {
  const result = await this.fileUploadService.uploadFile(file, {
    folder: 'app/avatars',
    resource_type: 'image',
    public_id: `user-${req.user.id}`,
    tags: ['avatar', req.user.id],
  });
  
  const user = await this.userService.updateAvatar(req.user.id, result.url);
  return user;
}
```

### Example 2: Document Upload with Cleanup

```typescript
async updateDocument(
  documentId: string,
  newFile: Express.Multer.File,
  oldPublicId?: string,
): Promise<Document> {
  // Delete old file if exists
  if (oldPublicId) {
    await this.fileUploadService.deleteFile(oldPublicId);
  }

  // Upload new file
  const result = await this.fileUploadService.uploadFile(newFile, {
    folder: 'my-app/documents',
    tags: ['document', documentId],
  });

  // Update database with new URL
  return this.documentService.update(documentId, { fileUrl: result.url });
}
```

## Cloudinary Folder Structure

Files are organized in Cloudinary using folder paths:

```
toku-kos/
├── residents/
│   └── ktp/              # KTP/ID documents
├── payments/
│   └── proofs/           # Payment proof uploads
├── properties/
│   └── photos/           # Property images
└── maintenance/
    └── images/           # Maintenance report images
```

## Security Best Practices

1. **Never expose API Secret**: Only use API Secret on the backend
2. **Validate file types**: Check MIME types before uploading
3. **Use tags**: Organize files with meaningful tags for easier management
4. **Set expiry**: Consider setting expiration policies in Cloudinary dashboard
5. **Restrict resources**: Configure upload presets in Cloudinary for production

## Troubleshooting

### "CLOUDINARY credentials not set"
- Ensure `.env` file has all three variables
- Restart the application after updating `.env`

### "Upload failed: Invalid credentials"
- Verify credentials in Cloudinary dashboard
- Check for typos in `.env` file

### "File size too large"
- Cloudinary free plan has limits
- Consider upgrading plan or implementing client-side compression

## Performance Optimization

- Files are served from Cloudinary's global CDN (fast downloads)
- Transformations can be applied to URLs (resizing, cropping, format conversion)
- Consider enabling upload queue for bulk uploads

Example URL with transformations:
```
https://res.cloudinary.com/[cloud_name]/image/upload/w_200,h_200,c_fill/[public_id].jpg
```
