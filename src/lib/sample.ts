// Deterministic sample AWS billing data: two months, with a clear cost spike
// in the second month driven by NAT Gateway data processing and EC2 growth.
export function generateSampleCsv(): string {
  const rows: string[] = ['Date,Service,Usage Type,Region,Resource ID,Usage Amount,Cost'];
  const push = (
    date: string,
    service: string,
    usageType: string,
    region: string,
    resourceId: string,
    usage: number,
    cost: number
  ) =>
    rows.push(
      `${date},${service},${usageType},${region},${resourceId},${usage.toFixed(2)},${cost.toFixed(4)}`
    );

  const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
  const months: [number, number][] = [
    [2026, 6],
    [2026, 7],
  ];

  for (const [mi, [year, m]] of months.entries()) {
    const days = daysIn(year, m);
    const growth = mi === 0 ? 1 : 1.15;
    for (let d = 1; d <= days; d++) {
      const date = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      push(date, 'Amazon EC2', 'BoxUsage:m5.xlarge', 'us-east-1', 'i-0a1b2c3d4e5f601', 24, 4.608 * growth);
      push(date, 'Amazon EC2', 'BoxUsage:m5.large', 'us-east-1', 'i-0a1b2c3d4e5f602', 24, 2.304 * growth);
      push(date, 'Amazon EC2', 'BoxUsage:t3.medium', 'us-east-1', 'i-0a1b2c3d4e5f603', 24, 0.9984);
      push(date, 'Amazon RDS', 'InstanceUsage:db.r5.large', 'us-east-1', 'db-prod-1', 24, 6.0 * (mi === 0 ? 1 : 1.05));
      push(date, 'Amazon S3', 'TimedStorage-ByteHrs', 'us-east-1', 'bucket-app-assets', 850, 1.9 + mi * 0.15);
      push(date, 'Amazon EC2', 'EBS:VolumeUsage.gp2', 'us-east-1', 'vol-0aa11bb22cc33', 500, 1.65);
      push(date, 'Amazon EC2', 'EBS:SnapshotUsage', 'us-east-1', 'snap-multiple', 400, 0.66);
      push(date, 'AmazonCloudWatch', 'DataProcessing-Bytes', 'us-east-1', 'log-groups', 12, 0.85 + mi * 0.4);
      push(date, 'AWS Lambda', 'Request', 'us-east-1', 'fn-api-handler', 900000, 0.42);
      // NAT gateway data processing spikes in month 2 after a deploy on day 3
      const natGb = mi === 0 ? 40 : d >= 3 ? 160 : 45;
      push(date, 'Amazon EC2', 'NatGateway-Bytes', 'us-east-1', 'nat-0f9e8d7c6b5a4', natGb, natGb * 0.045);
      push(date, 'Amazon EC2', 'NatGateway-Hours', 'us-east-1', 'nat-0f9e8d7c6b5a4', 24, 1.08);
      const dtGb = mi === 0 ? 55 : 70;
      push(date, 'Amazon EC2', 'DataTransfer-Out-Bytes', 'us-east-1', 'various', dtGb, dtGb * 0.09);
      // New service appears in month 2
      if (mi === 1) {
        push(date, 'Amazon OpenSearch Service', 'ESInstance:r5.large', 'us-east-1', 'es-search-prod', 24, 4.03);
      }
    }
  }
  return rows.join('\n');
}
