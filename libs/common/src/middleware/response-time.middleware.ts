import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ResponseTimeMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    res.on('finish', () => {
      const end = Date.now();
      const responseTime = end - start;
      console.log(
        `Response time for ${req.method} ${req.url}: ${responseTime}ms`,
      );
    });
    next();
  }
}
