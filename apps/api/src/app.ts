import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ERROR_CODES } from '@mystiepi/shared';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import academicRoutes from './modules/academic/academic.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import billingRoutes from './modules/billing/billing.routes.js';
import certificationRoutes from './modules/certification/certification.routes.js';
import communicationRoutes from './modules/communication/communication.routes.js';
import dispensationRoutes from './modules/dispensation/dispensation.routes.js';
import examRoutes from './modules/exam/exam.routes.js';
import gradingRoutes from './modules/grading/grading.routes.js';
import learningRoutes from './modules/learning/learning.routes.js';
import liveclassRoutes from './modules/liveclass/liveclass.routes.js';
import pmbRoutes from './modules/pmb/pmb.routes.js';
import publicDocsRoutes from './modules/public-docs/public-docs.routes.js';
import ssoRoutes from './modules/sso/sso.routes.js';
import storageRoutes from './modules/storage/storage.routes.js';
import studentProfileRoutes from './modules/student-profile/student-profile.routes.js';
import studentRequestsRoutes from './modules/student-requests/student-requests.routes.js';
import ticketingRoutes from './modules/ticketing/ticketing.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import { errorMiddleware } from './shared/middlewares/error.middleware.js';
import { sendError, sendSuccess } from './shared/utils/response.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return sendSuccess(res, {
        message: 'MySTIEPI API aktif',
        data: {
          service: 'mystiepi-api',
          env: env.NODE_ENV,
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      return sendError(res, 503, ERROR_CODES.INTERNAL_ERROR, 'Database tidak terjangkau');
    }
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/academic', academicRoutes);
  app.use('/api/v1/learning', learningRoutes);
  app.use('/api/v1/dispensations', dispensationRoutes);
  app.use('/api/v1/communication', communicationRoutes);
  app.use('/api/v1/live-sessions', liveclassRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/exams', examRoutes);
  app.use('/api/v1/grading', gradingRoutes);
  app.use('/api/v1/certifications', certificationRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/storage', storageRoutes);
  app.use('/api/v1/billing', billingRoutes);
  app.use('/api/v1/pmb', pmbRoutes);
  app.use('/api/v1/tickets', ticketingRoutes);
  app.use('/api/v1/student-requests', studentRequestsRoutes);
  app.use('/api/v1/student/profile', studentProfileRoutes);
  app.use('/api/v1/public-docs', publicDocsRoutes);
  app.use('/api/v1/sso', ssoRoutes);

  app.use((_req, res) => {
    return sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Endpoint tidak ditemukan');
  });

  app.use(errorMiddleware);

  return app;
}
