import axios from 'axios';
import Constants from 'expo-constants';
import { getApiErrorMessage } from './api-error';

/**
 * Cloudinary configuration.
 *
 * SECURITY (audit finding F2, 2026-12-06): uploads previously went to a
 * hardcoded Cloudinary account belonging to the original developer
 * (cloud name "ifezulike"). The cloud name and upload preset are now read
 * from build configuration only:
 *
 *   - EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME    (or app.json extra.cloudinaryCloudName)
 *   - EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET (or app.json extra.cloudinaryUploadPreset)
 *
 * There is deliberately NO default. Until Anthony's own Cloudinary account
 * is created and these values are set for the build, uploads fail with a
 * clear "not configured" error instead of silently sending user images —
 * including KYC identity documents — to a third party's account.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? extra.cloudinaryCloudName;
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? extra.cloudinaryUploadPreset;

const requireCloudinaryConfig = (): { cloudName: string; uploadPreset: string } => {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      'Image uploads are not configured: EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET must be set for this build.',
    );
  }
  return { cloudName: CLOUD_NAME, uploadPreset: UPLOAD_PRESET };
};

interface CloudinaryUploadResponse {
  public_id: string;
  secure_url: string;
  url: string;
  width: number;
  height: number;
  [key: string]: any;
}

/**
 * Upload an image to Cloudinary
 * @param imageUri - Local file URI (file://) from image picker
 * @param onProgress - Optional callback for upload progress
 * @returns secure_url of uploaded image
 */
export const uploadImageToCloudinary = async (imageUri: string, onProgress?: (progress: number) => void): Promise<string> => {
  try {
    if (!imageUri) {
      throw new Error('No image URI provided');
    }

    // Fail closed when the build has no Cloudinary account configured —
    // never fall back to anyone else's account.
    const { cloudName, uploadPreset } = requireCloudinaryConfig();

    console.log('🔧 Starting Cloudinary upload with URI:', imageUri);

    // Determine file type from URI
    const fileType = imageUri.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg';
    const fileName = imageUri.split('/').pop() || 'upload.jpg';

    // Create FormData - correct way for React Native
    const formData = new FormData();

    formData.append('file', {
      uri: imageUri,
      type: fileType,
      name: fileName,
    } as any);

    formData.append('upload_preset', uploadPreset);
    formData.append('cloud_name', cloudName);

    console.log('📤 FormData created, uploading to Cloudinary...');

    // Upload to Cloudinary
    const response = await axios.post<CloudinaryUploadResponse>(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
          console.log(`📊 Upload progress: ${progress}%`);
          onProgress(progress);
        }
      },
    });

    console.log('✅ Cloudinary response received:', {
      public_id: response.data.public_id,
      secure_url: response.data.secure_url?.substring(0, 50) + '...',
    });

    if (response.data.secure_url) {
      console.log('✅ Upload successful!');
      return response.data.secure_url;
    } else {
      throw new Error('No secure_url in response from Cloudinary');
    }
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error);

    // The reason, never the raw axios text (Anthony, 2026-12-25):
    // Cloudinary's own message when it sends one, else a plain reason.
    let errorMessage = 'The photo could not be uploaded. Please check your connection and try again.';

    if (axios.isAxiosError(error)) {
      console.error('❌ Axios error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      errorMessage = getApiErrorMessage(error, errorMessage);
    } else if (error instanceof Error) {
      errorMessage = getApiErrorMessage(error, errorMessage);
    }

    console.error('❌ Final error message:', errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Upload multiple images to Cloudinary
 * @param imageUris - Array of local file URIs
 * @param onProgress - Optional callback for overall progress
 * @returns Array of secure_urls
 */
export const uploadMultipleImagesToCloudinary = async (imageUris: string[], onProgress?: (current: number, total: number) => void): Promise<string[]> => {
  try {
    const uploadedUrls: string[] = [];

    for (let i = 0; i < imageUris.length; i++) {
      const url = await uploadImageToCloudinary(imageUris[i]);
      uploadedUrls.push(url);
      onProgress?.(i + 1, imageUris.length);
    }

    return uploadedUrls;
  } catch (error) {
    console.error('Multiple upload error:', error);
    throw error;
  }
};

export default {
  uploadImageToCloudinary,
  uploadMultipleImagesToCloudinary,
};
