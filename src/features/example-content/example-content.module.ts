import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from 'src/core/media/media.module';
import { ExampleContentEntity } from './entities';
import { ExampleContentController } from './example-content.controller';
import { ExampleContentService } from './example-content.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExampleContentEntity]), MediaModule],
  controllers: [ExampleContentController],
  providers: [ExampleContentService],
})
export class ExampleContentModule {}
