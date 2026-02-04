import { ApiProperty } from '@nestjs/swagger';

export class GetNextQuestionDto {
  @ApiProperty({ required: false, type: 'number' })
  readonly lastQuestionId: number;
}
