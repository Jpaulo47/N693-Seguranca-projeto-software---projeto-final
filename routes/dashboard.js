const express = require('express');
const prisma = require('../prisma/client');

const router = express.Router();

// Dashboard principal
router.get('/', async (req, res) => {
  try {
    const hoje = new Date();
    const inicioDia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const fimDia = new Date(inicioDia);
    fimDia.setDate(fimDia.getDate() + 1);

    const proximaSemana = new Date(hoje);
    proximaSemana.setDate(proximaSemana.getDate() + 7);

    // Estatísticas gerais
    const totalClientes = await prisma.cliente.count({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      }
    });

    const totalAgendamentos = await prisma.agendamento.count({
      where: {
        usuarioId: req.session.userId
      }
    });

    const agendamentosHoje = await prisma.agendamento.count({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: inicioDia,
          lt: fimDia
        },
        status: { not: 'cancelado' }
      }
    });

    const agendamentosPendentes = await prisma.agendamento.count({
      where: {
        usuarioId: req.session.userId,
        status: 'agendado'
      }
    });

    // Agendamentos de hoje
    const agendamentosHojeLista = await prisma.agendamento.findMany({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: inicioDia,
          lt: fimDia
        },
        status: { not: 'cancelado' }
      },
      include: {
        cliente: true
      },
      orderBy: { dataHora: 'asc' }
    });

    // Próximos agendamentos
    const proximosAgendamentos = await prisma.agendamento.findMany({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: hoje,
          lte: proximaSemana
        },
        status: { not: 'cancelado' }
      },
      include: {
        cliente: true
      },
      orderBy: { dataHora: 'asc' },
      take: 5
    });

    // Agendamentos por status
    const agendamentosPorStatus = await prisma.agendamento.groupBy({
      by: ['status'],
      where: {
        usuarioId: req.session.userId
      },
      _count: {
        status: true
      }
    });

    // Agendamentos dos últimos 30 dias
    const ultimos30Dias = new Date(hoje);
    ultimos30Dias.setDate(ultimos30Dias.getDate() - 30);

    const agendamentosUltimos30Dias = await prisma.agendamento.findMany({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: ultimos30Dias
        }
      },
      orderBy: { dataHora: 'desc' },
      take: 10
    });

    // Clientes mais ativos (com mais agendamentos)
    const clientesMaisAtivos = await prisma.cliente.findMany({
      where: {
        usuarioId: req.session.userId,
        ativo: true
      },
      include: {
        _count: {
          select: {
            agendamentos: {
              where: {
                status: { not: 'cancelado' }
              }
            }
          }
        }
      },
      orderBy: {
        agendamentos: {
          _count: 'desc'
        }
      },
      take: 5
    });

    // Dados para gráficos
    const dadosGraficos = {
      agendamentosPorStatus: agendamentosPorStatus.map(item => ({
        status: item.status,
        quantidade: item._count.status
      })),
      agendamentosUltimos30Dias: agendamentosUltimos30Dias.map(item => ({
        data: item.dataHora.toISOString().split('T')[0],
        status: item.status
      }))
    };

    res.render('dashboard/index', {
      estatisticas: {
        totalClientes,
        totalAgendamentos,
        agendamentosHoje,
        agendamentosPendentes
      },
      agendamentosHoje: agendamentosHojeLista,
      proximosAgendamentos,
      clientesMaisAtivos,
      dadosGraficos,
      hoje: hoje.toISOString().split('T')[0]
    });

  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
    res.render('error', { 
      message: 'Erro ao carregar dashboard',
      error: {}
    });
  }
});

// Relatório de agendamentos
router.get('/relatorios', async (req, res) => {
  try {
    const { dataInicio, dataFim, status } = req.query;
    
    let whereClause = {
      usuarioId: req.session.userId
    };

    if (dataInicio && dataFim) {
      whereClause.dataHora = {
        gte: new Date(dataInicio),
        lte: new Date(dataFim)
      };
    }

    if (status && status !== 'todos') {
      whereClause.status = status;
    }

    const agendamentos = await prisma.agendamento.findMany({
      where: whereClause,
      include: {
        cliente: true
      },
      orderBy: { dataHora: 'desc' }
    });

    // Estatísticas do período
    const totalAgendamentos = agendamentos.length;
    const agendamentosPorStatus = agendamentos.reduce((acc, agendamento) => {
      acc[agendamento.status] = (acc[agendamento.status] || 0) + 1;
      return acc;
    }, {});

    const clientesUnicos = new Set(agendamentos.map(a => a.clienteId)).size;

    res.render('dashboard/relatorios', {
      agendamentos,
      filtros: { dataInicio, dataFim, status },
      estatisticas: {
        totalAgendamentos,
        agendamentosPorStatus,
        clientesUnicos
      }
    });

  } catch (error) {
    console.error('Erro ao carregar relatórios:', error);
    res.render('error', { 
      message: 'Erro ao carregar relatórios',
      error: {}
    });
  }
});

// Calendário de agendamentos
router.get('/calendario', async (req, res) => {
  try {
    const { mes, ano } = req.query;
    const dataAtual = new Date();
    const mesAtual = mes ? parseInt(mes) : dataAtual.getMonth() + 1;
    const anoAtual = ano ? parseInt(ano) : dataAtual.getFullYear();

    const inicioMes = new Date(anoAtual, mesAtual - 1, 1);
    const fimMes = new Date(anoAtual, mesAtual, 0);

    const agendamentos = await prisma.agendamento.findMany({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: inicioMes,
          lte: fimMes
        }
      },
      include: {
        cliente: true
      },
      orderBy: { dataHora: 'asc' }
    });

    // Organizar agendamentos por dia
    const agendamentosPorDia = agendamentos.reduce((acc, agendamento) => {
      const dia = agendamento.dataHora.getDate();
      if (!acc[dia]) {
        acc[dia] = [];
      }
      acc[dia].push(agendamento);
      return acc;
    }, {});

    res.render('dashboard/calendario', {
      agendamentosPorDia,
      mesAtual,
      anoAtual,
      nomeMes: inicioMes.toLocaleString('pt-BR', { month: 'long' })
    });

  } catch (error) {
    console.error('Erro ao carregar calendário:', error);
    res.render('error', { 
      message: 'Erro ao carregar calendário',
      error: {}
    });
  }
});

// API para dados do dashboard (para AJAX)
router.get('/api/estatisticas', async (req, res) => {
  try {
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);

    // Agendamentos do mês atual
    const agendamentosMes = await prisma.agendamento.findMany({
      where: {
        usuarioId: req.session.userId,
        dataHora: {
          gte: inicioMes,
          lte: fimMes
        }
      }
    });

    // Agrupamento por dia
    const agendamentosPorDia = agendamentosMes.reduce((acc, agendamento) => {
      const dia = agendamento.dataHora.getDate();
      acc[dia] = (acc[dia] || 0) + 1;
      return acc;
    }, {});

    res.json({
      agendamentosPorDia,
      totalMes: agendamentosMes.length
    });

  } catch (error) {
    console.error('Erro na API de estatísticas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
