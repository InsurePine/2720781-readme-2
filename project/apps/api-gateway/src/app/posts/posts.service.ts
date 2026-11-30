import { Injectable } from '@nestjs/common';
import type {
  Post,
  PostStats,
} from '@project/shared-types' with { 'resolution-mode': 'import' };
import { ServiceClient, ServiceName } from '../clients/service-client';
import type { Page } from '../common/page.dto';
import { UsersService } from '../users/users.service';
import {
  CreatePostDto,
  PostQueryDto,
  SearchPostQueryDto,
  UpdatePostDto,
} from './post.dto';

type PostRecord = Post & PostStats;

@Injectable()
export class PostsService {
  constructor(
    private readonly serviceClient: ServiceClient,
    private readonly usersService: UsersService,
  ) {}

  find(query: PostQueryDto) {
    return this.getPage('/posts', query);
  }

  search(query: SearchPostQueryDto) {
    return this.getPage('/posts/search', query);
  }

  findDrafts(query: PostQueryDto, authorization: string) {
    return this.getPage('/posts/drafts', query, authorization);
  }

  async get(identifier: string) {
    const post = await this.serviceClient.request<PostRecord>(
      ServiceName.Blog,
      `/posts/${encodeURIComponent(identifier)}`,
    );
    const [publication] = await this.usersService.addAuthors([post]);
    return publication;
  }

  create(input: CreatePostDto, authorization: string) {
    return this.serviceClient.request<Post>(ServiceName.Blog, '/posts', {
      method: 'POST',
      data: input,
      authorization,
    });
  }

  update(identifier: string, input: UpdatePostDto, authorization: string) {
    return this.serviceClient.request<Post>(
      ServiceName.Blog,
      `/posts/${encodeURIComponent(identifier)}`,
      { method: 'PATCH', data: input, authorization },
    );
  }

  remove(identifier: string, authorization: string) {
    return this.serviceClient.request<void>(
      ServiceName.Blog,
      `/posts/${encodeURIComponent(identifier)}`,
      { method: 'DELETE', authorization },
    );
  }

  repost(identifier: string, authorization: string) {
    return this.serviceClient.request<Post>(
      ServiceName.Blog,
      `/posts/${encodeURIComponent(identifier)}/reposts`,
      { method: 'POST', authorization },
    );
  }

  private async getPage(
    resource: string,
    query: PostQueryDto | SearchPostQueryDto,
    authorization?: string,
  ) {
    const publications = await this.serviceClient.request<Page<PostRecord>>(
      ServiceName.Blog,
      resource,
      { params: query, authorization },
    );
    return {
      ...publications,
      items: await this.usersService.addAuthors(publications.items),
    };
  }
}
