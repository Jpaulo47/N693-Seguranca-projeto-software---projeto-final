const express = require('express');
const { body, validationResult } = require('express-validator');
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

// Listar clientes
router.get('/', async (req, res) => {
  try {
    const clientes = await prisma.cliente.findMany({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      },
      orderBy: { nome: 'asc' }
    });

    // Descriptografar observações
    const clientesDescriptografados = clientes.map(cliente => ({
      ...cliente,
      observacoes: cliente.observacoes ? decrypt(cliente.observacoes) : null
    }));

    res.render('clients/list', { 
      clientes: clientesDescriptografados,
      success: req.query.success,
      error: req.query.error
    });

  } catch (error) {
    console.error('Erro ao listar clientes:', error);
    res.render('error', { 
      message: 'Erro ao carregar clientes',
      error: {}
    });
  }
});

// Página de novo cliente
router.get('/new', (req, res) => {
  res.render('clients/form', { 
    cliente: null,
    error: null,
    errors: []
  });
});

// Criar novo cliente
router.post('/new', [
  body('nome').isLength({ min: 2 }).trim().withMessage('Nome deve ter pelo menos 2 caracteres'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Email inválido'),
  body('telefone').optional().isLength({ min: 10 }).withMessage('Telefone inválido'),
  body('observacoes').optional().isLength({ max: 1000 }).withMessage('Observações muito longas')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('clients/form', { 
        cliente: req.body,
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { nome, email, telefone, observacoes } = req.body;

    // Criptografar observações se fornecidas
    const observacoesCriptografadas = observacoes ? encrypt(observacoes) : null;

    await prisma.cliente.create({
      data: {
        nome,
        email,
        telefone,
        observacoes: observacoesCriptografadas,
        usuarioId: req.session.userId
      }
    });

    res.redirect('/clients?success=Cliente criado com sucesso');

  } catch (error) {
    console.error('Erro ao criar cliente:', error);
    res.render('clients/form', { 
      cliente: req.body,
      error: 'Erro ao criar cliente',
      errors: []
    });
  }
});

// Página de editar cliente
router.get('/edit/:id', async (req, res) => {
  try {
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: parseInt(req.params.id),
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    if (!cliente) {
      return res.redirect('/clients?error=Cliente não encontrado');
    }

    // Descriptografar observações
    const clienteDescriptografado = {
      ...cliente,
      observacoes: cliente.observacoes ? decrypt(cliente.observacoes) : null
    };

    res.render('clients/form', { 
      cliente: clienteDescriptografado,
      error: null,
      errors: []
    });

  } catch (error) {
    console.error('Erro ao carregar cliente:', error);
    res.redirect('/clients?error=Erro ao carregar cliente');
  }
});

// Atualizar cliente
router.post('/edit/:id', [
  body('nome').isLength({ min: 2 }).trim().withMessage('Nome deve ter pelo menos 2 caracteres'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Email inválido'),
  body('telefone').optional().isLength({ min: 10 }).withMessage('Telefone inválido'),
  body('observacoes').optional().isLength({ max: 1000 }).withMessage('Observações muito longas')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('clients/form', { 
        cliente: { ...req.body, id: req.params.id },
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { nome, email, telefone, observacoes } = req.body;
    const clienteId = parseInt(req.params.id);

    // Verificar se o cliente pertence ao usuário
    const clienteExistente = await prisma.cliente.findFirst({
      where: {
        id: clienteId,
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    if (!clienteExistente) {
      return res.redirect('/clients?error=Cliente não encontrado');
    }

    // Criptografar observações se fornecidas
    const observacoesCriptografadas = observacoes ? encrypt(observacoes) : null;

    await prisma.cliente.update({
      where: { id: clienteId },
      data: {
        nome,
        email,
        telefone,
        observacoes: observacoesCriptografadas
      }
    });

    res.redirect('/clients?success=Cliente atualizado com sucesso');

  } catch (error) {
    console.error('Erro ao atualizar cliente:', error);
    res.render('clients/form', { 
      cliente: { ...req.body, id: req.params.id },
      error: 'Erro ao atualizar cliente',
      errors: []
    });
  }
});

// Excluir cliente (soft delete - direito ao esquecimento)
router.post('/delete/:id', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);

    // Verificar se o cliente pertence ao usuário
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: clienteId,
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    if (!cliente) {
      return res.redirect('/clients?error=Cliente não encontrado');
    }

    // Soft delete - marcar como inativo
    await prisma.cliente.update({
      where: { id: clienteId },
      data: { ativo: false }
    });

    // Também excluir agendamentos relacionados
    await prisma.agendamento.deleteMany({
      where: {
        clienteId: clienteId,
        usuarioId: req.session.userId
      }
    });

    res.redirect('/clients?success=Cliente excluído com sucesso');

  } catch (error) {
    console.error('Erro ao excluir cliente:', error);
    res.redirect('/clients?error=Erro ao excluir cliente');
  }
});

// Visualizar cliente
router.get('/view/:id', async (req, res) => {
  try {
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: parseInt(req.params.id),
        usuarioId: req.session.userId,
        ativo: true
      },
      include: {
        agendamentos: {
          where: { status: { not: 'cancelado' } },
          orderBy: { dataHora: 'desc' },
          take: 5
        }
      }
    });

    if (!cliente) {
      return res.redirect('/clients?error=Cliente não encontrado');
    }

    // Descriptografar observações
    const clienteDescriptografado = {
      ...cliente,
      observacoes: cliente.observacoes ? decrypt(cliente.observacoes) : null
    };

    res.render('clients/view', { 
      cliente: clienteDescriptografado
    });

  } catch (error) {
    console.error('Erro ao visualizar cliente:', error);
    res.redirect('/clients?error=Erro ao carregar cliente');
  }
});

module.exports = router;
