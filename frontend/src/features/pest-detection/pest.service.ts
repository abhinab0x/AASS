import { Platform } from 'react-native';

import type { ImagePickerAsset } from 'expo-image-picker';

import { protectedClient } from '@/services/api/protected-client';

import type {
  PestDetectionResponse,
} from './pest.types';


export const pestService = {

  async predict(
    image: ImagePickerAsset
  ): Promise<PestDetectionResponse> {

    const formData = new FormData();

    const fileName =
      image.fileName ?? 'pest-image.jpg';

    if (Platform.OS === 'web') {

      if (image.file) {

        formData.append(
          'image',
          image.file,
          fileName
        );

      } else {

        const response = await fetch(image.uri);
        const blob = await response.blob();

        formData.append(
          'image',
          blob,
          fileName
        );

      }

    } else {

      formData.append(
        'image',
        {
          uri: image.uri,
          name: fileName,
          type:
            image.mimeType ??
            'application/octet-stream',
        } as unknown as Blob
      );

    }

    const response =
      await protectedClient.post<PestDetectionResponse>(
        '/pest/predict/',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        }
      );

    return response.data;
  },

};