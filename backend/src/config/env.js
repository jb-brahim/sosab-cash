import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/bank_monitoring',
  JWT_SECRET: process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production_min_32_chars_123456789',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  COOKIE_NAME: process.env.COOKIE_NAME || 'bank_token',
  ADMIN_NAME: process.env.ADMIN_NAME || 'Admin Comptable',
  ADMIN_USERNAME: process.env.ADMIN_USERNAME || 'comptable',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'ComptableSecure2026!',
  BOSS_NAME: process.env.BOSS_NAME || 'Business Owner',
  BOSS_USERNAME: process.env.BOSS_USERNAME || 'boss',
  BOSS_PASSWORD: process.env.BOSS_PASSWORD || 'BossSecure2026!',
};
