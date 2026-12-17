import express, { type Express } from 'express';
import { errorMiddleware } from './middleware/error.middleware.js';
import cookieParser from 'cookie-parser';
import { connectRedis } from './config/redis.js';
import { authRouter } from './routes/auth.routes.js';
import { generalLimiter } from './middleware/rate-limit.middleware.js';
import helmet from 'helmet';
import { clientUrl } from './config/security.js';
import cors from 'cors';

const app: Express = express();

app.use(helmet());
app.use(
  cors({
    origin: clientUrl.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);
app.use(generalLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

await connectRedis();

app.use('/auth', authRouter);

app.use(errorMiddleware);

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`Auth service listening on port ${PORT}`);
});
