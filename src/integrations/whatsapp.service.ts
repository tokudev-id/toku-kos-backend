import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly apiKey: string;
  private readonly phoneNumberId: string;
  private readonly version: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('WHATSAPP_ACCESS_TOKEN') || '';
    this.phoneNumberId =
      this.configService.get<string>('WHATSAPP_PHONE_NUMBER_ID') || '';
    this.version = this.configService.get<string>(
      'WHATSAPP_API_VERSION',
      'v17.0',
    );
  }

  async sendTemplateMessage(
    to: string,
    templateName: string,
    components: any[],
  ) {
    // Standardize phone number for WhatsApp (remove +, space, etc)
    const formattedTo = to.replace(/\D/g, '');

    const url = `https://graph.facebook.com/${this.version}/${this.phoneNumberId}/messages`;

    try {
      const response = await axios.post(
        url,
        {
          messaging_product: 'whatsapp',
          to: formattedTo,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'id' }, // Default to Indonesian
            components: components,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      this.logger.log(
        `WhatsApp message sent to ${formattedTo}: ${response.data.messages[0].id}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to send WhatsApp message: ${error.response?.data?.error?.message || error.message}`,
      );
      throw error;
    }
  }

  async sendTextMessage(to: string, message: string) {
    const formattedTo = to.replace(/\D/g, '');
    const url = `https://graph.facebook.com/${this.version}/${this.phoneNumberId}/messages`;

    try {
      const response = await axios.post(
        url,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: formattedTo,
          type: 'text',
          text: { preview_url: false, body: message },
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );
      this.logger.log(`WA text sent to ${formattedTo}`);
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to send WA text: ${error.response?.data?.error?.message || error.message}`,
      );
      throw error;
    }
  }

  async sendInvoiceNotification(
    to: string,
    residentName: string,
    amount: number,
    dueDate: string,
  ) {
    // Example using a hypothetical 'invoice_notification' template
    const components = [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: residentName },
          { type: 'text', text: `Rp ${amount.toLocaleString('id-ID')}` },
          { type: 'text', text: dueDate },
        ],
      },
    ];

    return this.sendTemplateMessage(to, 'invoice_notification', components);
  }
}
