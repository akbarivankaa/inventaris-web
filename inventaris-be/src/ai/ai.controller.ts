import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseProductDto } from './dto/parse-product.dto.js';
import type { ParsedProduct } from './interfaces/parsed-product.interface.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-product')
  async parseProduct(
    @Body() dto: ParseProductDto,
  ): Promise<ParsedProduct> {
    return this.aiService.parseProduct(dto.text);
  }
}