import { ValidatorConstraint } from 'class-validator';
import type { ValidatorConstraintInterface } from 'class-validator';

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com'];
const VIDEO_IDENTIFIER_PATTERN = /^[A-Za-z0-9_-]{11}$/;

@ValidatorConstraint({ name: 'youtubeVideo', async: false })
export class YoutubeVideoValidator implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (typeof value !== 'string') {
      return false;
    }
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) {
        return false;
      }
      if (url.hostname === 'youtu.be') {
        return VIDEO_IDENTIFIER_PATTERN.test(url.pathname.slice(1));
      }
      if (!YOUTUBE_HOSTS.includes(url.hostname)) {
        return false;
      }
      if (url.pathname === '/watch') {
        return VIDEO_IDENTIFIER_PATTERN.test(url.searchParams.get('v') ?? '');
      }
      const [, format, identifier, extra] = url.pathname.split('/');
      return (
        ['shorts', 'embed'].includes(format) &&
        extra === undefined &&
        VIDEO_IDENTIFIER_PATTERN.test(identifier ?? '')
      );
    } catch {
      return false;
    }
  }

  defaultMessage() {
    return 'videoUrl должен указывать на видео YouTube';
  }
}

@ValidatorConstraint({ name: 'javascriptDate', async: false })
export class JavascriptDateValidator implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return (
      typeof value === 'string' && !Number.isNaN(new Date(value).getTime())
    );
  }

  defaultMessage() {
    return 'publishedAt должен содержать корректную календарную дату';
  }
}
