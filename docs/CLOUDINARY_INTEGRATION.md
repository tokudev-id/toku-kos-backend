# Cloudinary Integration Guide

## Overview

This document shows how to integrate the reusable `FileUploadModule` (powered by Cloudinary CDN) into different features of TokuKosManagement.

## Current Usage

The FileUploadModule is currently used for:
1. **KTP/ID Document Upload** - Residents page (`POST /residents/:id/upload-ktp`)

## How to Add to New Features

### Step 1: Import FileUploadModule

Add the module to your feature module:

```typescript
import { FileUploadModule } from '../common/services/file-upload.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([...]),
    FileUploadModule,  // Add this
    // other imports...
  ],
  controllers: [...],
  providers: [...],
})
export class MyFeatureModule {}
```

### Step 2: Inject FileUploadService

In your service:

```typescript
import { FileUploadService } from '../common/services/file-upload.service';

@Injectable()
export class MyFeatureService {
  constructor(
    private fileUploadService: FileUploadService,
    // other dependencies...
  ) {}

  async uploadDocument(file: Express.Multer.File, docType: string): Promise<string> {
    const result = await this.fileUploadService.uploadFile(file, {
      folder: `toku-kos/${docType}`,
      resource_type: 'image',
      tags: [docType],
    });
    return result.url;
  }
}
```

### Step 3: Add Upload Endpoint

In your controller:

```typescript
import { FileInterceptor } from '@nestjs/platform-express';
import { UseInterceptors, UploadedFile } from '@nestjs/common';

@Post(':id/upload-document')
@UseInterceptors(FileInterceptor('file'))
@ApiOperation({ summary: 'Upload document' })
async uploadDocument(
  @Param('id') id: string,
  @UploadedFile() file: any,
  @Request() req: any,
): Promise<any> {
  return this.myFeatureService.uploadDocument(id, file, req.user.id);
}
```

### Step 4: Frontend Integration

In your frontend service:

```typescript
export const myService = {
  uploadDocument: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/my-feature/${id}/upload-document`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
```

## Recommended Folder Structure

Organize uploads by feature:

```
toku-kos/
├── residents/
│   └── ktp/                    # ID documents
├── properties/
│   └── photos/                 # Property images
├── maintenance/
│   ├── images/                 # Issue photos
│   └── solutions/              # Solution photos
├── payments/
│   └── proofs/                 # Payment receipts
└── documents/
    ├── contracts/              # Rental contracts
    ├── agreements/             # Agreements
    └── reports/                # Reports
```

## Example: Add Photo Upload to Properties

### 1. Backend Service

```typescript
async uploadPropertyPhoto(
  propertyId: string,
  file: Express.Multer.File,
  ownerId: string,
): Promise<Property> {
  const property = await this.findOne(propertyId, ownerId);
  
  const result = await this.fileUploadService.uploadFile(file, {
    folder: 'toku-kos/properties/photos',
    resource_type: 'image',
    public_id: `property-${propertyId}`,
    tags: ['property', propertyId],
  });
  
  property.photo_url = result.url;
  return this.propertiesRepository.save(property);
}
```

### 2. Backend Controller

```typescript
@Post(':id/photos')
@UseInterceptors(FileInterceptor('file'))
uploadPhoto(
  @Param('id') id: string,
  @UploadedFile() file: any,
  @Request() req: any,
) {
  return this.propertiesService.uploadPropertyPhoto(id, file, req.user.id);
}
```

### 3. Frontend Service

```typescript
export const propertyService = {
  uploadPhoto: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/properties/${id}/photos`, formData);
    return response.data;
  },
};
```

## File Size Limits

Default limits per Cloudinary plan:
- **Free**: Up to 5GB total storage
- **Pro**: Up to 50GB total storage

To enforce client-side limits, validate before sending:

```typescript
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

if (file.size > MAX_FILE_SIZE) {
  throw new Error('File is too large');
}
```

## Delete Old Files

When updating a file, delete the old one:

```typescript
async updatePropertyPhoto(
  propertyId: string,
  newFile: Express.Multer.File,
  ownerId: string,
): Promise<Property> {
  const property = await this.findOne(propertyId, ownerId);
  
  // Delete old file if exists
  if (property.photo_url) {
    try {
      const publicId = this.extractPublicId(property.photo_url);
      await this.fileUploadService.deleteFile(publicId);
    } catch (err) {
      console.warn('Failed to delete old file:', err);
    }
  }

  // Upload new file
  const result = await this.fileUploadService.uploadFile(newFile, {
    folder: 'toku-kos/properties/photos',
    resource_type: 'image',
    public_id: `property-${propertyId}`,
    tags: ['property', propertyId],
  });

  property.photo_url = result.url;
  return this.propertiesRepository.save(property);
}

private extractPublicId(url: string): string {
  // Extract public ID from Cloudinary URL
  // https://res.cloudinary.com/[name]/image/upload/[public_id]
  const parts = url.split('/');
  return parts[parts.length - 1].split('.')[0];
}
```

## Cloudinary URL Transformations

Cloudinary allows on-the-fly transformations via URL parameters:

```javascript
// Original URL
https://res.cloudinary.com/cloud-name/image/upload/toku-kos/residents/ktp/abc123.jpg

// Resized to 200x200
https://res.cloudinary.com/cloud-name/image/upload/w_200,h_200,c_fill/toku-kos/residents/ktp/abc123.jpg

// Cropped and rounded
https://res.cloudinary.com/cloud-name/image/upload/w_300,h_300,c_fill,r_30/toku-kos/residents/ktp/abc123.jpg

// Converted to WebP format
https://res.cloudinary.com/cloud-name/image/upload/f_webp/toku-kos/residents/ktp/abc123.jpg
```

## Monitoring and Analytics

In Cloudinary dashboard, you can:
1. View upload history and usage statistics
2. Manage stored files by folder
3. Set up webhooks for upload events
4. Configure optimization rules
5. Track bandwidth usage

## Troubleshooting

### Upload fails silently
- Check browser console for errors
- Verify Cloudinary credentials in `.env`
- Ensure file is not corrupt

### Slow uploads
- Use Cloudinary's upload queue (JavaScript SDK)
- Consider client-side compression before upload
- Check internet connection speed

### Can't delete old files
- Verify the public ID extraction is correct
- Check Cloudinary API permissions
- Ensure API secret is correctly configured

## Security Considerations

1. **Never commit credentials** to version control
2. **Use environment variables** for all API keys
3. **Validate file types** on the backend
4. **Implement rate limiting** on upload endpoints
5. **Use signed URLs** for sensitive uploads in production
6. **Set expiration** on generated URLs

## Next Steps

To add FileUploadModule to other features:
1. Choose the feature (e.g., Properties, Maintenance)
2. Decide on folder structure
3. Implement the 4 steps above
4. Update database schema if needed
5. Test upload and retrieval
6. Update documentation

For questions, refer to [FILE_UPLOAD_README.md](./FILE_UPLOAD_README.md)
