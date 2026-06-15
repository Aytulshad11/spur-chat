import { Router, type Request, type Response, type NextFunction } from 'express';
import { HealthController } from '@/controllers/health.controller';

const router = Router();
const healthController = new HealthController();

router.get('/', (req: Request, res: Response, next: NextFunction) =>
  void healthController.check(req, res, next),
);

export { router as healthRouter };
