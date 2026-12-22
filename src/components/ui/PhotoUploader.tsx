import * as ImagePicker from 'expo-image-picker';
import { Camera, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { theme } from '../../theme';
import { Text } from '../typography/Text';

interface PhotoUploaderProps {
  onImageSelected?: (uri: string) => void;
  onImageRemoved?: () => void;
  maxSizeMB?: number;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({ onImageSelected, onImageRemoved, maxSizeMB = 5 }) => {
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    return cameraStatus === 'granted' && libraryStatus === 'granted';
  };

  const checkImageSize = (uri: string): Promise<boolean> => {
    return new Promise((resolve) => {
      Image.getSize(
        uri,
        (width, height) => {
          // You can also check file size here if needed
          resolve(true);
        },
        () => {
          resolve(false);
        },
      );
    });
  };

  const pickImage = async (useCamera: boolean) => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Please grant camera and photo library permissions to upload photos.');
      return;
    }

    setIsLoading(true);
    try {
      const options = {
        mediaTypes: 'images' as const,
        allowsEditing: true,
        quality: 1,
      };

      console.log('📸 Launching image picker with options:', options);
      const result = useCamera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);

      console.log('📸 ImagePicker result:', {
        canceled: result.canceled,
        assetCount: result.assets?.length || 0,
        firstAssetUri: result.assets?.[0]?.uri,
      });

      if (!result.canceled && result.assets[0]) {
        const selectedUri = result.assets[0].uri;
        console.log('✅ Selected image URI:', selectedUri);
        console.log('✅ URI starts with file://', selectedUri.startsWith('file://'));

        // Store and pass local URI to parent - parent will handle Cloudinary upload
        setImage(selectedUri);
        onImageSelected?.(selectedUri);
        console.log('✅ Image URI passed to parent component');
      } else {
        console.warn('⚠️ Image picker was canceled');
      }
    } catch (error) {
      console.error('❌ Image picker error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to select image';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const showOptions = () => {
    Alert.alert('Upload Cover Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => pickImage(true) },
      { text: 'Choose from Library', onPress: () => pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removeImage = () => {
    setImage(null);
    onImageRemoved?.();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size='large' color={theme.colors.primary} />
      </View>
    );
  }

  if (image) {
    return (
      <View style={styles.container}>
        <Image source={{ uri: image }} style={styles.previewImage} />
        <TouchableOpacity style={styles.removeButton} onPress={removeImage}>
          <X size={20} color={theme.colors.white} />
        </TouchableOpacity>
        <Text variant='small' color={theme.colors.text.tertiary} style={styles.fileHint}>
          JPG, PNG up to {maxSizeMB}MB
        </Text>
      </View>
    );
  }

  return (
    <TouchableOpacity style={styles.container} onPress={showOptions}>
      <View style={styles.uploadArea}>
        <View style={styles.iconContainer}>
          <Camera size={32} color={theme.colors.primary} />
        </View>
        <Text variant='body' style={styles.uploadText}>
          Tap to upload a photo
        </Text>
        <Text variant='small' color={theme.colors.text.tertiary}>
          JPG, PNG up to {maxSizeMB}MB
        </Text>
      </View>
    </TouchableOpacity>
  );
};

interface MultiPhotoUploaderProps {
  /** Local picker URIs, in display order. The first photo is the cover. */
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  /** Slots always shown (and the publish minimum). Default 5. */
  minPhotos?: number;
  /** Hard cap on the photo set. Default 10. */
  maxPhotos?: number;
  maxSizeMB?: number;
}

/**
 * Multi-photo picker for marketplace listings (Anthony, 2026-12-21):
 * a listing needs at least five photos. Shows minPhotos slots up
 * front, lets the seller add more up to maxPhotos, from the library
 * (multiple selection) or the camera (one at a time). Photos only —
 * the picker is restricted to images. The parent owns the URIs and
 * the upload; this component never uploads.
 */
export const MultiPhotoUploader: React.FC<MultiPhotoUploaderProps> = ({ photos, onPhotosChange, minPhotos = 5, maxPhotos = 10, maxSizeMB = 5 }) => {
  const [isPicking, setIsPicking] = useState(false);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return cameraStatus === 'granted' && libraryStatus === 'granted';
  };

  const remaining = maxPhotos - photos.length;

  const addPhotos = async (useCamera: boolean) => {
    if (remaining <= 0) {
      Alert.alert('Photo limit reached', `A listing can have up to ${maxPhotos} photos. Remove one to add another.`);
      return;
    }
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Please grant camera and photo library permissions to add photos.');
      return;
    }
    setIsPicking(true);
    try {
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsMultipleSelection: true, selectionLimit: remaining, quality: 1 });
      if (!result.canceled && result.assets.length > 0) {
        const uris = result.assets.map((a) => a.uri).slice(0, remaining);
        onPhotosChange([...photos, ...uris]);
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to select photos');
    } finally {
      setIsPicking(false);
    }
  };

  const showOptions = () => {
    Alert.alert('Add photos', 'Choose an option', [
      { text: 'Take Photo', onPress: () => addPhotos(true) },
      { text: 'Choose from Library', onPress: () => addPhotos(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removePhoto = (index: number) => {
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  // Slots: every photo, then empty placeholders up to the minimum,
  // then one "add" cell while the seller is below the maximum.
  const slotCount = Math.max(minPhotos, photos.length);
  const showAddCell = photos.length >= minPhotos && photos.length < maxPhotos;

  return (
    <View style={multiStyles.container}>
      <View style={multiStyles.grid}>
        {Array.from({ length: slotCount }).map((_, index) => {
          const uri = photos[index];
          if (uri) {
            return (
              <View key={`photo-${index}`} style={multiStyles.cell}>
                <Image source={{ uri }} style={multiStyles.cellImage} />
                {index === 0 && (
                  <View style={multiStyles.coverBadge}>
                    <Text variant='small' color={theme.colors.white} style={multiStyles.coverBadgeText}>
                      Cover
                    </Text>
                  </View>
                )}
                <TouchableOpacity style={multiStyles.removeButton} onPress={() => removePhoto(index)}>
                  <X size={14} color={theme.colors.white} />
                </TouchableOpacity>
              </View>
            );
          }
          return (
            <TouchableOpacity key={`slot-${index}`} style={[multiStyles.cell, multiStyles.emptyCell]} onPress={showOptions} disabled={isPicking}>
              <Camera size={22} color={theme.colors.text.tertiary} />
              <Text variant='small' color={theme.colors.text.tertiary}>
                Photo {index + 1}
              </Text>
            </TouchableOpacity>
          );
        })}
        {showAddCell && (
          <TouchableOpacity style={[multiStyles.cell, multiStyles.emptyCell]} onPress={showOptions} disabled={isPicking}>
            {isPicking ? (
              <ActivityIndicator size='small' color={theme.colors.primary} />
            ) : (
              <>
                <Plus size={22} color={theme.colors.primary} />
                <Text variant='small' color={theme.colors.primary}>
                  Add photo
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
      <Text variant='small' color={photos.length < minPhotos ? theme.colors.state.error : theme.colors.text.tertiary} style={multiStyles.hint}>
        {photos.length < minPhotos
          ? `Add at least ${minPhotos} photos (${photos.length} of ${minPhotos} added). JPG, PNG up to ${maxSizeMB}MB each.`
          : `${photos.length} photos added. You can add up to ${maxPhotos}. JPG, PNG up to ${maxSizeMB}MB each.`}
      </Text>
    </View>
  );
};

const multiStyles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 12,
    position: 'relative',
  },
  cellImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
  },
  emptyCell: {
    borderWidth: 2,
    borderColor: theme.colors.border.medium,
    borderStyle: 'dashed',
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  coverBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  coverBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hint: {
    marginTop: 8,
  },
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 16,
    position: 'relative',
  },
  uploadArea: {
    borderWidth: 2,
    borderColor: theme.colors.border.medium,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    backgroundColor: theme.colors.background.secondary,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${theme.colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadText: {
    fontWeight: '500',
    marginBottom: 4,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileHint: {
    marginTop: 8,
    textAlign: 'center',
  },
});
