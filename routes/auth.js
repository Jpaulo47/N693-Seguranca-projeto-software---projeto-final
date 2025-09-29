const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');
const crypto = require('crypto');
const prisma = require('../prisma/client');

const router = express.Router();

// Função para criptografar dados
function encrypt(text) {
  if (!text) return null;
  const algorithm = 'aes-256-cbc';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-key-change-in-production', 'salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(algorithm, key);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

// Função para descriptografar dados
function decrypt(encryptedText) {
  if (!encryptedText) return null;
  try {
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-key-change-in-production', 'salt', 32);
    const textParts = encryptedText.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encrypted = textParts.join(':');
    const decipher = crypto.createDecipher(algorithm, key);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Erro ao descriptografar:', error);
    return encryptedText; // Retorna o texto original se houver erro
  }
}

// Página de login
router.get('/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('auth/login', { 
    error: null,
    title: 'Login - AgendaSegura',
    pageTitle: 'Login'
  });
});

// Processar login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('senha').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('auth/login', { 
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { email, senha } = req.body;

    // Buscar usuário
    const usuario = await prisma.usuario.findUnique({
      where: { email }
    });

    if (!usuario) {
      return res.render('auth/login', { 
        error: 'Email ou senha incorretos'
      });
    }

    // Verificar senha
    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.render('auth/login', { 
        error: 'Email ou senha incorretos'
      });
    }

    // Se MFA estiver habilitado, redirecionar para verificação
    if (usuario.mfaEnabled) {
      req.session.tempUserId = usuario.id;
      return res.redirect('/auth/mfa-verify');
    }

    // Login bem-sucedido
    req.session.userId = usuario.id;
    req.session.userNome = usuario.nome;
    req.session.mfaVerified = true;
    res.redirect('/dashboard');

  } catch (error) {
    console.error('Erro no login:', error);
    res.render('auth/login', { 
      error: 'Erro interno do servidor'
    });
  }
});

// Página de registro
router.get('/register', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('auth/register', { error: null });
});

// Processar registro
router.post('/register', [
  body('nome').isLength({ min: 2 }).trim(),
  body('email').isEmail().normalizeEmail(),
  body('senha').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('auth/register', { 
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { nome, email, senha } = req.body;

    // Verificar se email já existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email }
    });

    if (usuarioExistente) {
      return res.render('auth/register', { 
        error: 'Email já cadastrado'
      });
    }

    // Criptografar senha
    const senhaHash = await bcrypt.hash(senha, 12);

    // Criar usuário
    const novoUsuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaHash
      }
    });

    // Login automático após registro
    req.session.userId = novoUsuario.id;
    req.session.userNome = novoUsuario.nome;
    req.session.mfaVerified = true;
    res.redirect('/mfa-setup');

  } catch (error) {
    console.error('Erro no registro:', error);
    res.render('auth/register', { 
      error: 'Erro interno do servidor'
    });
  }
});

// Página de configuração MFA
router.get('/mfa-setup', async (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.session.userId }
    });

    if (!usuario) {
      return res.redirect('/login');
    }

    let mfaSecret = usuario.mfaSecret;
    let qrCodeUrl = null;

    if (!mfaSecret) {
      // Gerar novo secret
      mfaSecret = authenticator.generateSecret();
      
      // Salvar no banco
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { mfaSecret }
      });
    }

    // Gerar QR Code
    const otpauth = authenticator.keyuri(usuario.email, 'AgendaSegura', mfaSecret);
    qrCodeUrl = await QRCode.toDataURL(otpauth);

    res.render('auth/mfa-setup', { 
      qrCodeUrl,
      mfaSecret,
      mfaEnabled: usuario.mfaEnabled
    });

  } catch (error) {
    console.error('Erro na configuração MFA:', error);
    res.render('error', { 
      message: 'Erro na configuração MFA',
      error: {}
    });
  }
});

// Verificar código MFA
router.post('/mfa-verify', [
  body('token').isLength({ min: 6, max: 6 }).isNumeric()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('auth/mfa-verify', { 
        error: 'Código inválido'
      });
    }

    const { token } = req.body;
    const tempUserId = req.session.tempUserId;

    if (!tempUserId) {
      return res.redirect('/login');
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: tempUserId }
    });

    if (!usuario || !usuario.mfaSecret) {
      return res.redirect('/login');
    }

    // Verificar token
    const isValid = authenticator.verify({
      token,
      secret: usuario.mfaSecret
    });

    if (!isValid) {
      return res.render('auth/mfa-verify', { 
        error: 'Código inválido'
      });
    }

    // Login bem-sucedido
    req.session.userId = usuario.id;
    req.session.userNome = usuario.nome;
    req.session.mfaVerified = true;
    delete req.session.tempUserId;

    res.redirect('/dashboard');

  } catch (error) {
    console.error('Erro na verificação MFA:', error);
    res.render('auth/mfa-verify', { 
      error: 'Erro interno do servidor'
    });
  }
});

// Página de verificação MFA
router.get('/mfa-verify', (req, res) => {
  if (!req.session.tempUserId) {
    return res.redirect('/login');
  }
  res.render('auth/mfa-verify', { error: null });
});

// Habilitar MFA
router.post('/mfa-enable', [
  body('token').isLength({ min: 6, max: 6 }).isNumeric()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('auth/mfa-setup', { 
        error: 'Código inválido'
      });
    }

    const { token } = req.body;
    const userId = req.session.userId;

    if (!userId) {
      return res.redirect('/login');
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: userId }
    });

    if (!usuario || !usuario.mfaSecret) {
      return res.redirect('/mfa-setup');
    }

    // Verificar token
    const isValid = authenticator.verify({
      token,
      secret: usuario.mfaSecret
    });

    if (!isValid) {
      return res.render('auth/mfa-setup', { 
        error: 'Código inválido'
      });
    }

    // Habilitar MFA
    await prisma.usuario.update({
      where: { id: userId },
      data: { mfaEnabled: true }
    });

    res.redirect('/dashboard');

  } catch (error) {
    console.error('Erro ao habilitar MFA:', error);
    res.render('auth/mfa-setup', { 
      error: 'Erro interno do servidor'
    });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Erro no logout:', err);
    }
    res.redirect('/login');
  });
});

module.exports = router;
