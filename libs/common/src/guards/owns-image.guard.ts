import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PortfolioImagesService } from 'src/portfolio-images/portfolio-images.service';

@Injectable()
export class OwnsPortfolioImageGuard implements CanActivate {
  constructor(private readonly imageService: PortfolioImagesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    const id = parseInt(req.params.id);

    const image = await this.imageService.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!image) throw new ForbiddenException('Not found');
    if (image.user.id !== user.id) throw new ForbiddenException('Forbidden');

    return true;
  }
}
