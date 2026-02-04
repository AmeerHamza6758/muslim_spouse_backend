import { ApiProperty } from '@nestjs/swagger';

export class MonthlyRevenueDto {
  @ApiProperty({ description: 'Year', example: 2024 })
  year: number;

  @ApiProperty({ description: 'Month (1-12)', example: 1 })
  month: number;

  @ApiProperty({ description: 'Total revenue for the month (USD)', example: 1500.50 })
  revenue: number;

  @ApiProperty({ description: 'Total refunds for the month (USD)', example: 50.00 })
  refunds: number;

  @ApiProperty({ description: 'Net revenue for the month (USD)', example: 1450.50 })
  net_revenue: number;

  @ApiProperty({ description: 'Number of paid invoices', example: 25 })
  invoice_count: number;
}

export class BillingStatisticsResponseDto {
  @ApiProperty({ description: 'Total revenue (USD)', example: 50000.00 })
  total_revenue: number;

  @ApiProperty({ description: 'Total refunds (USD)', example: 500.00 })
  total_refunds: number;

  @ApiProperty({ description: 'Net revenue (USD)', example: 49500.00 })
  net_revenue: number;

  @ApiProperty({ description: 'Total number of paid invoices', example: 500 })
  total_invoices_count: number;

  @ApiProperty({ description: 'Total active subscriptions count', example: 150 })
  total_subscriptions_count: number;

  @ApiProperty({
    description: 'Revenue grouped by month',
    type: [MonthlyRevenueDto],
  })
  monthly_breakdown: MonthlyRevenueDto[];

  @ApiProperty({ description: 'Start date of the period', example: '2024-01-01T00:00:00Z' })
  period_start: string;

  @ApiProperty({ description: 'End date of the period', example: '2024-12-31T23:59:59Z' })
  period_end: string;
}

