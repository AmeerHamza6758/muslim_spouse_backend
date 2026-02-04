import { PartialType } from '@nestjs/swagger';
import { CreateUserFilterDto } from './create-user-filter.dto';

export class UpdateUserFilterDto extends PartialType(CreateUserFilterDto) {}
