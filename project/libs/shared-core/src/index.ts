export { AuthModule } from './lib/auth.module';
export { AnonymousOnlyGuard } from './lib/anonymous-only.guard';
export { CurrentUserId } from './lib/current-user-id.decorator';
export { JwtAuthGuard } from './lib/jwt-auth.guard';
export { ServiceAuthGuard } from './lib/service-auth.guard';
export { MongoIdValidationPipe } from './lib/mongo-id-validation.pipe';
export { PageQueryDto } from './lib/page-query.dto';
export {
  RabbitModule,
  RabbitPublisher,
  rabbitServerOptions,
  rabbitQueueOptions,
  handleRabbitEvent,
} from './lib/rabbitmq';
export {
  NotificationEvent,
  InvalidBrokerMessageError,
  UserCreatedEvent,
  PostPublishedEvent,
  PostRemovedEvent,
  parseBrokerMessage,
} from './lib/notification-messages';

export { ImageStorageModule } from './lib/image-storage.module';
export { ImageStorageService } from './lib/image-storage.service';
export {
  MAX_AVATAR_SIZE,
  MAX_POST_IMAGE_SIZE,
  ImageFilePipe,
  ImageResponseDto,
  acceptImageUpload,
} from './lib/image-upload';
export type { ImageFile } from './lib/image-upload';

export { RelatedServiceUnavailableError } from './lib/related-service.error';
export { DomainExceptionFilter } from './lib/domain-exception.filter';
