import type { onRequestAsyncHookHandler } from 'fastify';
import {
  profileImageService,
  uploadsOffError,
} from '@server/modules/profileImage/profileImage.service';
import { perUserLimit } from '@server/utils/http/userLimit.hook';

// Each upload costs image processing and a stored file.
export const profileImageUploadLimitHook = perUserLimit({
  key: 'profile-image-uploads',
  limit: 10,
  action: 'upload',
  subject: 'Profile images',
});

// onRequest, so a Guest or a server without storage is turned away before the body is read.
export const uploadsEnabledHook: onRequestAsyncHookHandler = async () => {
  if (!profileImageService.settings().uploadsEnabled) throw uploadsOffError();
};
