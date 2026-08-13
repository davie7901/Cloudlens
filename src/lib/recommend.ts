import type { BillingRow, ChangeDriver, Recommendation } from './types';

const month = (date: string) => date.slice(0, 7);

interface DetectorContext {
  rows: BillingRow[]; // current period rows only
  drivers: ChangeDriver[];
  serviceCost: (serviceMatch: RegExp) => number;
  usageTypeCost: (usageTypeMatch: RegExp) => number;
}

type Detector = (ctx: DetectorContext) => Recommendation | null;

const detectors: Detector[] = [
  // NAT gateway / data transfer hotspot
  (ctx) => {
    const natCost = ctx.usageTypeCost(/natgateway|nat-gateway/i);
    if (natCost < 20) return null;
    return {
      id: 'nat-gateway',
      title: 'Reduce NAT Gateway data processing costs',
      description: `NAT Gateway charges are $${natCost.toFixed(2)} this month. Traffic from private subnets to AWS services (especially S3/DynamoDB) through a NAT Gateway is billed per GB and is usually avoidable.`,
      estimatedMonthlySavings: natCost * 0.7,
      risk: 'low',
      effort: 'low',
      category: 'Networking',
      steps: [
        'Create VPC Gateway Endpoints for S3 and DynamoDB (free) so that traffic bypasses the NAT Gateway.',
        'For other AWS services with heavy traffic, evaluate Interface Endpoints (PrivateLink).',
        'Check for chatty services (e.g. container image pulls) and move them to VPC endpoints or same-AZ paths.',
      ],
    };
  },
  // Data transfer out
  (ctx) => {
    const dtCost = ctx.usageTypeCost(/datatransfer-out|data transfer/i);
    if (dtCost < 20) return null;
    return {
      id: 'data-transfer',
      title: 'Cut data transfer out costs',
      description: `Data transfer out charges are $${dtCost.toFixed(2)} this month. Egress is one of the most common silent cost drivers.`,
      estimatedMonthlySavings: dtCost * 0.4,
      risk: 'low',
      effort: 'medium',
      category: 'Networking',
      steps: [
        'Put CloudFront in front of public endpoints — CloudFront egress is cheaper and the first 1TB/month is free.',
        'Enable compression (gzip/brotli) on API and web responses.',
        'Audit cross-region and cross-AZ traffic; co-locate services that talk to each other.',
      ],
    };
  },
  // EBS volumes / snapshots
  (ctx) => {
    const ebsCost = ctx.usageTypeCost(/ebs|volumeusage|snapshotusage/i);
    if (ebsCost < 15) return null;
    return {
      id: 'ebs-cleanup',
      title: 'Clean up EBS volumes and snapshots, migrate gp2 to gp3',
      description: `EBS storage and snapshot charges are $${ebsCost.toFixed(2)} this month. Unattached volumes and forgotten snapshots accrue cost indefinitely, and gp3 is ~20% cheaper than gp2.`,
      estimatedMonthlySavings: ebsCost * 0.3,
      risk: 'low',
      effort: 'low',
      category: 'Storage',
      steps: [
        'List unattached volumes: aws ec2 describe-volumes --filters Name=status,Values=available',
        'Snapshot then delete unattached volumes that are no longer needed.',
        'Set a snapshot lifecycle policy (Data Lifecycle Manager) to expire old snapshots.',
        'Migrate gp2 volumes to gp3: aws ec2 modify-volume --volume-id <id> --volume-type gp3 (no downtime).',
      ],
    };
  },
  // EC2 rightsizing / commitment coverage
  (ctx) => {
    const ec2Cost = ctx.serviceCost(/ec2|elastic compute/i);
    if (ec2Cost < 50) return null;
    return {
      id: 'ec2-optimize',
      title: 'Rightsize EC2 and add Savings Plan coverage',
      description: `EC2 is $${ec2Cost.toFixed(2)} this month. On-demand instances running 24/7 without commitments typically overpay 30–60%.`,
      estimatedMonthlySavings: ec2Cost * 0.3,
      risk: 'medium',
      effort: 'medium',
      category: 'Compute',
      steps: [
        'Review AWS Compute Optimizer rightsizing recommendations (free).',
        'Downsize instances with sustained CPU < 20%; consider Graviton (arm64) for ~20% savings.',
        'Purchase a 1-year no-upfront Compute Savings Plan covering your steady-state baseline.',
        'Schedule dev/test instances to stop outside working hours (e.g. AWS Instance Scheduler).',
      ],
    };
  },
  // RDS
  (ctx) => {
    const rdsCost = ctx.serviceCost(/rds|relational database/i);
    if (rdsCost < 50) return null;
    return {
      id: 'rds-optimize',
      title: 'Optimize RDS instances',
      description: `RDS is $${rdsCost.toFixed(2)} this month. Databases are frequently over-provisioned and left running in non-production environments.`,
      estimatedMonthlySavings: rdsCost * 0.25,
      risk: 'medium',
      effort: 'medium',
      category: 'Database',
      steps: [
        'Check CloudWatch CPU/connections; downsize instances with < 25% average utilization.',
        'Stop non-production RDS instances outside working hours (supported for up to 7 days).',
        'Buy Reserved Instances for steady-state production databases (~35% savings, 1-yr no-upfront).',
        'Consider Aurora Serverless v2 for spiky/low-traffic workloads.',
      ],
    };
  },
  // S3 storage classes
  (ctx) => {
    const s3Cost = ctx.serviceCost(/^(amazon )?s3|simple storage/i);
    if (s3Cost < 20) return null;
    return {
      id: 's3-tiering',
      title: 'Move S3 data to cheaper storage classes',
      description: `S3 is $${s3Cost.toFixed(2)} this month. Data that is rarely accessed can move to Infrequent Access or Glacier tiers at 45–95% lower storage cost.`,
      estimatedMonthlySavings: s3Cost * 0.35,
      risk: 'low',
      effort: 'low',
      category: 'Storage',
      steps: [
        'Enable S3 Storage Lens / Storage Class Analysis to find cold data.',
        'Turn on Intelligent-Tiering for buckets with unpredictable access (automatic, no retrieval risk).',
        'Add lifecycle rules: transition logs/backups to Glacier after 30–90 days, expire what you never read.',
        'Delete incomplete multipart uploads with a lifecycle rule.',
      ],
    };
  },
  // CloudWatch / logging
  (ctx) => {
    const cwCost = ctx.serviceCost(/cloudwatch/i);
    if (cwCost < 20) return null;
    return {
      id: 'cloudwatch-logs',
      title: 'Trim CloudWatch logs and custom metrics',
      description: `CloudWatch is $${cwCost.toFixed(2)} this month. Verbose log ingestion and unused custom metrics are common runaway costs.`,
      estimatedMonthlySavings: cwCost * 0.4,
      risk: 'low',
      effort: 'low',
      category: 'Observability',
      steps: [
        'Set retention on every log group (default is "never expire"): aws logs put-retention-policy.',
        'Reduce debug-level logging in production services.',
        'Audit custom metrics and dashboards; delete unused ones ($0.30/metric/month adds up).',
      ],
    };
  },
];

export function buildRecommendations(
  rows: BillingRow[],
  currentPeriod: string,
  drivers: ChangeDriver[]
): Recommendation[] {
  const currentRows = rows.filter((r) => month(r.date) === currentPeriod);
  const ctx: DetectorContext = {
    rows: currentRows,
    drivers,
    serviceCost: (re) =>
      currentRows.filter((r) => re.test(r.service)).reduce((s, r) => s + r.cost, 0),
    usageTypeCost: (re) =>
      currentRows
        .filter((r) => re.test(r.usageType) || re.test(r.service))
        .reduce((s, r) => s + r.cost, 0),
  };
  return detectors
    .map((d) => d(ctx))
    .filter((r): r is Recommendation => r !== null)
    .sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings);
}
