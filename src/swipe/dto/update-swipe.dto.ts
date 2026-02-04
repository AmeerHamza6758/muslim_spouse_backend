import { PartialType } from '@nestjs/swagger';
import { CreateSwipeDto } from './create-swipe.dto';

export class UpdateSwipeDto extends PartialType(CreateSwipeDto) {}
