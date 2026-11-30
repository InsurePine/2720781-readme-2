import { Injectable } from '@nestjs/common';
import type { Comment } from '@project/shared-types' with { 'resolution-mode': 'import' };
import { ServiceClient, ServiceName } from '../clients/service-client';
import type { Page } from '../common/page.dto';
import { UsersService } from '../users/users.service';
import {
  CommentQueryDto,
  CreateCommentDto,
  LikeCountDto,
} from './reaction.dto';

@Injectable()
export class ReactionsService {
  constructor(
    private readonly serviceClient: ServiceClient,
    private readonly usersService: UsersService,
  ) {}

  async findComments(postId: string, query: CommentQueryDto) {
    const comments = await this.serviceClient.request<Page<Comment>>(
      ServiceName.Comment,
      `/posts/${encodeURIComponent(postId)}/comments`,
      { params: query },
    );
    return {
      ...comments,
      items: await this.usersService.addAuthors(comments.items),
    };
  }

  createComment(
    postId: string,
    input: CreateCommentDto,
    authorization: string,
  ) {
    return this.serviceClient.request<Comment>(
      ServiceName.Comment,
      `/posts/${encodeURIComponent(postId)}/comments`,
      { method: 'POST', data: input, authorization },
    );
  }

  removeComment(postId: string, commentId: string, authorization: string) {
    return this.serviceClient.request<void>(
      ServiceName.Comment,
      `/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE', authorization },
    );
  }

  addLike(postId: string, authorization: string) {
    return this.serviceClient.request<LikeCountDto>(
      ServiceName.Comment,
      `/posts/${encodeURIComponent(postId)}/likes`,
      { method: 'PUT', authorization },
    );
  }

  removeLike(postId: string, authorization: string) {
    return this.serviceClient.request<LikeCountDto>(
      ServiceName.Comment,
      `/posts/${encodeURIComponent(postId)}/likes`,
      { method: 'DELETE', authorization },
    );
  }
}
