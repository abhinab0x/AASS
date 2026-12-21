import { Platform } from 'react-native';


// ==================================================
// SUPPORTED AUDIO FORMATS
// ==================================================

const WEB_AUDIO_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/mp4': 'mp4',
  'video/mp4': 'mp4',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mpeg': 'mp3',
};

const NATIVE_AUDIO_TYPES: Record<string, string> = {
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  wav: 'audio/wav',
  aac: 'audio/aac',
  mp3: 'audio/mpeg',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  '3gp': 'audio/3gpp',
  caf: 'audio/x-caf',
};


// ==================================================
// CREATE AUDIO FORM DATA
// ==================================================

export async function createVoiceFormData(
  uri: string
): Promise<FormData> {

  const formData = new FormData();

  const timestamp = Date.now();


  // ==================================================
  // WEB AUDIO
  // ==================================================

  if (Platform.OS === 'web') {

    const response = await fetch(uri);

    if (!response.ok) {
      throw new Error('Unable to read recorded audio.');
    }

    const blob = await response.blob();

    const mimeType =
      blob.type.split(';')[0].toLowerCase();

    const extension =
      WEB_AUDIO_EXTENSIONS[mimeType];

    if (!extension) {

      throw new Error(
        `Unsupported recording format: ${mimeType}`
      );

    }

    formData.append(
      'audio',
      blob,
      `question-${timestamp}.${extension}`
    );

    return formData;

  }


  // ==================================================
  // ANDROID AND iOS AUDIO
  // ==================================================

  const cleanUri =
    uri.split('?')[0];

  const extension =
    cleanUri.split('.').pop()?.toLowerCase();

  const mimeType =
    extension
      ? NATIVE_AUDIO_TYPES[extension]
      : undefined;

  if (!extension || !mimeType) {

    throw new Error(
      'Unsupported mobile recording format.'
    );

  }

  const audioFile = {
    uri,
    name: `question-${timestamp}.${extension}`,
    type: mimeType,
  };

  formData.append(
    'audio',
    audioFile as unknown as Blob
  );

  return formData;

}