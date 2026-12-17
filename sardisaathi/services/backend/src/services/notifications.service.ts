import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import type { BackendConfig } from '../lib/config.js';
import { logInfo, logWarn } from '../lib/logger.js';

export interface AlertNotifier {
  notifyOperationalAlert(input: {
    subject: string;
    message: string;
    areaId: string;
    severity: 'HIGH' | 'SEVERE' | 'CRITICAL';
  }): Promise<void>;
}

export class SnsAlertNotifier implements AlertNotifier {
  private readonly sns?: SNSClient;

  constructor(private readonly config: BackendConfig) {
    if (config.alertsSnsTopicArn) {
      this.sns = new SNSClient({ region: config.awsRegion });
    }
  }

  async notifyOperationalAlert(input: {
    subject: string;
    message: string;
    areaId: string;
    severity: 'HIGH' | 'SEVERE' | 'CRITICAL';
  }): Promise<void> {
    if (!this.sns || !this.config.alertsSnsTopicArn) {
      logInfo('sns_alert_skipped_no_topic', {
        areaId: input.areaId,
        severity: input.severity,
        subject: input.subject,
      });
      return;
    }

    try {
      await this.sns.send(
        new PublishCommand({
          TopicArn: this.config.alertsSnsTopicArn,
          Subject: input.subject.slice(0, 100),
          Message: input.message,
          MessageAttributes: {
            areaId: { DataType: 'String', StringValue: input.areaId },
            severity: { DataType: 'String', StringValue: input.severity },
          },
        }),
      );
      logInfo('sns_alert_published', { areaId: input.areaId, severity: input.severity });
    } catch (err) {
      logWarn('sns_alert_publish_failed', {
        areaId: input.areaId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
