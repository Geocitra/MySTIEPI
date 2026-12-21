import { Router } from 'express';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { issueSsoCodeController, verifySsoCodeController } from './sso.controller.js';

const router = Router();

router.post('/issue-code', requireAuth, issueSsoCodeController);
router.post('/verify', verifySsoCodeController);

export default router;
