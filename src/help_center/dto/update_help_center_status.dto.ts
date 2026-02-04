import { HelpCenterStatus } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export class UpdateHelpCenterStatusDto {
  @ApiProperty({
    enum: HelpCenterStatus,
    description: 'Status of the help center ticket',
    example: HelpCenterStatus.COMPLETED,
  })
  @IsEnum(HelpCenterStatus)
  status: HelpCenterStatus;
}
