const express = require('express');
const { body, validationResult } = require('express-validator');
const prisma = require('../prisma/client');

const router = express.Router();

// Listar agendamentos
router.get('/', async (req, res) => {
  try {
    const { status, data } = req.query;
    
    let whereClause = {
      usuarioId: req.session.userId
    };

    if (status && status !== 'todos') {
      whereClause.status = status;
    }

    if (data) {
      const dataInicio = new Date(data);
      const dataFim = new Date(data);
      dataFim.setDate(dataFim.getDate() + 1);
      
      whereClause.dataHora = {
        gte: dataInicio,
        lt: dataFim
      };
    }

    const agendamentos = await prisma.agendamento.findMany({
      where: whereClause,
      include: {
        cliente: true
      },
      orderBy: { dataHora: 'asc' }
    });

    // Buscar clientes para o formulário
    const clientes = await prisma.cliente.findMany({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      },
      orderBy: { nome: 'asc' }
    });

    res.render('schedule/list', { 
      agendamentos,
      clientes,
      filtros: { status, data },
      success: req.query.success,
      error: req.query.error
    });

  } catch (error) {
    console.error('Erro ao listar agendamentos:', error);
    res.render('error', { 
      message: 'Erro ao carregar agendamentos',
      error: {}
    });
  }
});

// Página de novo agendamento
router.get('/new', async (req, res) => {
  try {
    const clientes = await prisma.cliente.findMany({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      },
      orderBy: { nome: 'asc' }
    });

    res.render('schedule/form', { 
      agendamento: null,
      clientes,
      error: null,
      errors: []
    });

  } catch (error) {
    console.error('Erro ao carregar clientes:', error);
    res.render('error', { 
      message: 'Erro ao carregar clientes',
      error: {}
    });
  }
});

// Criar novo agendamento
router.post('/new', [
  body('titulo').isLength({ min: 3 }).trim().withMessage('Título deve ter pelo menos 3 caracteres'),
  body('descricao').optional().isLength({ max: 1000 }).withMessage('Descrição muito longa'),
  body('dataHora').isISO8601().withMessage('Data e hora inválidas'),
  body('clienteId').isInt().withMessage('Cliente inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const clientes = await prisma.cliente.findMany({
        where: {
          usuarioId: req.session.userId,
          ativo: true
        },
        orderBy: { nome: 'asc' }
      });

      return res.render('schedule/form', { 
        agendamento: req.body,
        clientes,
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { titulo, descricao, dataHora, clienteId } = req.body;

    // Verificar se o cliente pertence ao usuário
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: parseInt(clienteId),
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    if (!cliente) {
      return res.redirect('/schedule?error=Cliente não encontrado');
    }

    // Verificar conflitos de horário
    const conflito = await prisma.agendamento.findFirst({
      where: {
        usuarioId: req.session.userId,
        dataHora: new Date(dataHora),
        status: { not: 'cancelado' }
      }
    });

    if (conflito) {
      return res.redirect('/schedule?error=Já existe um agendamento neste horário');
    }

    await prisma.agendamento.create({
      data: {
        titulo,
        descricao,
        dataHora: new Date(dataHora),
        clienteId: parseInt(clienteId),
        usuarioId: req.session.userId
      }
    });

    res.redirect('/schedule?success=Agendamento criado com sucesso');

  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    res.redirect('/schedule?error=Erro ao criar agendamento');
  }
});

// Página de editar agendamento
router.get('/edit/:id', async (req, res) => {
  try {
    const agendamento = await prisma.agendamento.findFirst({
      where: {
        id: parseInt(req.params.id),
        usuarioId: req.session.userId
      },
      include: {
        cliente: true
      }
    });

    if (!agendamento) {
      return res.redirect('/schedule?error=Agendamento não encontrado');
    }

    const clientes = await prisma.cliente.findMany({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      },
      orderBy: { nome: 'asc' }
    });

    res.render('schedule/form', { 
      agendamento,
      clientes,
      error: null,
      errors: []
    });

  } catch (error) {
    console.error('Erro ao carregar agendamento:', error);
    res.redirect('/schedule?error=Erro ao carregar agendamento');
  }
});

// Atualizar agendamento
router.post('/edit/:id', [
  body('titulo').isLength({ min: 3 }).trim().withMessage('Título deve ter pelo menos 3 caracteres'),
  body('descricao').optional().isLength({ max: 1000 }).withMessage('Descrição muito longa'),
  body('dataHora').isISO8601().withMessage('Data e hora inválidas'),
  body('clienteId').isInt().withMessage('Cliente inválido'),
  body('status').isIn(['agendado', 'confirmado', 'cancelado', 'concluido']).withMessage('Status inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const clientes = await prisma.cliente.findMany({
        where: {
          usuarioId: req.session.userId,
          ativo: true
        },
        orderBy: { nome: 'asc' }
      });

      return res.render('schedule/form', { 
        agendamento: { ...req.body, id: req.params.id },
        clientes,
        error: 'Dados inválidos',
        errors: errors.array()
      });
    }

    const { titulo, descricao, dataHora, clienteId, status } = req.body;
    const agendamentoId = parseInt(req.params.id);

    // Verificar se o agendamento pertence ao usuário
    const agendamentoExistente = await prisma.agendamento.findFirst({
      where: {
        id: agendamentoId,
        usuarioId: req.session.userId
      }
    });

    if (!agendamentoExistente) {
      return res.redirect('/schedule?error=Agendamento não encontrado');
    }

    // Verificar se o cliente pertence ao usuário
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: parseInt(clienteId),
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    if (!cliente) {
      return res.redirect('/schedule?error=Cliente não encontrado');
    }

    // Verificar conflitos de horário (exceto o próprio agendamento)
    const conflito = await prisma.agendamento.findFirst({
      where: {
        usuarioId: req.session.userId,
        dataHora: new Date(dataHora),
        status: { not: 'cancelado' },
        id: { not: agendamentoId }
      }
    });

    if (conflito) {
      return res.redirect('/schedule?error=Já existe um agendamento neste horário');
    }

    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: {
        titulo,
        descricao,
        dataHora: new Date(dataHora),
        clienteId: parseInt(clienteId),
        status
      }
    });

    res.redirect('/schedule?success=Agendamento atualizado com sucesso');

  } catch (error) {
    console.error('Erro ao atualizar agendamento:', error);
    res.redirect('/schedule?error=Erro ao atualizar agendamento');
  }
});

// Excluir agendamento
router.post('/delete/:id', async (req, res) => {
  try {
    const agendamentoId = parseInt(req.params.id);

    // Verificar se o agendamento pertence ao usuário
    const agendamento = await prisma.agendamento.findFirst({
      where: {
        id: agendamentoId,
        usuarioId: req.session.userId
      }
    });

    if (!agendamento) {
      return res.redirect('/schedule?error=Agendamento não encontrado');
    }

    await prisma.agendamento.delete({
      where: { id: agendamentoId }
    });

    res.redirect('/schedule?success=Agendamento excluído com sucesso');

  } catch (error) {
    console.error('Erro ao excluir agendamento:', error);
    res.redirect('/schedule?error=Erro ao excluir cliente');
  }
});

// Visualizar agendamento
router.get('/view/:id', async (req, res) => {
  try {
    const agendamento = await prisma.agendamento.findFirst({
      where: {
        id: parseInt(req.params.id),
        usuarioId: req.session.userId
      },
      include: {
        cliente: true
      }
    });

    if (!agendamento) {
      return res.redirect('/schedule?error=Agendamento não encontrado');
    }

    res.render('schedule/view', { 
      agendamento
    });

  } catch (error) {
    console.error('Erro ao visualizar agendamento:', error);
    res.redirect('/schedule?error=Erro ao carregar agendamento');
  }
});

// Atualizar status do agendamento
router.post('/status/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const agendamentoId = parseInt(req.params.id);

    // Verificar se o agendamento pertence ao usuário
    const agendamento = await prisma.agendamento.findFirst({
      where: {
        id: agendamentoId,
        usuarioId: req.session.userId
      }
    });

    if (!agendamento) {
      return res.redirect('/schedule?error=Agendamento não encontrado');
    }

    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: { status }
    });

    res.redirect('/schedule?success=Status atualizado com sucesso');

  } catch (error) {
    console.error('Erro ao atualizar status:', error);
    res.redirect('/schedule?error=Erro ao atualizar status');
  }
});

module.exports = router;
