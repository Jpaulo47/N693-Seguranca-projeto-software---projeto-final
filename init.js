const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function init() {
  try {
    console.log('🚀 Inicializando AgendaSegura...');
    
    // Verificar se já existe um usuário admin
    const existingUser = await prisma.usuario.findFirst();
    
    if (!existingUser) {
      console.log('📝 Criando usuário administrador...');
      
      // Criar usuário admin
      const senhaHash = await bcrypt.hash('admin123', 12);
      
      const adminUser = await prisma.usuario.create({
        data: {
          nome: 'Administrador',
          email: 'admin@agendasegura.com',
          senha: senhaHash,
          mfaEnabled: false
        }
      });
      
      console.log('✅ Usuário administrador criado:');
      console.log('   Email: admin@agendasegura.com');
      console.log('   Senha: admin123');
      console.log('   ID:', adminUser.id);
      
      // Criar alguns clientes de exemplo
      console.log('📝 Criando clientes de exemplo...');
      
      const clientes = [
        {
          nome: 'João Silva',
          email: 'joao@email.com',
          telefone: '(11) 99999-1111',
          observacoes: 'Cliente preferencial - sempre pontual',
          usuarioId: adminUser.id
        },
        {
          nome: 'Maria Santos',
          email: 'maria@email.com',
          telefone: '(11) 99999-2222',
          observacoes: 'Prefere agendamentos pela manhã',
          usuarioId: adminUser.id
        },
        {
          nome: 'Pedro Oliveira',
          email: 'pedro@email.com',
          telefone: '(11) 99999-3333',
          observacoes: 'Primeira consulta - explicar procedimentos',
          usuarioId: adminUser.id
        }
      ];
      
      for (const clienteData of clientes) {
        await prisma.cliente.create({ data: clienteData });
      }
      
      console.log('✅ 3 clientes de exemplo criados');
      
      // Criar alguns agendamentos de exemplo
      console.log('📝 Criando agendamentos de exemplo...');
      
      const hoje = new Date();
      const amanha = new Date(hoje);
      amanha.setDate(amanha.getDate() + 1);
      
      const agendamentos = [
        {
          titulo: 'Consulta de Rotina',
          descricao: 'Consulta de rotina com João Silva',
          dataHora: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 9, 0),
          status: 'agendado',
          clienteId: 1,
          usuarioId: adminUser.id
        },
        {
          titulo: 'Avaliação Inicial',
          descricao: 'Primeira consulta com Pedro Oliveira',
          dataHora: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 14, 30),
          status: 'confirmado',
          clienteId: 3,
          usuarioId: adminUser.id
        },
        {
          titulo: 'Retorno',
          descricao: 'Retorno com Maria Santos',
          dataHora: new Date(amanha.getFullYear(), amanha.getMonth(), amanha.getDate(), 10, 0),
          status: 'agendado',
          clienteId: 2,
          usuarioId: adminUser.id
        }
      ];
      
      for (const agendamentoData of agendamentos) {
        await prisma.agendamento.create({ data: agendamentoData });
      }
      
      console.log('✅ 3 agendamentos de exemplo criados');
      
    } else {
      console.log('ℹ️  Usuário administrador já existe');
    }
    
    console.log('🎉 Inicialização concluída!');
    console.log('🌐 Acesse: http://localhost:3000');
    console.log('📧 Email: admin@agendasegura.com');
    console.log('🔑 Senha: admin123');
    
  } catch (error) {
    console.error('❌ Erro na inicialização:', error);
  } finally {
    await prisma.$disconnect();
  }
}

init();
