import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type {
  User,
  UserDetails,
} from '@project/shared-types' with { 'resolution-mode': 'import' };
import { ServiceClient, ServiceName } from '../clients/service-client';
import { AuthorDto } from './user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly serviceClient: ServiceClient) {}

  async getProfile(identifier: string) {
    const user = await this.serviceClient.request<
      Omit<UserDetails, 'postsCount'>
    >(ServiceName.User, `/users/${encodeURIComponent(identifier)}`);
    const publications = await this.serviceClient.request<{ total: number }>(
      ServiceName.Blog,
      '/posts',
      {
        params: { authorId: identifier, limit: 1 },
      },
    );
    return {
      ...this.formatAuthor(user),
      registeredAt: user.registeredAt,
      postsCount: publications.total,
      followersCount: user.followersCount,
    };
  }

  async addAuthors<T extends { authorId: string }>(items: T[]) {
    const identifiers = [...new Set(items.map((item) => item.authorId))];
    const entries = await Promise.all(
      identifiers.map(
        async (identifier) =>
          [identifier, await this.findAuthor(identifier)] as const,
      ),
    );
    const authors = new Map(entries);
    return items.map((item) => ({
      ...item,
      author: authors.get(item.authorId) ?? null,
    }));
  }

  private async findAuthor(identifier: string) {
    try {
      const user = await this.serviceClient.request<User>(
        ServiceName.User,
        `/users/${encodeURIComponent(identifier)}`,
      );
      return this.formatAuthor(user);
    } catch (error) {
      if (
        error instanceof HttpException &&
        error.getStatus() === HttpStatus.NOT_FOUND
      ) {
        return null;
      }
      throw error;
    }
  }

  private formatAuthor(user: User): AuthorDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
    };
  }
}
