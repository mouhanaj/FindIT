import { Module } from '@nestjs/common';
import { ClaimsService } from './claims.service.js';
import { ClaimsController } from './claims.controller.js';

@Module({
  controllers: [ClaimsController],
  providers: [ClaimsService],
})
export class ClaimsModule {}
