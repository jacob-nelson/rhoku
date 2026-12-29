import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { Public } from '@nestjs/authentication';

import { QueueService } from '../queues/queue.service.js';
import { razorpaySignatureValid, whatsappSignatureValid } from './signature.js';

@Public()
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly config: ConfigService,
    private readonly queues: QueueService,
  ) {}

  @Get('whatsapp')
  verifyWhatsApp(
    @Query('hub.mode') mode: string | undefined,
    @Query('hub.verify_token') token: string | undefined,
    @Query('hub.challenge') challenge: string | undefined,
  ) {
    const expected = this.config.get<string>('WHATSAPP_VERIFY_TOKEN')?.trim();
    if (!expected) throw new ServiceUnavailableException('WhatsApp verify token is not configured');
    if (mode !== 'subscribe' || token !== expected || !challenge) {
      throw new UnauthorizedException('WhatsApp verification failed');
    }
    return challenge;
  }

  @Post('whatsapp')
  async whatsapp(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature: string | undefined,
  ) {
    const secret = this.config.get<string>('WHATSAPP_APP_SECRET')?.trim();
    if (!secret) throw new ServiceUnavailableException('WhatsApp app secret is not configured');
    const body = request.rawBody;
    if (!body || !whatsappSignatureValid(secret, body, signature)) {
      throw new UnauthorizedException('WhatsApp signature failed');
    }

    const payload = request.body as {
      entry?: Array<{ id?: string; changes?: Array<{ value?: { metadata?: { phone_number_id?: string } } }> }>;
    };
    const phoneNumberId = payload.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
    const eventId = payload.entry?.[0]?.id;
    if (!phoneNumberId || !eventId) throw new BadRequestException('WhatsApp event is missing a route key');

    await this.queues.enqueueWebhook({
      tenantId: phoneNumberId,
      idempotencyKey: `whatsapp:${eventId}`,
      provider: 'whatsapp',
      eventId,
      payload,
    });
    return { accepted: true };
  }

  @Post('razorpay/:tenantId')
  async razorpay(
    @Param('tenantId') tenantId: string,
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Headers('x-razorpay-event-id') eventId: string | undefined,
  ) {
    const secret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET')?.trim();
    if (!secret) throw new ServiceUnavailableException('Razorpay webhook secret is not configured');
    const body = request.rawBody;
    if (!body || !razorpaySignatureValid(secret, body, signature)) {
      throw new UnauthorizedException('Razorpay signature failed');
    }
    if (!eventId) throw new BadRequestException('Razorpay event id is required');

    await this.queues.enqueueWebhook({
      tenantId,
      idempotencyKey: `razorpay:${eventId}`,
      provider: 'razorpay',
      eventId,
      payload: request.body,
    });
    return { accepted: true };
  }

  @Post('google')
  async google(
    @Query('token') token: string | undefined,
    @Query('tenantId') tenantId: string | undefined,
    @Req() request: RawBodyRequest<Request>,
  ) {
    const expected = this.config.get<string>('GOOGLE_WEBHOOK_TOKEN')?.trim();
    if (!expected) throw new ServiceUnavailableException('Google webhook token is not configured');
    if (token !== expected) throw new UnauthorizedException('Google webhook token failed');
    if (!tenantId) throw new BadRequestException('tenantId is required');

    const payload = request.body as { message?: { messageId?: string } };
    const eventId = payload.message?.messageId;
    if (!eventId) throw new BadRequestException('Google notification is missing a message id');

    await this.queues.enqueueWebhook({
      tenantId,
      idempotencyKey: `google:${eventId}`,
      provider: 'google',
      eventId,
      payload,
    });
    return { accepted: true };
  }
}
