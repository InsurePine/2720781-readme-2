import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RelatedServiceUnavailableError } from '@project/shared-core';
import axios from 'axios';
import type { PostStatistics } from '../posts/post.types';

const SERVICE_REQUEST_TIMEOUT_MS = 5000;
const STATISTICS_BATCH_SIZE = 100;

@Injectable()
export class ReactionsClient {
  private readonly url: string;

  constructor(config: ConfigService) {
    this.url = config.getOrThrow<string>('COMMENT_SERVICE_URL');
  }

  async getStatistics(postIds: string[]) {
    const result = new Map<string, PostStatistics>();
    try {
      for (
        let offset = 0;
        offset < postIds.length;
        offset += STATISTICS_BATCH_SIZE
      ) {
        const { data } = await axios.get<PostStatistics[]>(
          `${this.url}/reactions/statistics`,
          {
            params: {
              postIds: postIds
                .slice(offset, offset + STATISTICS_BATCH_SIZE)
                .join(','),
            },
            timeout: SERVICE_REQUEST_TIMEOUT_MS,
          },
        );
        for (const statistics of data) {
          result.set(statistics.postId, statistics);
        }
      }
      return result;
    } catch {
      throw new RelatedServiceUnavailableError('Comment');
    }
  }
}
