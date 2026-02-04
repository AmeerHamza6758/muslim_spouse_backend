import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';
import { User } from 'src/users/entities/user.entity';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ImageAccessRequestsService } from 'src/portfolio-images/image-access-request.service';

@Injectable()
export class RequestImageOwnerGuard implements CanActivate {
  constructor(
    private readonly imageAccessRequestService: ImageAccessRequestsService,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const user: User = request.user;
    const requestId: number = request.params.requestId;

    return this.isOwner(user, requestId);
  }

  private async isOwner(user: User, requestId: number): Promise<boolean> {
    const request = await this.imageAccessRequestService.findOne({
      where: { id: requestId },
      relations: ['owner'],
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.owner.id !== user.id) {
      throw new ForbiddenException('You are not the owner of this image');
    }

    return true;
  }
}
