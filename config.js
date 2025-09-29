module.exports = {
  // Configurações do servidor
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Configurações de segurança
  sessionSecret: process.env.SESSION_SECRET || 'agenda-segura-super-secret-key-change-in-production-2024',
  encryptionKey: process.env.ENCRYPTION_KEY || 'agenda-segura-encryption-key-change-in-production-2024',
  
  // Configurações do banco de dados
  databaseUrl: process.env.DATABASE_URL || 'file:./prisma/dev.db',
  
  // Configurações de segurança
  security: {
    bcryptRounds: 12,
    sessionMaxAge: 24 * 60 * 60 * 1000, // 24 horas
    rateLimitWindow: 15 * 60 * 1000, // 15 minutos
    rateLimitMax: 100 // máximo 100 requests por IP
  }
};
