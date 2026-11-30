import { BadRequestException, Injectable } from '@nestjs/common';
import { UserNotFoundError } from './user.errors';
import { UserRepository } from './user.repository';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async get(id: string) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new UserNotFoundError();
    }
    return user;
  }

  async getProfile(identifier: string) {
    const user = await this.get(identifier);
    return {
      ...user.toHttpResponse(),
      followersCount: await this.userRepository.countFollowers(user.id),
    };
  }

  async subscribe(subscriberId: string, authorId: string) {
    const author = await this.get(authorId);
    if (subscriberId.toLowerCase() === author.id) {
      throw new BadRequestException('Нельзя подписаться на самого себя');
    }
    const result = await this.userRepository.addSubscription(
      subscriberId,
      author.id,
    );
    if (!result.matchedCount) {
      throw new UserNotFoundError();
    }
  }

  async unsubscribe(subscriberId: string, authorId: string) {
    const author = await this.get(authorId);
    const result = await this.userRepository.removeSubscription(
      subscriberId,
      author.id,
    );
    if (!result.matchedCount) {
      throw new UserNotFoundError();
    }
  }
}
